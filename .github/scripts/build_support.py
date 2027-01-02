#!/usr/bin/env python3
"""dj-support.html from our own tracklists (2027-01-02, G-MO: our tagged sets or any other tracklist we put on the site).

the page used to list songstats numbers. that ended on 2026-12-31, so it now counts, over every page in tracklists/,
how many different djs play each track. it runs on every push, so a new tracklist moves the page by itself.

what counts as a play:
  - a named row ("artist - title"). a row still marked (?) does not count, the name is a guess. an ID does not count.
  - every dj billed on the set. a dj the site has a page for is told apart by that page, the rest by name.
  - not when a billed dj made or remixed the track: that is their own record, and a b2b cannot say who played it.
two spellings are one track when the title matches and they share an artist. a remix is its own track.

only the part between the support markers, the two counts and the date stamp are written. the rest of the page is by hand.
the date moves only when the list does.      python3 .github/scripts/build_support.py [--check]
"""
import collections, glob, html, os, re, sys, unicodedata
from datetime import date

PAGE = 'dj-support.html'
START, END = '<!-- support:start -->', '<!-- support:end -->'
MIN_DJS, MAX_ROWS, LOW = 3, 50, 10      # a track needs 3 djs, the page shows 50, under 10 rows something broke
NOBODY = {'friends', 'guests', 'guest', 'special guests', 'more', 'various artists'}      # 'x & friends' names no dj
MIX = r'(?:re-?mix|re-?edit|edit|mix|re-?work|re-?fix|bootleg|flip|dub|version|vip|mash-?up|re-?rub|remake|cover)'
SPLIT = re.compile(r'\s*(?:,|&|\+|\bb2b\b|\bvs\.?(?=\s)|\bfeat\.?(?=\s)|\bft\.?(?=\s)|\bfeaturing\b|\bwith\b|\bpres\.?(?=\s)|\bpresents?\b|\band\b|\sx\s)\s*', re.I)
PLAIN = re.compile(r'\((?:unreleased|extended|original|radio edit|club mix|extended mix|original mix|feat\.?|ft\.?)(?:[^)]*)\)'
                   r'|\b(?:extended mix|original mix|radio edit)\b', re.I)


def text(s): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s or ''))).strip()


def fold(s):
    s = (s or '').replace('ø', 'o').replace('Ø', 'O').replace('ł', 'l').replace('đ', 'd')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def read(p): return open(p, encoding='utf-8', newline='').read()
def esc(s): return html.escape(s, quote=True)
def base(s): return fold(re.sub(r'\s*\((?:[A-Z]{2,3}|ofc)\)\s*$', '', s or ''))      # 'Jackie (IT)' and 'Jackie' are one act here
def acts(s): return {base(t) for t in SPLIT.split(s or '') if base(t)}


def remixers(title):
    """the acts a mix name credits: '(Luch Remix)' is luch, '(Extended Mix)' is nobody"""
    out = set()
    for par in re.findall(r'[(\[]([^()\[\]]*)[)\]]', title) + re.findall(r'\s-\s([^-]+)$', title):
        if re.search(r'\b' + MIX + r'\b', par, re.I):
            who = re.sub(r"(?:'s|’s)?\s+\b(?:extended|original|club|radio|late night|vocal|dub|\d{4})?\s*" + MIX + r'\b.*$', '', par, flags=re.I)
            if who != par: out |= acts(who)
    return out


