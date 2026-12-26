#!/usr/bin/env python3
"""report.html, report.js, report-data.js: the site's copy of the report made in ../PaliTexts/docs (data_report.*). Puts the site's bar on top, turns drive paths into
links to the repositories, and leaves out the programs that are not part of this project. Stops if the report no longer has the text it looks for. usage: get_report.py"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / 'PaliTexts' / 'docs'
GH = 'https://github.com/kondannyobhikkhu/'


def change(name, s, pairs):
    for a, b in pairs:
        if s.count(a) != 1:
            sys.exit(f'{name}: found {s.count(a)} times, not once: {a[:90]}')
        s = s.replace(a, b)
    return s


def bar():
    s = (ROOT / 'plan.html').read_text()
    s = s[s.index('<div id="site">'):s.index('</nav>', s.index('<nav class="sub"')) + 6]
    here = ' aria-current="page"'
    return change('plan.html', s, [(f'<a href="plan.html"{here}>', '<a href="plan.html">'), ('<nav class="sub" aria-label="Development"><a href="report.html">', f'<nav class="sub" aria-label="Development"><a href="report.html"{here}>')])


def main():
    page, js, data = ((SRC / f'data_report{x}').read_text() for x in ('.html', '.js', '_data.js'))
    page = re.sub(r'<code>~/PaliTexts/([^<]*)</code>', rf'<a href="{GH}PaliTexts">PaliTexts</a> <code>\1</code>', page)
    i = page.index('<details><summary>Keys in pvim')
    page = page[:i] + page[page.index('</details>', i) + 11:]
    page = change('data_report.html', page, [
        ('<title>Sutta data report</title>', '''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'none'; base-uri 'none'">
<title>Report · Pali Piṭaka Press</title><link rel="icon" href="data:,">'''),
        ('</head>', '<link rel="stylesheet" href="dev.css">\n<script src="look.js"></script>\n</head>'),
        ('<body>', '<body data-reader="reader.html">\n' + bar()),
        ('<code>~/pali-pitaka-press/</code>', f'<a href="{GH}pali-pitaka-press">pali-pitaka-press</a>'),
        ('let pvim show a repeated passage always', 'let a program show a repeated passage always'),
        ('<summary>Where the files are</summary><div class="scroll">', '<summary>Where the files are</summary><div class="scroll"><p>The PaliTexts repository is private; the one of the website is public.</p>'),
        ('src="data_report_data.js"', 'src="report-data.js"'), ('src="data_report.js"', 'src="report.js"')])
    js = change('data_report.js', js, [
        ('data_report.html: tabs', 'report.html (copied by bin/get_report.py): tabs'), ('data_report_data.js (bin/data_report.py)', 'report-data.js'),
        ('pvim, the Reader and the books all put', 'The Reader and the books put'),
        (" pvim: [900, 10, 'pvim', 'read, correct, approve'], print: [900, 105, 'PaliPrint', 'previews and booklets'],", ''),
        ("'pali-pvim', 'pey-pvim', 'bbl-pvim', 'pali-print', 'pey-print', 'bbl-print', ", ''),
        ("'pvim and PaliPrint read the files directly, so a saved change shows there at once.', ", ''),
        ('You move it in pvim. A check makes sure', 'It is moved in the text file. A check makes sure'),
        ("'pvim and PaliPrint show it at once, the website after the next JSON.', 'If that sutta", "'The website shows it after the next JSON.', 'If that sutta"),
        ("'pvim and PaliPrint show it at once, the website after the next JSON.', 'If the sutta", "'The website shows it after the next JSON.', 'If the sutta"),
        ('You press <leader>r in pvim, and the peyyāla file records it.', 'The peyyāla file records it.'),
        ('  line ${t.line} in pvim', '  line ${t.line} of the file'), ('${reader}?review#', '${reader}#')])
    js = re.sub(r" pvim print(?= )", '', js)
    js = re.sub(r"(?: \w+-(?:pvim|print))+(?=[ '])", '', js)
    js = js.replace("'pey pvim json", "'pey json")
    for name, s in (('report.html', page), ('report.js', js), ('report-data.js', data)):
        left = re.findall(r'.{0,40}(?:pvim|PaliPrint|PPP|~/|/home/).{0,40}', s)
        if left:
            sys.exit(f'{name}: still there: {left[:3]}')
    for name, s in (('report.html', page), ('report.js', js), ('report-data.js', data.replace('Made by bin/data_report.py', 'Made in the PaliTexts repository, by bin/data_report.py', 1))):
        (ROOT / name).write_text(s)
    print('report.html, report.js, report-data.js')


if __name__ == '__main__':
    main()
