#!/usr/bin/env python3
"""index_hold: an unchecked copied tracklist stays out of google until its audio check is done (2027-01-01).

google cut the site from 836 indexed pages to 196 in december 2026. its spam policy names republished lists that
add nothing, even with credit, and 308 tracklists say in their own footer that nobody has checked them yet. those
pages stay live, linked and searchable here. only google is asked to wait.

the rule reads the page, there is no list of pages to keep up:
  held      tracklists/<slug>.html that says "not checked against the audio yet" and is not under "keep" in
            .github/index-hold.json. it gets the googlebot tag below and its url leaves sitemap.xml.
  released  a held page that no longer says it (the nightly audio check rewrote its footer) or was put under
            "keep". the tag comes off and the url goes back into sitemap.xml.
the tag is named googlebot, not robots, on purpose: bing and the ai search tools keep the page.

pace: at most PER_DAY pages are released on one utc day, counted in .github/index-hold.json under "released". the
rest stay held and go out on later runs, so a big batch, or a reworded footer, can never put hundreds of pages in
front of google at once.

runs in site_data_build.sh right before sitemap_lastmod.py, so a page the laptop rebuilt without the tag gets it
back on the next push. stdlib only.

usage: python3 .github/scripts/index_hold.py            (write)
       python3 .github/scripts/index_hold.py --check    (print what would change, write nothing, exit 1 if any)
"""
import glob, json, os, re, sys
from datetime import datetime, timedelta, timezone

SITE = "https://groovesmaxxing.com/"
SITEMAP = "sitemap.xml"
STATE = os.path.join(".github", "index-hold.json")
TAG = '<meta name="googlebot" content="noindex, follow">'
SAYS = re.compile(r"not\s+checked\s+against\s+the\s+audio\s+yet", re.I)
PER_DAY = 10
KEEP_DAYS = 14   # how long the release record is kept


def read(path):
    with open(path, encoding="utf-8", newline="") as fh:
        return fh.read()


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(text)


def eol(text):
    return "\r\n" if "\r\n" in text else "\n"


def add_tag(text):
    """the tag on its own line right before <title>. a page with no title is left alone and reported"""
    return re.subn(r"<title\b", lambda m: TAG + eol(text) + m.group(0), text, count=1)


def drop_tag(text):
    return re.sub(re.escape(TAG) + r"(?:\r?\n)?", "", text)


def sitemap_drop(sm, loc):
    return re.subn(r"[ \t]*<url>\s*<loc>" + re.escape(loc) + r"</loc>(?:(?!</url>).)*</url>[ \t]*(?:\r?\n)?", "", sm,
                   flags=re.S)


def sitemap_add(sm, loc, day):
    if "<loc>" + loc + "</loc>" in sm:
        return sm
    row = "<url><loc>%s</loc><lastmod>%s</lastmod></url>%s" % (loc, day, eol(sm))
    return sm.replace("</urlset>", row + "</urlset>", 1)


def load_state():
    """a broken file stops the run: guessing would release pages that were meant to wait"""
    doc = json.loads(read(STATE))
    if not isinstance(doc.get("keep"), dict) or not isinstance(doc.get("released"), dict):
        raise ValueError("%s needs a keep object and a released object" % STATE)
    return doc


def run(check=False, now=None):
    now = now or datetime.now(timezone.utc)
    day = now.date().isoformat()
    state = load_state()
    sm = before_sm = read(SITEMAP)
    today = list(state["released"].get(day, []))
    held, tagged, out, waiting, trouble = 0, [], [], [], []
    edits = {}
    for path in sorted(glob.glob("tracklists/*.html")):
        path = path.replace("\\", "/")
        slug = path[len("tracklists/"):-len(".html")]
        if slug == "index":
            continue
        text = read(path)
        loc = SITE + "tracklists/" + slug
        has = TAG in text
        if SAYS.search(text) and slug not in state["keep"]:
            held += 1
            if not has:
                text, n = add_tag(text)
                if not n:
                    trouble.append("%s has no <title>, not held" % path)
                    continue
                edits[path] = text
                tagged.append(slug)
            sm = sitemap_drop(sm, loc)[0]
        elif has:
            if len(today) >= PER_DAY:
                waiting.append(slug)
                sm = sitemap_drop(sm, loc)[0]   # a laptop render may have put the url back before its turn
                continue
            edits[path] = drop_tag(text)
            sm = sitemap_add(sm, loc, day)
            today.append(slug)
            out.append(slug)
    changed = bool(edits) or sm != before_sm
    if not check:
        for path, text in edits.items():
            write(path, text)
        if sm != before_sm:
            write(SITEMAP, sm)
        if out:
            oldest = (now.date() - timedelta(days=KEEP_DAYS)).isoformat()
            state["released"] = {d: s for d, s in state["released"].items() if d >= oldest}
            state["released"][day] = today
            write(STATE, json.dumps(state, indent=1, ensure_ascii=False) + "\n")
    print("index hold: %d held (%d newly tagged), %d released, %d waiting for a later day%s" % (
        held, len(tagged), len(out), len(waiting), ", check only" if check else ""))
    for s in out[:20]:
        print("  released " + s)
    for t in trouble:
        print("::warning::index hold: " + t)
    return changed


if __name__ == "__main__":
    did = run(check="--check" in sys.argv[1:])
    sys.exit(1 if did and "--check" in sys.argv[1:] else 0)
