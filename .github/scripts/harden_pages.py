#!/usr/bin/env python3
"""The security tags every page carries. Stdlib only. Idempotent.

Runs last in the site-data workflow, after every script that edits a page, and in --check mode on every
push and pull request (the site check), where it fails when a page is out of date.

what it does to every page (the root pages, artists, labels, tracklists, newsletter issues):
  1. the fonts: swaps the google fonts tags for /gmx-fonts.css, the same poppins and space mono files
     served from this origin, so no visitor's ip goes to google and the page skips two handshakes.
  2. a referrer policy meta, strict-origin-when-cross-origin: other sites learn which origin a visitor came
     from, never which page.
  3. a content security policy meta. scripts run only from this origin, the youtube and soundcloud player
     apis (and deezer, on the scan page), plus this page's own inline scripts and inline handlers, each
     allowed by its sha256 hash. a script that gets injected into the page does not run. frames, images,
     media, fonts, forms and connections are each limited to the hosts the site actually uses. media is this
     origin only, except on a page carrying a marked <audio data-gmx-player>, which adds the PLAYER_MEDIA hosts.

the hashes are per page and change whenever an inline script changes, so after editing a page run
    python3 .github/scripts/harden_pages.py
a page pushed to main with a stale hash has its inline scripts blocked until the workflow rewrites the
tag (a few minutes), which is why the site check fails a pull request whose tags are stale.

skipped: the redirect stubs (roster, tours, venues) and the google verification file.
"""
import base64, glob, hashlib, html, json, re, sys

CHECK = '--check' in sys.argv

FONT_CSS = '<link rel="stylesheet" href="/gmx-fonts.css?v=3">'
FONT_PRELOAD = ['<link rel="preload" as="font" type="font/woff2" href="/fonts/poppins-400-latin.woff2" crossorigin>',
                '<link rel="preload" as="font" type="font/woff2" href="/fonts/jetbrainsmono-600-latin.woff2" crossorigin>']
REFERRER = '<meta name="referrer" content="strict-origin-when-cross-origin">'

# the player apis gmx-player.js and gmx-follow.js load as scripts, then cloudflare web analytics (2026-12-15):
# the cookieless beacon cloudflare injects at the edge loads from static.cloudflareinsights.com and reports
# to cloudflareinsights.com (BEACON_CONNECT). without both, the beacon is blocked and web analytics reads 0
SCRIPT_HOSTS = ['https://www.youtube.com', 'https://w.soundcloud.com', 'https://static.cloudflareinsights.com']
BEACON_CONNECT = ['https://cloudflareinsights.com']
# the embeds the pages frame
FRAME_HOSTS = ['https://open.spotify.com', 'https://w.soundcloud.com', 'https://www.youtube-nocookie.com',
               'https://www.youtube.com', 'https://www.instagram.com', 'https://embed.beatport.com']
# the newsletter signup form posts here (both buttondown domains: the post and the thank-you redirect)
FORM_HOSTS = ['https://buttondown.com', 'https://buttondown.email']
# the scan page only: the cover and store-link lookups, and deezer's jsonp (its api has no cors)
SCAN_CONNECT = ['https://open.spotify.com', 'https://itunes.apple.com']
SCAN_SCRIPT = ['https://api.deezer.com']
# a page whose markup carries <audio data-gmx-player src="..."> (the substack set player on a tracklist page,
# 2026-12-07) may load media from these hosts and no others: the stable post url, then the signed cdn file it
# redirects to. a fixed list on purpose, never read from a page's src. a marked player whose src is on any other
# host fails the run (and the site check), so a new host is added here first, by hand.
PLAYER_MEDIA = ['https://lpgiobbi.substack.com', 'https://substackcdn.com']
PLAYER_RE = re.compile(r'<audio\b(?=[^>]*\sdata-gmx-player[\s=>])[^>]*>', re.I)
PLAYER_SRC_RE = re.compile(r'\ssrc\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', re.I)
player_errors = []
# the posts archive (posts/<slug>/, 2026-12-09): its video slides stream from our own object storage. only the pages
# under posts/ get this host, every other page keeps media-src as it was. the lab/ test pages (2026-12-10, the hero
# video test) get it the same way, and so does the home page (index.html, 2026-12-10: the set loop behind the hero)
POSTS_MEDIA = ['https://media.groovesmaxxing.com']
# the lab pages (lab/, 2026-12-10): noindex tools for the owner that nothing links to. lab/sandbox.html puts the home and
# scan pages into a srcdoc frame, and a srcdoc document runs under its parent's policy, so a lab page's policy also
# allows the inline scripts of LAB_PREVIEW (by their sha256 hashes, read from those files on every run), the scan
# page's hosts, and google fonts for the sandbox's font picker (the css is fetched, the font files load from gstatic).
# only paths under lab/ get these; every other page keeps the policy it had.
LAB_PREVIEW = ['index.html', 'scan.html']
LAB_STYLE = ['https://fonts.googleapis.com']
LAB_FONT = ['https://fonts.gstatic.com']

