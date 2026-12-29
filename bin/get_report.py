#!/usr/bin/env python3
"""The three pages under Development, copied from ../PaliTexts/docs: progress (how much has English, book by book), pali-issues (.html, .js, -data.js), for a reader who knows Pali and nothing of the rest, and technical (the
same three). Puts the site's bar on top; in the technical one it turns drive paths into links to the repositories and leaves out the programs that are not part of this project.
Stops if a page no longer has the text it looks for, or if something technical is in Pali Issues. usage: get_report.py"""
import re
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


TABS = [('pali-issues', 'Pali Issues'), ('progress', 'Progress'), ('technical', 'Technical Details')]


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


# one button for each large group: marks as right what has no mark yet, and can be taken back (user, 2026-12-27). Never touches a "Wrong" or a note; not for the questions
GROUPS = [
    ("const plain = s => s.normalize", """// ---- one button for a whole group: only what has no mark yet; `all` = marked this way
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* private window */ } };
function together(id, xs, right = 'right') {
  const open_ = xs.filter(x => !marks[idOf(x)]), done = xs.filter(x => marks[idOf(x)]?.all);
  const act = f => () => { f(); keep(); const y = scrollY; draw(); if (now && !$('card').classList.contains('idle')) open(now); scrollTo(0, y); document.querySelector(`#${id} button`)?.focus({ preventScroll: true }); };
  return el('div', { className: 'row together', id },
    open_.length ? el('button', { type: 'button', textContent: open_.length === xs.length ? `Mark all ${xs.length} as ${right}` : `Mark the other ${open_.length} as ${right}`, onclick: act(() => open_.forEach(x => { marks[idOf(x)] = { ok: true, all: true }; })) }) : null,
    done.length ? el('button', { type: 'button', textContent: `Undo (${done.length} marked together)`, onclick: act(() => done.forEach(x => { const m = marks[idOf(x)]; if (m.note) marks[idOf(x)] = { note: m.note }; else delete marks[idOf(x)]; })) }) : null);
}
const plain = s => s.normalize"""),
    ("ask('ds', R.decisions);", "ask('ds', R.decisions); $('ds-all')?.remove(); $('ds').before(together('ds-all', R.decisions.filter(left), 'agreed'));"),
    ("$('forms').replaceChildren(...(words.length", "$('forms').replaceChildren(...(f || filter !== 'all' ? [] : [together('forms-all', R.forms.flatMap(g => g.xs).filter(left))]), ...(words.length"),
    ("g.intro ? el('p', { textContent: g.intro }) : '', g.heads", "g.intro ? el('p', { textContent: g.intro }) : '', together(`g${i}-all`, mine), g.heads"),
    ("set({ ok: marks[idOf(x)]?.ok === v ? null : v });", "set({ ok: marks[idOf(x)]?.ok === v ? null : v, all: undefined });"),
    # what is approved (bin/approvals.py) is out of the lists, in a fold at the foot of the page (user, 2026-12-27); a mark or note against it can still be saved
    ("const idOf = x => String(x.id ?? x.n),", "const YES = new Set(D.approved ?? []), left = x => !YES.has(idOf(x)), idOf = x => String(x.id ?? x.n),"),
    ("$(id).replaceChildren(...qs.map(", "$(id).replaceChildren(...qs.filter(left).map("),
    ("const f = plain($('find').value.trim()), pass", "sunk(); const f = plain($('find').value.trim()), pass"),
    ("const fits = x => pass(x)", "const fits = x => left(x) && pass(x)"),
    ("const mine = xs.filter(x => x.g === i); return [", "const mine = xs.filter(x => x.g === i); return !mine.length ? [] : ["),
    # an entry with no column in its group's table (SN's ablatives) is listed under it, not lost
    ("g.heads ? matrix(g, mine) : table(mine)", "...(g.heads ? [mine.some(x => x.row) ? matrix(g, mine.filter(x => x.row)) : '', mine.some(x => !x.row) ? table(mine.filter(x => !x.row)) : ''] : [table(mine)])"),
    ("$('save').disabled = !Object.keys(marks).length;\n}", """$('save').disabled = !order.some(toSave);
}
const toSave = x => { const m = marks[idOf(x)]; return !!m && (left(x) || m.ok === false || !!m.note); };
function sunk() {
  const xs = order.filter(x => !left(x)), box = $('approved');
  box.hidden = !xs.length;
  box.replaceChildren(el('summary', { textContent: `Approved (${xs.length})` }), el('div', {}, table(xs.filter(x => x.g !== undefined)), el('div', { className: 'chips' }, ...xs.filter(x => x.g === undefined).map(x => x.id ? el('button', { type: 'button', className: `f ${state(x)}`, textContent: `${x.id}  ${x.t}`, onclick: () => open(x) }) : button(x)))));
}"""),
    ("note.oninput = () => { set({ note: note.value.trim() }); $('save').disabled = !Object.keys(marks).length; };", "note.oninput = () => { set({ note: note.value.trim() }); $('save').disabled = !order.some(toSave); };"),
    ("const out = order.filter(x => marks[idOf(x)]).map(", "const out = order.filter(toSave).map("),
    ("const order = [...R.questions, ...R.decisions, ...R.variations, ...R.items, ...R.forms.flatMap(g => g.xs)],", "const every = [...R.questions, ...R.decisions, ...R.variations, ...R.items, ...R.forms.flatMap(g => g.xs)], order = [...every.filter(left), ...every.filter(x => !left(x))],"),
    # the link goes to the place itself, with the words to mark there
    ("href: `${reader}#${uid}`", "href: `${reader}#${p}/${encodeURIComponent(want.join('~'))}`"),
    ("note: m.note ?? '' }; });", "note: m.note ?? '', ...(m.all ? { together: true } : {}) }; });"),
    ("Each is listed once, however often it occurs.", "Each is listed once, however often it occurs: your mark is for the form, wherever we wrote it with this change, and the places shown may not be all of them.${YES.size ? ' Approved ones are out of the way, at the foot of the page.' : ''}")]


