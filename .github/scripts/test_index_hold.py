"""tests for index_hold.py, temp folders only.   python3 .github/scripts/test_index_hold.py"""
import json, os, sys, tempfile, unittest
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import index_hold as ih  # noqa: E402

SAYS = "<footer>times and names as they posted them, not checked against\r\nthe audio yet.</footer>"
LOC = "<url><loc>https://groovesmaxxing.com/tracklists/%s</loc><lastmod>2026-12-01</lastmod></url>\r\n"


def at(day):
    return datetime(2027, 1, day, 12, tzinfo=timezone.utc)


class Hold(unittest.TestCase):
    def setUp(self):
        self.old, self.tmp = os.getcwd(), tempfile.TemporaryDirectory()
        os.chdir(self.tmp.name)
        os.makedirs("tracklists"); os.makedirs(".github")
        self.slugs = []
        self.state({"own-keep": "checking it first"})

    def tearDown(self):
        os.chdir(self.old); self.tmp.cleanup()

    def state(self, keep):
        ih.write(ih.STATE, json.dumps({"keep": keep, "released": {}}))

    def page(self, slug, foot):
        ih.write("tracklists/%s.html" % slug, "<head>\r\n<meta charset=\"utf-8\">\r\n<title>x</title></head>%s" % foot)
        if slug not in self.slugs:
            self.slugs.append(slug)

    def sitemap(self):
        ih.write(ih.SITEMAP, "<urlset>\r\n" + "".join(LOC % s for s in self.slugs) + "</urlset>\r\n")

    def tagged(self, slug):
        return ih.TAG in ih.read("tracklists/%s.html" % slug)

    def test_holds_only_the_unchecked_page(self):
        self.page("copied", SAYS); self.page("ours", "<footer>ours</footer>"); self.page("own-keep", SAYS)
        self.sitemap(); ih.run(now=at(1))
        self.assertEqual([self.tagged(s) for s in ("copied", "ours", "own-keep")], [True, False, False])
        sm = ih.read(ih.SITEMAP)
        self.assertNotIn("tracklists/copied<", sm)
        self.assertEqual(sm.count("<url>"), 2)
        self.assertNotIn("\n", sm.replace("\r\n", ""))

    def test_second_run_changes_nothing(self):
        self.page("copied", SAYS); self.sitemap(); ih.run(now=at(1))
        was = ih.read("tracklists/copied.html"), ih.read(ih.SITEMAP)
        self.assertFalse(ih.run(check=True, now=at(1))); ih.run(now=at(1))
        self.assertEqual(was, (ih.read("tracklists/copied.html"), ih.read(ih.SITEMAP)))

    def test_release_gives_the_same_page_back(self):
        self.page("copied", SAYS); self.sitemap(); ih.run(now=at(1))
        t = ih.read("tracklists/copied.html").replace(SAYS, "<footer>checked</footer>")
        ih.write("tracklists/copied.html", t); ih.run(now=at(2))
        self.assertEqual(ih.read("tracklists/copied.html"), t.replace(ih.TAG + "\r\n", ""))
        self.assertIn("tracklists/copied</loc><lastmod>2027-01-02<", ih.read(ih.SITEMAP))

    def test_releases_are_paced_by_the_day(self):
        for i in range(25):
            self.page("p%02d" % i, SAYS)
        self.sitemap(); ih.run(now=at(1))
        for s in self.slugs:
            ih.write("tracklists/%s.html" % s, ih.read("tracklists/%s.html" % s).replace(SAYS, ""))
        left = []
        for d in (2, 2, 3, 4):
            ih.run(now=at(d)); left.append(sum(self.tagged(s) for s in self.slugs))
        self.assertEqual(left, [15, 15, 5, 0])
        self.assertEqual(ih.read(ih.SITEMAP).count("<url>"), 25)

    def test_check_writes_nothing(self):
        self.page("copied", SAYS); self.sitemap()
        self.assertTrue(ih.run(check=True, now=at(1)))
        self.assertFalse(self.tagged("copied"))

    def test_broken_state_stops(self):
        self.page("copied", SAYS); self.sitemap(); ih.write(ih.STATE, "{}")
        with self.assertRaises(ValueError):
            ih.run(now=at(1))


if __name__ == "__main__":
    unittest.main()