SCRIPT_RE = re.compile(r'<script\b([^>]*)>(.*?)</script>', re.S | re.I)
HANDLER_RE = re.compile(r'\son[a-z]+\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', re.I)
META_RE = re.compile(r'[ \t]*<meta http-equiv="Content-Security-Policy"[^>]*>\n?', re.I)
GOOGLE_FONT_RE = re.compile(r'[ \t]*<link[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>\n?', re.I)
GOOGLE_SHEET_RE = re.compile(r'[ \t]*<link(?=[^>]*fonts\.googleapis\.com/css)(?=[^>]*rel="stylesheet")[^>]*>', re.I)
CHARSET_RE = re.compile(r'<meta charset=[^>]*>', re.I)


def api_hosts():
    """the recognizer host from gmx-config.json, http and websocket. every page may call it since the
    account layer (2026-10-12): the profiles for "this is me", more for the account card, scan as before"""
    try:
        cfg = json.load(open('gmx-config.json', encoding='utf-8'))
    except Exception:
        return []
    out = set()
    for k in ('api_base', 'stream_url'):
        m = re.match(r'^(?:https?|wss?)://([^/]+)', str(cfg.get(k) or ''))
        if m:
            out.add('https://' + m.group(1)); out.add('wss://' + m.group(1))
    return sorted(out)


def sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode('utf-8')).digest()).decode() + "'"


def player_ok(path, markup):
    """True when the page's markup (outside its scripts) carries a marked player and every marked player's src
    is on a PLAYER_MEDIA host. a marked player with no src, or a src anywhere else, is recorded in player_errors
    (the run then exits 1) and the page keeps media-src 'self', so the off-list file is blocked, not allowed."""
    tags = PLAYER_RE.findall(markup)
    if not tags:
        return False
    ok = True
    for tag in tags:
        m = PLAYER_SRC_RE.search(tag)
        src = html.unescape(m.group(1) if m.group(1) is not None else m.group(2)) if m else ''
        host = re.match(r'^(https://[^/?#]+)(?:[/?#]|$)', src.strip())
        if not host or host.group(1).lower() not in PLAYER_MEDIA:
            player_errors.append('%s: <audio data-gmx-player> src %r is not on a PLAYER_MEDIA host (%s)'
                                 % (path, src, ', '.join(PLAYER_MEDIA)))
            ok = False
    return ok


def lab_hashes():
    """the inline script hashes of the pages a lab page previews, read after the same font and thumbnail rewrites
    harden() applies, so they match what the site serves"""
    out = set()
    for p in LAB_PREVIEW:
        try:
            t = thumbs(fonts(open(p, encoding='utf-8').read()))
        except OSError:
            continue
        for m in SCRIPT_RE.finditer(t):
            attrs, body = m.group(1), m.group(2)
            if re.search(r'\bsrc\s*=', attrs, re.I):
                continue
            ty = re.search(r'\btype\s*=\s*["\']?([^"\'\s>]+)', attrs, re.I)
            if ty and ty.group(1).lower() not in ('text/javascript', 'application/javascript', 'module'):
                continue
            out.add(sha(body))
    return out


def policy(path, s):
    inline, markup = set(), []
    pos = 0
    for m in SCRIPT_RE.finditer(s):
        markup.append(s[pos:m.start()]); pos = m.end()
        attrs, body = m.group(1), m.group(2)
        if re.search(r'\bsrc\s*=', attrs, re.I):
            continue
        t = re.search(r'\btype\s*=\s*["\']?([^"\'\s>]+)', attrs, re.I)
        if t and t.group(1).lower() not in ('text/javascript', 'application/javascript', 'module'):
            continue   # ld+json and other data blocks never run
        inline.add(sha(body))
    markup.append(s[pos:])
    # inline handlers (onerror="..." on the thumbnails) are hashed from the markup outside the scripts,
    # so an attribute spelled inside a javascript string is not mistaken for one
    handlers = set()
    for m in HANDLER_RE.finditer(''.join(markup)):
        handlers.add(sha(html.unescape(m.group(1) if m.group(1) is not None else m.group(2))))

    scan = path == 'scan.html'
    lab = path.replace(chr(92), '/').startswith('lab/')
    if lab:
        inline |= lab_hashes()
    scripts = ["'self'"] + SCRIPT_HOSTS + (SCAN_SCRIPT if scan or lab else [])
    if inline or handlers:
        # 'unsafe-inline' is read only by browsers too old to understand hashes; every other browser
        # ignores it the moment a hash is present and allows exactly the scripts listed
        scripts.append("'unsafe-inline'")
    scripts += sorted(inline)
    if handlers:
        # kept so a laptop page with a handler still works, but said out loud: preflight fails a push that adds
        # one (the no inline handlers rule), so this only fires on a page that slipped past it
        print('WARN %s: inline handler allowed by hash' % path)
        scripts += ["'unsafe-hashes'"] + sorted(handlers)
    connect = ["'self'"] + api_hosts() + BEACON_CONNECT + (SCAN_CONNECT if scan or lab else []) + (LAB_STYLE if lab else [])
    media = ["'self'"] + (PLAYER_MEDIA if player_ok(path, ''.join(markup)) else [])
    if path.replace(chr(92), '/').startswith(('posts/', 'lab/')) or path.replace(chr(92), '/') == 'index.html':
        media += POSTS_MEDIA
    return '; '.join([
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        'script-src ' + ' '.join(scripts),
        ' '.join(["style-src 'self' 'unsafe-inline'"] + (LAB_STYLE if lab else [])),
        ' '.join(["font-src 'self'"] + (LAB_FONT if lab else [])),
        "img-src 'self' data: blob: https:",
        'media-src ' + ' '.join(media),   # 2026-12-07, substack set player: 'self' alone unless the page carries a marked player (PLAYER_MEDIA)
        'connect-src ' + ' '.join(connect),
        'frame-src ' + ' '.join(FRAME_HOSTS),
        "worker-src 'self'",
        "manifest-src 'self'",
        'form-action ' + ' '.join(["'self'"] + FORM_HOSTS),
        'upgrade-insecure-requests',
    ])


