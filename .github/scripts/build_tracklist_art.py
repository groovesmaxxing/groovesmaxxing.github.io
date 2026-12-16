#!/usr/bin/env python3
"""Build tracklist-art.json: the YouTube id of each tracklist page's own set video, keyed by the page slug, so a
tracklist card can show the set's video still next to its name (G-MO 2026-12-16: pictures, not only words).
The id is read from the page itself: the VideoObject thumbnail first, else the first i.ytimg.com still on the
page. A page with no video (a substack or soundcloud set) is left out and its card keeps the share card.
Stdlib only. Rebuilt on every push by the site-data workflow."""
import glob, json, os, re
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


if __name__ == '__main__':
    art = build()
    old = None
    if os.path.isfile('tracklist-art.json'):
        with open('tracklist-art.json', encoding='utf-8') as f:
            old = json.load(f)
    if not old or old.get('yt') != art:   # the date only moves when a still does, so a quiet push changes nothing
        with open('tracklist-art.json', 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'generated': date.today().isoformat(), 'yt': art}, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
    print('tracklist-art.json: %d tracklists with a video still' % len(art))
