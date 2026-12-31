#!/usr/bin/env python3
"""a photo for every artist page that has no video still (2026-12-31, G-MO: everything should have a picture).

the page already carries the artist's spotify id. this asks spotify's public oembed endpoint for the picture on that
profile and saves it once as media/artists/<slug>.jpg. an id, never a name, so a namesake cannot supply a face, and only
an ab676161 image counts (ab67616d is a cover). build_tracklist_art.py runs next and puts the photo on the page and in
the lists. a lookup that fails is skipped and tried again next run. this never fails the build.

the other sources (soundcloud, deezer, a cover as a stand-in) need a person or the laptop: GMX_tools artistphotos.py.
usage: build_artist_photos.py [--max N]   look up at most N artists this run (default 25)
"""
import glob, json, os, re, sys, time, urllib.parse, urllib.request

OUT = os.path.join('media', 'artists')
STILL = re.compile(r'i\.ytimg\.com/vi(?:_webp)?/[A-Za-z0-9_-]{11}/')
PLAYER = re.compile(r'open\.spotify\.com/embed/artist/([A-Za-z0-9]{22})')
PORTRAIT = re.compile(r'/image/ab676161[0-9a-f]{8}([0-9a-f]{24})$')


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (site build)'})
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.read()


def main():
    most = int(sys.argv[sys.argv.index('--max') + 1]) if '--max' in sys.argv else 25
    need = []
    for path in sorted(glob.glob('artists/*.html')):
        slug = os.path.basename(path)[:-5]
        if slug == 'index' or os.path.isfile(os.path.join(OUT, slug + '.jpg')):
            continue
        with open(path, encoding='utf-8') as f:
            page = f.read()
        m = PLAYER.search(page)
        if m and 'http-equiv="refresh"' not in page and not STILL.search(page):
            need.append((slug, m.group(1)))
    done = 0
    for slug, sid in need[:most]:
        try:
            card = json.loads(get('https://open.spotify.com/oembed?url=' + urllib.parse.quote('https://open.spotify.com/artist/' + sid, safe='')))
            m = PORTRAIT.search(card.get('thumbnail_url') or '')
            jpg = get('https://i.scdn.co/image/ab67616100005174' + m.group(1)) if m else b''   # the 320 px size
            if jpg[:3] == b'\xff\xd8\xff':
                os.makedirs(OUT, exist_ok=True)
                with open(os.path.join(OUT, slug + '.jpg'), 'wb') as f:
                    f.write(jpg)
                done += 1
        except Exception as e:
            print('  %s: skipped, %s' % (slug, type(e).__name__))
        time.sleep(1)
    print('artist photos: %d artist page(s) had no picture, %d saved' % (len(need), done))


if __name__ == '__main__':
    main()