def billed(s, names, labels):
    """[(key, name, page slug or '')] for the djs on a set, from its h1. the key is the plain name, so a dj linked on
    one set and typed by hand on another ('Samm (BE)', 'Samm') is counted once. never too many, at worst one too few"""
    h1 = (re.search(r'<h1>(.*?)</h1>', s, re.S) or [None, ''])[1]
    out, seen = [], set()

    def add(key, name, slug):
        if key and key not in seen:
            seen.add(key); out.append((key, name, slug))
    for slug, name in re.findall(r'<a[^>]*href="(?:\.\./|/)artists/([a-z0-9-]+)"[^>]*>(.*?)</a>', h1, re.S):
        add(base(text(name)), text(name), slug)
    rest = text(re.sub(r'<a[^>]*href="(?:\.\./|/)artists/.*?</a>', '|', h1, flags=re.S))
    rest = re.split(r'\s@\s|\s-\s|\spresents?\s|\spres\.\s', rest)[0]     # what follows is a place or a show name
    for part in rest.split('|'):
        for nm in SPLIT.split(part):
            nm = nm.strip(' .·|'); k = fold(nm)
            if not k or k in labels or k in NOBODY: continue              # a label's own mix has no dj to count
            add(base(nm), nm, names.get(k, ''))
    return out


def index_names(folder):
    out = {}
    for f in glob.glob(folder + '/*.html'):
        m = re.search(r'<h1 class="aname">(.*?)</h1>', read(f), re.S)
        if m: out.setdefault(fold(text(m[1])), os.path.basename(f)[:-5])
    return out


def rows_of(s):
    """every sure, named row: artist html, artist text, title, credited page slugs, store link, label, row number"""
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', s, re.S):
        x = re.search(r'<td class="x">(.*?)</td>', tr, re.S)
        if not x: continue
        get = ''.join(re.findall(r'<div class="get">.*?</div>', x[1], re.S))
        b = re.sub(r'<div class="get">.*?</div>', '', x[1], flags=re.S)
        if '(?)' in text(b): continue
        lab = text((re.search(r'<span class="lab">(.*?)</span>', b, re.S) or [None, ''])[1]).strip(' ·[]()')
        b = re.sub(r'<span class="(?:thx|gnote|soft|lab|sig[^"]*)">.*?</span>', '', b, flags=re.S)
        if ' - ' not in b: continue
        who, title = b.split(' - ', 1)
        title = re.sub(r'\s*\((?:unreleased|[^)]*\b(?:released on|free download|free dl)\b[^)]*)\)', '', text(title), flags=re.I).strip()
        if not title or not text(who) or fold(who) == 'id' or fold(title) in ('id', ''): continue
        slugs = set(re.findall(r'href="(?:\.\./|/)artists/([a-z0-9-]+)"', b))
        link = ''
        for host in ('open.spotify.com/track', 'beatport.com/track', 'bandcamp.com', 'music.apple.com', 'soundcloud.com'):
            m = re.search(r'href="(https://[^"]*' + re.escape(host) + r'[^"]*)"', get)
            if m and 'search' not in m[1]: link = html.unescape(m[1]); break
        yield who, text(who), title, slugs, link, lab


def count(pages, names, labels):
    """the tracks, most different djs first. pages is [(slug, html)]"""
    by_title, used = collections.defaultdict(list), 0
    for slug, s in pages:
        djs = billed(s, names, labels)
        any_row = False
        for who, whot, title, slugs, link, lab in rows_of(s):
            any_row = True
            made = acts(whot) | remixers(title)
            if any(k in made or (p and p in slugs) for k, _, p in djs): continue
            tk = fold(PLAIN.sub(' ', title))
            if not tk: continue
            group = by_title[tk]
            hits = [g for g in group if g['acts'] & acts(whot)]
            if hits:
                g = hits[0]
                for o in hits[1:]:      # this spelling joins two that had no act in common yet
                    g['acts'] |= o['acts']; g['plays'] += o['plays']; group.remove(o)
            else:
                g = {'acts': set(), 'plays': []}; group.append(g)
            g['acts'] |= acts(whot)
            g['plays'] += [(k, n, p, slug, who, title, link, lab) for k, n, p in djs]
        used += any_row
    out = []
    for group in by_title.values():
        for g in group:
            djs = {}
            for k, n, p, slug, *_ in g['plays']:
                djs.setdefault(k, {'name': n, 'sets': set()})['sets'].add(slug)
            if len(djs) < MIN_DJS: continue
            top = lambda i: (collections.Counter(x[i] for x in g['plays'] if x[i]).most_common(1) or [('', 0)])[0][0]
            links = [x[6] for x in g['plays'] if x[6]]
            best = [u for u in links if 'spotify' in u] or links
            title, who = top(5), top(4)
            if re.search(r'\b(?:feat|ft)\b', text(who), re.I): title = re.sub(r'\s*\((?:feat|ft)\.?[^)]*\)', '', title, flags=re.I)
            out.append({'who': who, 'title': title, 'label': top(7),
                        'link': collections.Counter(best).most_common(1)[0][0] if best else '',
                        'djs': sorted(djs.values(), key=lambda d: fold(d['name'])), 'sets': len({x[3] for x in g['plays']})})
    out.sort(key=lambda r: (-len(r['djs']), -r['sets'], fold(r['title'])))
    return out, used


