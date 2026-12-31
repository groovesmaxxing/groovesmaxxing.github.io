#!/usr/bin/env python3
"""Build tracklist-art.json: the YouTube id of each tracklist page's own set video, keyed by the page slug, so a
tracklist card can show the set's video still next to its name (G-MO 2026-12-16: pictures, not only words).
The id is read from the page itself: the VideoObject thumbnail first, else the first i.ytimg.com still on the
page. A page with no video (a substack, soundcloud or spotify set) borrows a still from the artist's own page on
the site instead, kept apart under "artist" (G-MO 2026-12-16: a picture of the artist at least). The artist is
the hub row's name, the first name of a b2b. No artist page, or no still on it, and the card keeps the share card.
A photo saved as media/sets/<page slug>.jpg wins over any still, kept under "photo" (2026-12-26).
Stdlib only. Rebuilt on every push by the site-data workflow."""
import glob, html, json, os, re, unicodedata
from datetime import date

THUMB = re.compile(r'"thumbnailUrl"\s*:\s*\[?\s*"https://i\.ytimg\.com/vi/([A-Za-z0-9_-]{11})/')
STILL = re.compile(r'https://i\.ytimg\.com/vi/([A-Za-z0-9_-]{11})/')


def video_id(src):
    m = THUMB.search(src) or STILL.search(src)
    return m.group(1) if m else None


def build(folder='tracklists'):
    art = {}
    for path in sorted(glob.glob(os.path.join(folder, '*.html'))):
        slug = os.path.basename(path)[:-5]
        if slug == 'index':
            continue
        with open(path, encoding='utf-8') as f:
            vid = video_id(f.read())
        if vid:
            art[slug] = vid
    return art


# a still chosen by eye for a set whose first artist-page still does not show the artist
PICK = {
    'lp-giobbi-solomun-warm-up-los-angeles-2026': '7W3RGzD1o_k',   # the first still is a wide venue shot
}
ROW = re.compile(r'<a class="hrow" href="([^"]+)">.*?<b>(.*?)</b>')


def slugify(name):
    name = html.unescape(re.sub(r'<[^>]+>', '', name))
    name = re.split(r'\s+(?:b2b|b3b|x|vs\.?)\s+', name, flags=re.I)[0]
    name = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def artist_stills(have, hub='tracklists/index.html', folder='artists'):
    out = {}
    if not os.path.isfile(hub):
        return out
    with open(hub, encoding='utf-8') as f:
        rows = ROW.findall(f.read())
    for href, name in rows:
        slug = href.rsplit('/', 1)[-1]
        if slug in have:
            continue
        if slug in PICK:
            out[slug] = PICK[slug]
            continue
        page = os.path.join(folder, slugify(name) + '.html')
        if not os.path.isfile(page):
            continue
        with open(page, encoding='utf-8') as f:
            m = STILL.search(f.read())
        if m:
            out[slug] = m.group(1)
    return out


def photo_stills(folder='media/sets', pages='tracklists'):
    """a photo of the night itself for a set with no video, saved as media/sets/<page slug>.jpg."""
    out = {}
    for path in sorted(glob.glob(os.path.join(folder, '*.jpg'))):
        slug = os.path.basename(path)[:-4]
        if os.path.isfile(os.path.join(pages, slug + '.html')):
            out[slug] = '/media/sets/' + slug + '.jpg'
    return out


# a still chosen by eye for an artist whose page leads with one that does not show them
PROFILE_PICK = {
    'lp-giobbi': '7W3RGzD1o_k',
}


