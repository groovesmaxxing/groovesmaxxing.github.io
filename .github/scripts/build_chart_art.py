#!/usr/bin/env python3
"""cover art for the chart pages (friday, dj-support, picks), 2026-12-16.

every row on those pages already links its track on spotify. this asks spotify's public oembed endpoint for
each track's cover once, and keeps the answers in chart-art.json so a run only looks up tracks it has not seen.
a lookup that fails is skipped and tried again next run. this never fails the build.

  chart-art.json  {"cover": {track id: image id}, "pick": {"artist|title": track id},
                   "issue": {newsletter issue: its first four cover image ids}}

the page script (gmx-chart-art.js) turns an image id into https://i.scdn.co/image/<image id>.
usage: build_chart_art.py [--max N]   look up at most N new tracks this run (default 300)
"""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

OUT = 'chart-art.json'
PAGES = ['friday.html', 'dj-support.html']
TRACK = re.compile(r'open\.spotify\.com/track/([A-Za-z0-9]{22})')
IMAGE = re.compile(r'/image/([A-Za-z0-9]{40})$')


def norm(x):
    x = unicodedata.normalize('NFKD', x).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', x).strip()


def lookup(tid):
    u = 'https://open.spotify.com/oembed?url=' + urllib.parse.quote('https://open.spotify.com/track/' + tid, safe='')
    req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (site build)'})
    with urllib.request.urlopen(req, timeout=15) as r:
        m = IMAGE.search(json.load(r).get('thumbnail_url') or '')
    return m.group(1) if m else ''


def picks(friday):
    """our picks carry no link, so match each to its friday row by title and first artist."""
    if not os.path.exists('picks.html'): return {}
    idx = {}
    for tid, t, a in re.findall(r'<span class="t"><a href="https://open\.spotify\.com/track/([A-Za-z0-9]{22})"[^>]*>(.*?)</a></span><span class="a">(.*?)</span>', friday):
        idx.setdefault(norm(re.sub(r'<[^>]+>', '', t)), []).append((norm(re.sub(r'<[^>]+>', '', a)), tid))
    out = {}
    p = open('picks.html', encoding='utf-8').read()
    for a, t in re.findall(r'<td class="ar-t">.*?<span translate="no">(.*?)</span></td>\s*<td class="ti">.*?<span translate="no">(.*?)</span>', p, re.S):
        first = norm(a.split(',')[0])
        hit = [tid for aa, tid in idx.get(norm(t), []) if first and first in aa]
        if hit: out[norm(a) + '|' + norm(t)] = hit[0]
    return out


def issues():
    """the first four covers each newsletter issue already shows, for the issue list."""
    import glob
    out = {}
    for f in sorted(glob.glob('newsletter/fgf-*.html')):
        ids = []
        for m in re.findall(r'/image/([A-Za-z0-9]{40})', open(f, encoding='utf-8').read()):
            if m not in ids: ids.append(m)
            if len(ids) == 4: break
        if ids: out[os.path.basename(f)[:-5]] = ids
    return out


def main():
    most = 300
    if '--max' in sys.argv: most = int(sys.argv[sys.argv.index('--max') + 1])
    try: old = json.load(open(OUT, encoding='utf-8'))
    except Exception: old = {}
    cover = dict(old.get('cover') or {})
    ids, friday = [], ''
    for f in PAGES:
        if not os.path.exists(f): continue
        s = open(f, encoding='utf-8').read()
        if f == 'friday.html': friday = s
        for tid in TRACK.findall(s):
            if tid not in ids: ids.append(tid)
    todo = [t for t in ids if t not in cover][:most]
    got = bad = 0
    for tid in todo:
        try:
            h = lookup(tid)
            if h: cover[tid] = h; got += 1
            else: bad += 1
        except Exception as e:
            bad += 1
            if getattr(e, 'code', 0) == 429 or bad >= 12 and not got:
                print('chart art: stopping early, %s' % e); break
        time.sleep(0.12)
    keep = {t: cover[t] for t in ids if t in cover}
    out = {'cover': keep, 'pick': picks(friday), 'issue': issues()}
    if out != old:
        json.dump(out, open(OUT, 'w', encoding='utf-8', newline='\n'), separators=(',', ':'), sort_keys=True)
    print('chart art: %d of %d tracks have a cover (%d new, %d failed), %d picks matched' % (len(keep), len(ids), got, bad, len(out['pick'])))


if __name__ == '__main__':
    try: main()
    except Exception as e: print('chart art: skipped, %s' % e)