def main():
    out = {}
    out['pali-issues.html'] = change('pali_issues.html', site('pali_issues', 'pali-issues', 'Pali Issues'), [
        ('src="pali-issues.js"></script>', 'src="pali-issues.js"></script><script src="jump.js"></script>'),
        ('</main>', '<details id="approved" hidden></details>\n</main>')])
    out['pali-issues.js'] = change('pali_issues.js', (SRC / 'pali_issues.js').read_text(), GROUPS)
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
    for src, name in (('pali_issues', 'pali-issues'), ('progress', 'progress'), ('technical_details', 'technical')):
        out[f'{name}-data.js'] = (SRC / f'{src}_data.js').read_text().replace('Made by bin/', 'Made in the PaliTexts repository, by bin/', 1)
    for name, s in out.items():
        words = r'pvim|PaliPrint|PPP|~/|/home/'
        if name.startswith('pali-issues') and not name.endswith('.js') or name == 'pali-issues-data.js':  # nothing technical for the reviewer (user, 2026-12-26)
            words += r'|JSON|json|repositor|GitHub|github|[a-z]\.txt'
        if name.startswith('progress'):                  # only what the website has: nothing of how the work is run (user, 2026-12-29)
            words += r'|[Cc]laude|[Ss]ession|[Tt]oken|\$\d'
        left = re.findall(rf'.{{0,40}}(?:{words}).{{0,40}}', s.split('\n', 1)[1])
        if left:
            sys.exit(f'{name}: still there: {left[:3]}')
    # question U named places four lines too early (2026-12-29, reported in ISSUES.md, 17); does nothing once PaliTexts has the right ones
    out['pali-issues-data.js'] = out['pali-issues-data.js'].replace('["mn27/128","mn51/141","mn94/129","mn101/284","mn112/99"]', '["mn27/132","mn51/145","mn94/133","mn101/288","mn112/103"]')
    for name in ('pali-issues.js', 'progress.js', 'technical.js'):
        out[name] = style(name, out[name])
    for name, s in out.items():
        (ROOT / name).write_text(s)
    approvals.main()
    print(*out)


if __name__ == '__main__':
    main()