THUMB_RE = re.compile(r'\sonerror="this\.onerror=null;this\.src=\'([^\'"]+)\'"')
# the load half: i.ytimg answers a missing thumbnail size (sddefault.webp, maxresdefault) with a 404 whose body is a
# 120x90 grey placeholder. chrome renders it and never fires error, so a 120 px wide load also takes the fallback.
FALLBACK_JS = ("document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.getAttribute('data-fallback'))"
               "{t.src=t.getAttribute('data-fallback');t.removeAttribute('data-fallback')}},true);"
               "document.addEventListener('load',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.naturalWidth<=120&&t.getAttribute('data-fallback'))"
               "{t.src=t.getAttribute('data-fallback');t.removeAttribute('data-fallback')}},true)")
FALLBACK_TAG = '<script>' + FALLBACK_JS + '</script>'
OLD_FALLBACK_RE = re.compile(r'[ \t]*<script>document\.addEventListener\(\'error\',function\(e\)\{var t=e\.target;if\(t&&t\.tagName===\'IMG\'&&t\.getAttribute\(\'data-fallback\'\)\).*?</script>\n?', re.S)


def thumbs(s):
    """the thumbnail fallbacks: a hundred onerror="this.src='...'" handlers on the home page would mean a
    hundred hashes in its policy, so they become data-fallback attributes and one listener, placed before
    the first image so no early failure is missed. the listener is hashed like any inline script."""
    s = OLD_FALLBACK_RE.sub('', s)
    s = THUMB_RE.sub(lambda m: ' data-fallback="' + m.group(1) + '"', s)
    if 'data-fallback="' not in s:
        return s
    return s.replace('</head>', FALLBACK_TAG + '\n</head>', 1)


def fonts(s):
    if FONT_CSS not in s:
        m = GOOGLE_SHEET_RE.search(s)
        if m:
            indent = re.match(r'[ \t]*', m.group(0)).group(0)
            local = '\n'.join(indent + t for t in FONT_PRELOAD + [FONT_CSS])
            s = s[:m.start()] + local + s[m.end():]
    return GOOGLE_FONT_RE.sub('', s)


def harden(path):
    s = open(path, encoding='utf-8').read()
    o = s
    if 'http-equiv="refresh"' in s or not CHARSET_RE.search(s):
        return False
    s = fonts(s)
    s = thumbs(s)
    s = META_RE.sub('', s)
    meta = '<meta http-equiv="Content-Security-Policy" content="' + policy(path, s) + '">'
    if REFERRER not in s:
        meta += '\n' + REFERRER
    s = CHARSET_RE.sub(lambda m: m.group(0) + '\n' + meta, s, count=1)
    if s != o and not CHECK:
        open(path, 'w', encoding='utf-8').write(s)
    return s != o


pages = [p for p in sorted(glob.glob('**/*.html', recursive=True))
         if not p.startswith(('.git', 'node_modules', 'Claude outputs')) and not p.startswith('google')]
changed = [p for p in pages if harden(p)]
if player_errors:
    # loud in both modes: the bot's write run and the site check both stop here
    print('ERROR %d marked audio player(s) load from a host harden_pages.py does not allow:' % len(player_errors))
    for err in player_errors:
        print('  ' + err)
    print('add the host to PLAYER_MEDIA in .github/scripts/harden_pages.py, or point the player at a listed host.')
    sys.exit(1)
if CHECK:
    if changed:
        print('%d page(s) carry stale security tags (fonts, referrer or the content security policy):' % len(changed))
        shown = changed if '--all' in sys.argv else changed[:40]   # --all: bot_gate.sh compares the full list
        for p in shown:
            print('  ' + p)
        if len(changed) > len(shown):
            print('  ... and %d more' % (len(changed) - len(shown)))
        print('run  python3 .github/scripts/harden_pages.py  and commit what it changes.')
        sys.exit(1)
    print('security tags: every page is current (%d checked)' % len(pages))
else:
    print('security tags: %d page(s) updated, %d checked' % (len(changed), len(pages)))
