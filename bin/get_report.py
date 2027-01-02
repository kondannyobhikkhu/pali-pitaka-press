#!/usr/bin/env python3
"""The four pages under Development, copied from ../PaliTexts/docs: progress (how much has English, book by book), repetitions (the 300 most frequent phrases, to be approved), pali-issues (.html, .js, -data.js), for a reader who knows Pali and nothing of the rest, and technical (the
same three). Puts the site's bar on top; in the technical one it turns drive paths into links to the repositories and leaves out the programs that are not part of this project.
Stops if a page no longer has the text it looks for, or if something technical is in Pali Issues. usage: get_report.py"""
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import approvals  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / 'PaliTexts' / 'docs'
GH = 'https://github.com/kondannyobhikkhu/'


def change(name, s, pairs):
    for a, b in pairs:
        if s.count(a) != 1:
            sys.exit(f'{name}: found {s.count(a)} times, not once: {a[:90]}')
        s = s.replace(a, b)
    return s


TABS = [('pali-issues', 'Pali Issues'), ('progress', 'Progress'), ('repetitions', 'Repetitions'), ('teaching-words', 'Teaching Words'), ('technical', 'Technical Details')]


def bar(page):
    s = (ROOT / 'plan.html').read_text()
    s = s[s.index('<div id="site">'):s.index('<nav class="sub"')]
    return s + '<nav class="sub" aria-label="Development">' + ''.join(
        f'<a href="{p}.html"{" aria-current=" + chr(34) + "page" + chr(34) if p == page else ""}>{t}</a>' for p, t in TABS) + '</nav>'


# the sizes of the two pages as PaliTexts writes them -> the site's (base.css, STYLE.md)
SIZES = {34: 'title', 30: 'head', 28: 'head', 27: 'head', 23: 'sub', 22: 'sub', 21: 'sub', 20: 'body', 19: 'body', 18: 'body', 16: 'small', 15: 'small'}


def style(name, s):
    def size(m):
        if int(m[2]) not in SIZES:
            sys.exit(f'{name}: a text size the site does not have: {m[2]}px. Add it to SIZES')
        return f'{m[1]}var(--{SIZES[int(m[2])]})'
    s = re.sub(r'(font(?:-size)?:\s*(?:\d00 )?)(\d+)px', size, s)
    return re.sub(r'border-radius:(3|5|6)px(?=[;}])', 'border-radius:var(--round)', s)


def site(src, name, title):
    """the parts every page needs: policy, title, bar, scripts"""
    page = (SRC / f'{src}.html').read_text()
    page, n = re.subn(r'<nav class="sub".*?</nav>\n?', '', page, flags=re.S)
    if n != 1:
        sys.exit(f'{src}.html: {n} bars of its own, not one')
    page = re.sub(r'(?:nav)?\.sub(?![\w-])[^{}]*\{[^}]*\}', '', page)  # the style of its own bar
    page = style(f'{src}.html', page)
    return change(f'{src}.html', page, [
        (f'<title>{title}</title>', f'''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'none'; base-uri 'none'">
<title>{title} · Pali Piṭaka Press</title><link rel="icon" href="data:,">'''),
        ('</head>', '<link rel="stylesheet" href="dev.css">\n<script src="lang.js"></script>\n<script src="look.js"></script>\n</head>'),
        ('<body>', '<body data-reader="reader.html" data-english>\n' + bar(name)),
        (f'src="{src}_data.js"', f'src="{name}-data.js"'), (f'src="{src}.js"', f'src="{name}.js"')])


def progress():
    """Progress says how many Pali Issues are approved as of this run: PaliTexts can only count them in the file published before"""
    sys.dont_write_bytecode = True
    sys.path.append(str(SRC.parent / 'bin'))
    import checked
    f, (yes, of) = ROOT / 'progress-data.js', checked.questions()
    s, n = re.subn(r'(\["Pali Issues", ?)\d+, ?\d+\]', rf'\g<1>{yes},{of}]', f.read_text())
    if n != 1:
        sys.exit(f'progress-data.js: {n} rows "Pali Issues", not one')
    f.write_text(s)
    print(f'Progress: {yes} of {of} Pali Issues approved')


