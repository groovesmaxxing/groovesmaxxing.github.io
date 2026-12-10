#!/usr/bin/env python3
"""label_font.py: the site's label font, in one place (2026-12-10).

Every page, shared stylesheet and script asks for the family 'Space Mono' when it sets a label (nav, kickers, tags,
meta rows, buttons, chips, taglines). That name is a slot, not a font: gmx-fonts.css decides which files fill it
(Space Mono until 2026-10-31, JetBrains Mono until 2026-12-10, Poppins from 2026-12-10, the display family the home
page took on 2026-12-10). So the switch is the slot block in gmx-fonts.css, and page generators that still write
'Space Mono' come out right with no change.

The block this tool writes, between the label-slot markers in gmx-fonts.css:
  - 'Space Mono' 400 -> poppins-600, 700 -> poppins-900 (latin, latin-ext, devanagari)
  - 'GMX Data' 400/700 -> the jetbrainsmono files: real monospace for rows that line up (track times, track numbers,
    the source column, the tracklist card count/date row)
  - :root --gmx-label and --gmx-data, for new code
  - DATA selectors pinned to --gmx-data, LABEL selectors pulled to a tighter tracking (the display face runs wide
    at the mono's .1em to .16em letter-spacing); uppercase kickers keep their wide tracking

  python3 .github/scripts/label_font.py           # write the block (idempotent: same input, same bytes)
  python3 .github/scripts/label_font.py --check   # exit 1 if the block is missing or stale, and list the pages
                                                  # that ask for 'Space Mono' without loading gmx-fonts.css
stdlib only. gmx-fonts.css keeps its own line endings."""
import glob
import io
import os
import re
import sys

CSS = 'gmx-fonts.css'
START, END = '/* label-slot:start (written by .github/scripts/label_font.py, edit there) */', '/* label-slot:end */'
LATIN = ('U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, '
         'U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD')
LATIN_EXT = ('U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, '
             'U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF')
DEVA = ('U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, '
        'U+A8E0-A8FF, U+11B00-11B0A')
VIET = ('U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, '
        'U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB')
# rows that line up stay monospace: track time, track number, the source/confidence column, tracklist card meta row
DATA = ['td.t', 'td.n', 'td.ct', '.tlc .ct']
# lowercase labels the mono set at .06em to .16em; the display face reads right at about .03em
LABEL = ['.back', '.lab', '.soft', '.sig', '.g', '.gnote', '.key', '.rail a.r', '.foot', '.fine', '.note', '.lk',
         '.mono', '.pn a', '.fact .k', '.rel .l', '.subtle', '.wip p', '.more', '.pill', '.nls button', '.nls .nn',
         '.gmx-hnav a', '.gmx-tabs a', '.gmx-skip', '.gmx-chip', '.gmx-quick-chip', '.gmx-quick-rl', '.gmx-quick-count',
         '.gmx-quick-all', '.gmx-quick-hit .s', '.gmx-sheet-sub', '.gmx-acct-btn', '.gmx-acct-sub', '.gmxa-pill',
         '.gmxa-duo', '.gmxa-sub', '.gmxa-eye', '.gmxa-eye2', '.gmx-src', '.gmxa-src2', '.gmxa-out']


def face(fam, w, f, rng):
    return ("@font-face {\n  font-family: '%s';\n  font-style: normal;\n  font-weight: %d;\n  font-display: swap;\n"
            "  src: url(/fonts/%s.woff2) format('woff2');\n  unicode-range: %s;\n}" % (fam, w, f, rng))


def block():
    out = [START,
           "/* label font (2026-12-10): the 'Space Mono' family is the site's label-font slot (see the note at the top of",
           "   this file). it now serves Poppins, the display family: 600 for the regular weight, 900 for bold. 'GMX Data'",
           "   keeps the jetbrains mono files for the rows that line up. the font-face order matches the poppins blocks above. */"]
    for w, pw in ((400, 600), (700, 900)):
        for sub, rng in (('devanagari', DEVA), ('latin-ext', LATIN_EXT), ('latin', LATIN)):
            out.append(face('Space Mono', w, 'poppins-%d-%s' % (pw, sub), rng))
    for w in (400, 700):
        jw = 600 if w == 400 else 700
        for sub, rng in (('vietnamese', VIET), ('latin-ext', LATIN_EXT), ('latin', LATIN)):
            out.append(face('GMX Data', w, 'jetbrainsmono-%d-%s' % (jw, sub), rng))
    out.append(":root{--gmx-label:'Space Mono',Poppins,sans-serif;--gmx-data:'GMX Data',ui-monospace,monospace}")
    out.append('html body :is(%s){font-family:var(--gmx-data) !important;letter-spacing:0 !important;'
               'font-variant-numeric:tabular-nums}' % ','.join(DATA))
    out.append('html body :is(%s){letter-spacing:.03em !important}' % ','.join(LABEL))
    out.append(END)
    return '\n'.join(out)


OLD_FACE = re.compile(r"/\* [a-z-]+ \*/\s*@font-face \{\s*font-family: 'Space Mono';[^}]*\}\s*", re.S)


def render(text):
    nl = '\r\n' if '\r\n' in text else '\n'
    t = text.replace('\r\n', '\n')
    b = block()
    if START in t:
        i, j = t.index(START), t.index(END) + len(END)
        t = t[:i] + b + t[j:]
    else:
        m = list(OLD_FACE.finditer(t))
        if not m:
            raise SystemExit('label_font: no label-slot block and no old Space Mono faces in ' + CSS)
        i, j = m[0].start(), m[-1].end()
        t = t[:i] + b + '\n\n' + t[j:]
    return t.replace('\n', nl)


def missing_pages():
    out = []
    for p in sorted(glob.glob('**/*.html', recursive=True)):
        s = io.open(p, encoding='utf-8', errors='replace').read()
        if 'Space Mono' in s and 'gmx-fonts.css' not in s:
            out.append(p.replace(os.sep, '/'))
    return out


def main():
    check = '--check' in sys.argv[1:]
    cur = io.open(CSS, encoding='utf-8', newline='').read()
    new = render(cur)
    if check:
        miss = missing_pages()
        for p in miss:
            print('label_font: %s asks for Space Mono without gmx-fonts.css' % p)
        if new != cur:
            print('label_font: the label-slot block in %s is missing or stale: run label_font.py' % CSS)
            sys.exit(1)
        print('label_font: block current, %d page(s) outside the switch' % len(miss))
        return
    if new != cur:
        io.open(CSS, 'w', encoding='utf-8', newline='').write(new)
        print('label_font: wrote the label-slot block into ' + CSS)
    else:
        print('label_font: already current')


if __name__ == '__main__':
    main()