def year(slug): return (re.findall(r'20\d\d', slug) or ['0'])[-1]


def draw(rows, labels):
    out = []
    for i, r in enumerate(rows[:MAX_ROWS], 1):
        who = re.sub(r'<a[^>]*href="(?:\.\./|/)artists/([a-z0-9-]+)"[^>]*>(.*?)</a>', r'<a href="/artists/\1">\2</a>', r['who'], flags=re.S)
        who = re.sub(r'<(?!/?a\b)[^>]+>', '', who).strip()
        lab = esc(r['label'])
        if lab and fold(r['label']) in labels: lab = f'<a href="/labels/{labels[fold(r["label"])]}">{lab}</a>'
        chips = ''.join(f'<a class="dj" href="/tracklists/{max(d["sets"], key=lambda s: (year(s), s))}">{esc(d["name"])}</a>' for d in r['djs'])
        out += [f'  <div class="ev{" hot" if i <= 3 else ""}">', f'    <div class="rank">{i:02d}</div>',
                f'    <h3>{html.escape(r["title"], quote=False)} <small>{who}</small></h3>', f'    <div class="where">{lab}</div>']
        if r['link']: out.append(f'    <a class="go" href="{esc(r["link"])}" target="_blank" rel="noopener">listen →</a>')
        out += [f'    <div class="pills"><span class="pill">played by {len(r["djs"])} djs</span></div>', f'    <div class="djs">{chips}</div>', '  </div>']
    return '\n'.join(out)


def main(argv):
    page = read(PAGE)
    if page.count(START) != 1 or page.count(END) != 1: sys.exit(f'build_support: {PAGE} needs one pair of support markers')
    nl = '\r\n' if '\r\n' in page else '\n'
    labels = index_names('labels')
    sets = [(os.path.basename(f)[:-5], read(f)) for f in sorted(glob.glob('tracklists/*.html')) if not f.replace('\\', '/').endswith('/index.html')]
    rows, used = count(sets, index_names('artists'), labels)
    if len(rows) < LOW: sys.exit(f'build_support: only {len(rows)} tracks with {MIN_DJS}+ djs over {len(sets)} tracklists, nothing written')
    new = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda m: START + nl + draw(rows, labels).replace('\n', nl) + nl + END, page, flags=re.S)
    new = re.sub(r'(<b class="n-sets">)[\d,]*(</b>)', lambda m: m[1] + f'{used:,}' + m[2], new)
    new = re.sub(r'(<b class="n-tracks">)[\d,]*(</b>)', lambda m: m[1] + f'{len(rows):,}' + m[2], new)
    if new != page:
        d = date.today()
        new = re.sub(r'(last refresh )\d{1,2} [a-z]{3} \d{4}', lambda m: m[1] + f'{d.day} {d.strftime("%b").lower()} {d.year}', new)
    print(f'dj support: {len(rows)} tracks with {MIN_DJS}+ djs from {used} of {len(sets)} tracklists, '
          f'{min(len(rows), MAX_ROWS)} shown, ' + ('unchanged' if new == page else 'would change' if '--check' in argv else 'written'))
    if new != page and '--check' not in argv: open(PAGE, 'w', encoding='utf-8', newline='').write(new)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
