"""tests for build_support.py, no files read but temp ones.   python3 .github/scripts/test_build_support.py"""
import os, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_support as b  # noqa: E402

NAMES = {'adam ten': 'adam-ten', 'luch': 'luch', 'jackie it': 'jackie-it', 'samm be': 'samm-be', 'rafael': 'rafael'}
LABELS = {'toolroom': 'toolroom'}


def page(h1, *rows):
    return f'<h1>{h1}</h1><table>' + ''.join(f'<tr><td class="t">0:00</td><td class="n">1</td><td class="x">{r}</td></tr>' for r in rows) + '</table>'


def a(slug, name): return f'<a href="../artists/{slug}">{name}</a>'


class Count(unittest.TestCase):
    def go(self, *pages):
        rows, used = b.count([(f'set-{i}', p) for i, p in enumerate(pages)], NAMES, LABELS)
        return {b.text(r['who']) + ' - ' + r['title']: [d['name'] for d in r['djs']] for r in rows}, used

    def test_three_different_djs_make_the_list(self):
        got, used = self.go(page('One', 'X - Song'), page('Two', 'X - Song'), page('Three', 'X - Song'), page('Three', 'X - Song'), page('One', 'Y - Other'))
        self.assertEqual(got, {'X - Song': ['One', 'Three', 'Two']})
        self.assertEqual(used, 5)

    def test_a_guess_and_an_id_do_not_count(self):
        got, used = self.go(page('One', 'X - Song'), page('Two', 'X - Song'), page('Three', 'X - Song<span class="soft">(?)</span>'), page('Four', 'ID - ID'))
        self.assertEqual((got, used), ({}, 2))

    def test_own_record_own_remix_and_a_b2b_partner_do_not_count(self):
        row = 'N.O.Y &amp; Jackie - Let Me House U (Luch Remix)'
        got, _ = self.go(page('One', row), page('Two', row), page('Three', row), page(a('jackie-it', 'Jackie (IT)'), row), page(a('luch', 'Luch'), row),
                         page(a('luch', 'Luch') + ' b2b Solomun', row))
        self.assertEqual(list(got.values()), [['One', 'Three', 'Two']])

    def test_one_dj_written_two_ways_is_one_dj(self):
        got, _ = self.go(page(a('samm-be', 'Samm (BE)'), 'X - Song'), page('Ajna B2B Samm', 'X - Song'), page('Ajna', 'X - Song'), page('Two', 'X - Song'))
        self.assertEqual(len(got['X - Song']), 3)

    def test_spellings_join_and_a_remix_stays_apart(self):
        got, _ = self.go(page('One', 'X, Y - Song (Extended Mix)'), page('Two', 'X &amp; Y - Song (unreleased)'), page('Three', 'Y - Song'), page('Four', 'X - Song (Luch Remix)'),
                         page('Five', 'Somebody Else - Song'))
        self.assertEqual(list(got.values()), [['One', 'Three', 'Two']])

    def test_who_is_billed(self):
        who = lambda h1: [n for _, n, _ in b.billed(f'<h1>{h1}</h1>', NAMES, LABELS)]
        self.assertEqual(who(a('adam-ten', 'Adam Ten') + ' b2b Mita Gami'), ['Adam Ten', 'Mita Gami'])
        self.assertEqual(who('Dave Seaman B2B Anthony Pappa'), ['Dave Seaman', 'Anthony Pappa'])
        self.assertEqual(who(a('luch', 'Luch') + ' @ Solomun +1, Pacha Ibiza 2026'), ['Luch'])
        self.assertEqual(who('Joris Voorn presents Trip To Galaxy'), ['Joris Voorn'])
        self.assertEqual(who(a('rafael', 'Rafael') + ' &amp; friends'), ['Rafael'])
        self.assertEqual(who('Toolroom'), [])

    def test_a_broken_read_never_empties_the_page(self):
        old = os.getcwd()
        with tempfile.TemporaryDirectory() as t:
            os.chdir(t)
            try:
                os.makedirs('tracklists'); os.makedirs('artists'); os.makedirs('labels')
                was = f'x {b.START}old{b.END} last refresh 1 jan 2027'
                open(b.PAGE, 'w', encoding='utf-8').write(was)
                with self.assertRaises(SystemExit): b.main([])
                self.assertEqual(open(b.PAGE, encoding='utf-8').read(), was)
            finally:
                os.chdir(old)


if __name__ == '__main__':
    unittest.main()
