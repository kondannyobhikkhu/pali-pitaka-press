#!/usr/bin/env python3
"""The pages under Development, copied from ../PaliTexts/docs: progress (how much has English, book by book), translation-dictionary and stock-phrases (only their data; repetitions.html and teaching-words.html lead there), pali-issues (.html, .js, -data.js), for a reader who knows Pali and nothing of the rest, and technical (the
same three). Puts the site's bar on top; in the technical one it turns drive paths into links to the repositories and leaves out the programs that are not part of this project.
A page that no longer has the text looked for here, or has something technical where it may not be, stays as last published and is named (HELD ...); the others go on. usage: get_report.py"""
import re
import shutil
import subprocess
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


TABS = [('progress', 'Progress'), ('pali-issues', 'Pali Issues'), ('translation-dictionary', 'Translation Dictionary'), ('stock-phrases', 'Stock Phrases'), ('technical', 'Technical Details')]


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


def data(src, name):
    return {f'{name}-data.js': (SRC / f'{src}_data.js').read_text().replace('Made by bin/', 'Made in the PaliTexts repository, by bin/', 1)}


def pali_issues():
    out = data('pali_issues', 'pali-issues')
    out['pali-issues.html'] = change('pali_issues.html', site('pali_issues', 'pali-issues', 'Pali Issues'), [
        ('src="pali-issues.js"></script>', 'src="pali-issues.js"></script><script src="jump.js"></script>')])
    out['pali-issues.js'] = (SRC / 'pali_issues.js').read_text()
    return out


def technical():
    out = data('technical_details', 'technical')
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
    return out


def progress_page():
    return {**data('progress', 'progress'), 'progress.js': (SRC / 'progress.js').read_text(),
            'progress.html': site('progress', 'progress', 'Progress').replace(' data-english>', '>', 1)}      # short, so its Thai is in lang.js


def check(out):
    for name, s in out.items():
        words = r'pvim|PaliPrint|PPP|~/|/home/'
        if name in ('pali-issues.html', 'pali-issues-data.js', 'translation-dictionary-data.js', 'stock-phrases-data.js'):  # nothing technical for the reviewer (user, 2026-12-26)
            words += r'|JSON|json|repositor|GitHub|github|[a-z]\.txt'
        if name.startswith('progress'):                  # only what the website has: nothing of how the work is run (user, 2026-12-29)
            words += r'|[Cc]laude|[Ss]ession|[Tt]oken|\$\d'
        left = re.findall(rf'.{{0,40}}(?:{words}).{{0,40}}', s.split('\n', 1)[1])
        if left:
            sys.exit(f'{name}: still there: {left[:3]}')
        if name.endswith('.js') and subprocess.run(['node', '--check', '-'], input=s, text=True, capture_output=True).returncode:
            sys.exit(f'{name}: not whole, a browser could not read it')


def page(title, build, after=None):
    """One page with its files: all of them, or, if anything is wrong, all as last published (user, 2027-01-02: one fault never holds up the rest)"""
    was = {}
    try:
        out = build()
        check(out)
        for name in out:
            if name in ('pali-issues.js', 'progress.js', 'technical.js'):
                out[name] = style(name, out[name])
        was = {n: (ROOT / n).read_bytes() for n in [*out, 'suttas/index.json'] if (ROOT / n).exists()}
        for name, s in out.items():
            (ROOT / name).write_text(s)
        if after:
            after()
        print(title, 'made again')
    except (SystemExit, Exception) as e:
        for n, b in was.items():
            (ROOT / n).write_bytes(b)
        print(f'HELD {title}: {e or type(e).__name__}; stays as published'.replace('\n', ' '))


def gloss():
    """the meaning of each word (Digital Pāli Dictionary), looked up as a line is shown; for any page"""
    new = ROOT / 'gloss.new'
    shutil.rmtree(new, ignore_errors=True)
    shutil.copytree(SRC / 'gloss', new)
    shutil.rmtree(ROOT / 'gloss', ignore_errors=True)
    new.rename(ROOT / 'gloss')
    return {'gloss.js': (SRC / 'gloss.js').read_text()}


def main():
    page('Pali Issues', pali_issues, approvals.main)
    page('Progress', progress_page, progress)            # after Pali Issues, which it counts
    page('Translation Dictionary', lambda: data('teaching_words', 'translation-dictionary'))      # its .html and .js, and those of Stock Phrases, are this repository's own
    page('Stock Phrases', lambda: data('stock_phrases', 'stock-phrases'))
    page('Technical Details', technical)
    page('The meanings of the words', gloss)


if __name__ == '__main__':
    main()