def main():
    out = {}
    out['pali-issues.html'] = change('pali_issues.html', site('pali_issues', 'pali-issues', 'Pali Issues'), [
        ('src="pali-issues.js"></script>', 'src="pali-issues.js"></script><script src="jump.js"></script>')])
    out['pali-issues.js'] = (SRC / 'pali_issues.js').read_text()
    page = site('technical_details', 'technical', 'Technical Details')
    page = re.sub(r'<code>~/PaliTexts/([^<]*)</code>', rf'<a href="{GH}PaliTexts">PaliTexts</a> <code>\1</code>', page)
    i = page.index('<details><summary>Keys in pvim')
    page = page[:i] + page[page.index('</details>', i) + 11:]
    out['technical.html'] = change('technical_details.html', page, [
        ('src="technical.js"></script>', 'src="technical.js"></script><script src="jump.js"></script>'),
        ('<code>~/pali-pitaka-press/</code>', f'<a href="{GH}pali-pitaka-press">pali-pitaka-press</a>'),
        ('let pvim show a repeated passage always', 'let a program show a repeated passage always'),
        ('<summary>Where the files are</summary><div class="scroll">', '<summary>Where the files are</summary><div class="scroll"><p>The PaliTexts repository is private; the one of the website is public.</p>'),
        ('</main>', '<p><a href="plan.html">The plan of this website</a></p>\n</main>')])
    out['progress.html'] = site('progress', 'progress', 'Progress').replace(' data-english>', '>', 1)      # short, so its Thai is in lang.js
    out['progress.js'] = (SRC / 'progress.js').read_text()
    out['repetitions.html'] = site('repetitions', 'repetitions', 'Repetitions')
    # the later answer counts, this browser's or the published one; what is typed but not submitted is never lost
    both = '{ ...D.review, ...read() }'
    js = (SRC / 'repetitions.js').read_text()
    if js.count(both) == 2:
        js = change('repetitions.js', js.replace(both, 'latest()'), [("const D = window.REPETITIONS;", '''const D = window.REPETITIONS;
function latest() {
  const mine = read(), out = { ...D.review }, when = m => Date.parse(m?.date) || 0;
  for (const k in mine) out[k] = !out[k] || when(mine[k]) >= when(out[k]) ? mine[k] : { ...out[k], ...(mine[k].draft ? { draft: mine[k].draft } : {}) };
  return out;
}''')])
    elif 'function latest()' not in js:
        sys.exit('repetitions.js: how the answers are read has changed')
    out['repetitions.js'] = js
    js = change('technical_details.js', (SRC / 'technical_details.js').read_text(), [
        ('pvim, the Reader and the books all put', 'The Reader and the books put'),
        (" pvim: [900, 10, 'pvim', 'read, correct, approve'], print: [900, 105, 'PaliPrint', 'previews and booklets'],", ''),
        ("'pali-pvim', 'pey-pvim', 'bbl-pvim', 'pali-print', 'pey-print', 'bbl-print', ", ''),
        ("'pvim and PaliPrint read the files directly, so a saved change shows there at once.', ", ''),
        ('You move it in pvim. A check makes sure', 'It is moved in the text file. A check makes sure'),
        ("'pvim and PaliPrint show it at once, the website after the next JSON.', 'If that sutta", "'The website shows it after the next JSON.', 'If that sutta"),
        ("'pvim and PaliPrint show it at once, the website after the next JSON.', 'If the sutta", "'The website shows it after the next JSON.', 'If the sutta"),
        ('You press <leader>r in pvim, and the peyyāla file records it.', 'The peyyāla file records it.'),
        ('The page technical_details.html', 'The page technical.html')])
    js = re.sub(r" pvim print(?= )", '', js)
    js = re.sub(r"(?: \w+-(?:pvim|print))+(?=[ '])", '', js)
    js = js.replace("'pey pvim json", "'pey json")
    out['technical.js'] = js
    for src, name in (('pali_issues', 'pali-issues'), ('progress', 'progress'), ('repetitions', 'repetitions'), ('teaching_words', 'teaching-words'), ('technical_details', 'technical')):      # teaching-words.html and .js are this repository's own
        out[f'{name}-data.js'] = (SRC / f'{src}_data.js').read_text().replace('Made by bin/', 'Made in the PaliTexts repository, by bin/', 1)
    for name, s in out.items():
        words = r'pvim|PaliPrint|PPP|~/|/home/'
        if name in ('pali-issues.html', 'pali-issues-data.js', 'repetitions.html', 'repetitions-data.js', 'teaching-words-data.js'):  # nothing technical for the reviewer (user, 2026-12-26)
            words += r'|JSON|json|repositor|GitHub|github|[a-z]\.txt'
        if name.startswith('progress'):                  # only what the website has: nothing of how the work is run (user, 2026-12-29)
            words += r'|[Cc]laude|[Ss]ession|[Tt]oken|\$\d'
        left = re.findall(rf'.{{0,40}}(?:{words}).{{0,40}}', s.split('\n', 1)[1])
        if left:
            sys.exit(f'{name}: still there: {left[:3]}')
    for name in ('pali-issues.js', 'progress.js', 'repetitions.js', 'technical.js'):
        out[name] = style(name, out[name])
    for name, s in out.items():
        (ROOT / name).write_text(s)
    (ROOT / 'gloss.js').write_text((SRC / 'gloss.js').read_text())          # the meaning of each word (Digital Pāli Dictionary), looked up as a line is shown; for any page
    shutil.rmtree(ROOT / 'gloss', ignore_errors=True)
    shutil.copytree(SRC / 'gloss', ROOT / 'gloss')
    approvals.main()
    progress()
    print(*out)


if __name__ == '__main__':
    main()