def profile_stills(folder='artists'):
    """the first video still on each artist page, keyed by the artist slug: the picture on their row in every
    list. a page with no still gives the artist's own photo as a path, media/artists/<slug>.jpg (2026-12-31, G-MO:
    everything should have a picture), which GMX_tools artistphotos.py saves. one with neither is left out and the
    lists draw the rings. every script that reads this map takes a youtube id or a /media/artists/ path."""
    out = {}
    for path in sorted(glob.glob(os.path.join(folder, '*.html'))):
        slug = os.path.basename(path)[:-5]
        if slug == 'index':
            continue
        if slug in PROFILE_PICK:
            out[slug] = PROFILE_PICK[slug]
            continue
        with open(path, encoding='utf-8') as f:
            m = STILL.search(f.read())
        if m:
            out[slug] = m.group(1)
        elif os.path.isfile(os.path.join('media', 'artists', slug + '.jpg')):
            out[slug] = '/media/artists/' + slug + '.jpg'
    return out


PHOTO_BLOCK = re.compile(r'(?:\r?\n)?<!-- photo:start -->.*?<!-- photo:end -->', re.S)
H1 = re.compile(r'<h1 class="aname">(.*?)</h1>', re.S)


def photo_blocks(profiles, folder='artists'):
    """an artist page with no video still opens on the artist's photo: one img under the name, between photo
    markers, which gmx-artist.js lifts into the hero. it leaves again once the page has a video."""
    changed = 0
    for path in sorted(glob.glob(os.path.join(folder, '*.html'))):
        slug = os.path.basename(path)[:-5]
        with open(path, encoding='utf-8', newline='') as f:
            old = f.read()
        if 'http-equiv="refresh"' in old:
            continue
        src, h1 = PHOTO_BLOCK.sub('', old), None
        photo = profiles.get(slug, '')
        if photo.startswith('/'):
            h1 = H1.search(src)
        if h1:
            name = re.sub(r'<[^>]+>', '', h1.group(1)).strip().replace('"', '&quot;')
            src = src[:h1.end()] + ('\r\n' if '\r\n' in src else '\n') + '<!-- photo:start --><img class="aphoto" src="%s" alt="%s" width="320" height="320" decoding="async"><!-- photo:end -->' % (photo, name) + src[h1.end():]
        if src != old:
            with open(path, 'w', encoding='utf-8', newline='') as f:
                f.write(src)
            changed += 1
    return changed


ROSTER_LINK = re.compile(r'href="/artists/([a-z0-9-]+)"')


def label_stills(profiles, folder='labels', most=4):
    """up to four stills for each label page, keyed by the label slug: the stills of the first artists its
    page names who have one, in the page's own order. a label has no picture of its own, so its row on the
    labels list shows who is on it. a label naming nobody with a still is left out and keeps a name card."""
    out = {}
    for path in sorted(glob.glob(os.path.join(folder, '*.html'))):
        slug = os.path.basename(path)[:-5]
        if slug == 'index':
            continue
        with open(path, encoding='utf-8') as f:
            src = f.read()
        ids = []
        for a in ROSTER_LINK.findall(src[src.find('<body'):]):
            i = profiles.get(a)
            if i and i not in ids:
                ids.append(i)
            if len(ids) == most:
                break
        if ids:
            out[slug] = ids
    return out


if __name__ == '__main__':
    art = build()
    borrowed = artist_stills(art)
    profiles = profile_stills()
    labels = label_stills(profiles)
    photos = photo_stills()
    print('artist photos: %d artist pages open on a photo, %d page(s) changed' % (sum(v.startswith('/') for v in profiles.values()), photo_blocks(profiles)))
    old = None
    if os.path.isfile('tracklist-art.json'):
        with open('tracklist-art.json', encoding='utf-8') as f:
            old = json.load(f)
    if not old or old.get('yt') != art or old.get('artist') != borrowed or old.get('page') != profiles or old.get('label') != labels or old.get('photo', {}) != photos:   # the date only moves when a still does, so a quiet push changes nothing
        with open('tracklist-art.json', 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'generated': date.today().isoformat(), 'yt': art, 'artist': borrowed, 'page': profiles, 'label': labels, 'photo': photos}, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
    print('tracklist-art.json: %d tracklists with a video still, %d with a still from the artist page, %d artist pages with a picture, %d labels with roster stills' % (len(art), len(borrowed), len(profiles), len(labels)))
