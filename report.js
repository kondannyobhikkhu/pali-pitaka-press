// The page report.html (copied by bin/get_report.py): tabs, the growing sutta, the map, the review list. All figures and passages come from report-data.js.
// On a site with a Reader, <body data-reader="reader.html"> adds a link to the sutta beside each passage.
(() => {
const $ = id => document.getElementById(id), D = DATA, F = D.figures, G = D.grown, fmt = n => n.toLocaleString('en');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const svg = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
const colour = (e, c) => { e.style.setProperty('--c', `var(--${c})`); return e; };

// ---- tabs; #technical or #pali in the address opens one
const tabs = ['pali', 'technical'];
function tab(name, focus) {
  for (const t of tabs) { const on = t === name; $('p-' + t).hidden = !on; $('t-' + t).setAttribute('aria-selected', on); $('t-' + t).tabIndex = on ? 0 : -1; if (on && focus) $('t-' + t).focus(); }
}
for (const t of tabs) {
  $('t-' + t).onclick = () => { tab(t); history.replaceState(null, '', '#' + t); };
  $('t-' + t).onkeydown = e => { if (/^Arrow(Left|Right)$/.test(e.key)) { const n = tabs.find(x => x !== t); tab(n, true); history.replaceState(null, '', '#' + n); } };
}
const here = () => tab(tabs.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'pali');
addEventListener('hashchange', here); here();

// ---- text with ⟦supplied⟧ words, and words to mark
function rich(text, marks = [], all = false) {
  const out = [];
  text.split(/(⟦.*?⟧)/).filter(Boolean).forEach(part => {
    const sup = all || part[0] === '⟦', s = part.replace(/[⟦⟧]/g, ''), box = el('span', { className: sup ? 'sup' : '' });
    const re = marks.length && new RegExp(`(?<![\\p{L}\\p{M}])(${marks.map(m => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{M}])`, 'giu');
    let at = 0;
    if (re) for (const m of s.matchAll(re)) { box.append(s.slice(at, m.index), el('mark', { textContent: m[0] })); at = m.index + m[0].length; }
    box.append(s.slice(at)); out.push(box);
  });
  return out;
}

// ---- Technical: the growing sutta
const sum = i => G.lines.reduce((a, l) => a + l[i], 0), [printed, full] = G.words;
const BOOK = '“Puna [92] caparaṃ, bhikkhave, bhikkhu seyyathāpi passeyya sarīraṃ sivathikāya chaḍḍitaṃ aṭṭhikasaṅkhalikaṃ samaṃsalohitaṃ nhārusambandhaṃ…pe… aṭṭhikasaṅkhalikaṃ nimmaṃsalohitamakkhitaṃ nhārusambandhaṃ…pe… aṭṭhikasaṅkhalikaṃ apagatamaṃsalohitaṃ nhārusambandhaṃ…pe…';
const STEPS = [
  ['VRI’s paragraph', 'The book as it came: long paragraphs, page numbers and notes among the words, and no line numbers.'],
  ['Lines and numbers', 'The same words, broken into short lines. Each line has the number SuttaCentral uses for that place, so any translation can be matched to it.'],
  ['Peyyāla written out', 'The supplied words are kept in a file of their own and drawn into place. The printed lines and their numbers do not move, and it can be switched off again.'],
  ['English added', 'Your own translation, tied to the line numbers. A passage that returns is translated once and appears at every return.'],
  ['On the page', 'The Reader and the books put the same layers together. In print the supplied words look like the rest.'],
];
const no = t => el('span', { className: 'at', textContent: t });
function passage(n) {
  const box = $('pass'); box.replaceChildren(); box.scrollTop = 0;
  if (n === 0) return box.append(el('p', { textContent: BOOK }));
  if (n === 4) {
    const page = el('div', { className: 'page' });
    for (const t of G.text) t.r.forEach((r, i) => page.append(el('p', { textContent: r.replace(/[⟦⟧]/g, '') }), el('p', { className: 'e', textContent: t.er[i] })));
    return box.append(page);
  }
  for (const t of G.text) (n === 1 ? [t.p] : t.r).forEach((r, i) => box.append(el('div', { className: n === 3 ? 'ln' : 'ln one' }, no(i ? '' : t.no), el('span', {}, ...rich(r)), n === 3 ? el('span', { className: 'eng', textContent: t.er[i] }) : null)));
}
const W = 1130 / G.lines.length, top = Math.max(...G.lines.map(l => l[1] + l[2])), low = Math.max(...G.lines.map(l => l[3] + l[4])), k = 290 / (top + low), mid = 12 + top * k;
const cols = G.lines.map((l, i) => {
  const c = ['pali', 'sup', 'eng'].map(f => { const r = svg('rect', { x: i * W, width: W * .78, y: mid, height: 0, fill: `var(--${f})` }); $('sky').append(r); return r; });
  c[0].append(svg('title', {}, `${G.ref}:${l[0] ?? ''}`)); return c;
});
const flat = sum(1) / G.lines.length * k;
function skyline(n) {
  const set = (r, y, h, o = 1) => { r.setAttribute('y', y); r.setAttribute('height', Math.max(0, h)); r.setAttribute('opacity', o); };
  cols.forEach(([p, s, e], i) => {
    const l = G.lines[i], a = n ? l[1] * k : flat, b = n > 1 ? l[2] * k : 0, c = n > 2 ? (l[3] + l[4]) * k : 0;
    p.setAttribute('width', n ? W * .78 : W + .3); set(p, mid - 2 - a, a); set(s, mid - 2 - a - b, b); set(e, mid + 2, c);
  });
}
const counters = [['pali', 'words printed by VRI', [printed, printed, printed, printed, printed]], ['sup', 'words of peyyāla added', [0, 0, full - printed, full - printed, full - printed]], ['eng', 'words of English for the printed lines', [0, 0, 0, G.english, G.english]]].map(([c, t, v]) => {
  const b = el('b'), i = el('i'); $('count').append(colour(el('div', {}, b, el('span', { textContent: t }), i), c)); return n => { b.textContent = fmt(v[n]); i.style.width = v[n] / Math.max(printed, G.english) * 100 + '%'; };
});
const stepButtons = STEPS.map(([t], n) => { const b = el('button', { type: 'button', textContent: t, onclick: () => step(n) }); $('steps').append(b); return b; });
function step(n) { stepButtons.forEach((b, i) => i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); $('say').textContent = STEPS[n][1]; passage(n); skyline(n); counters.forEach(f => f(n)); }
let timer;
const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play'; }, play = el('button', { type: 'button', textContent: 'Play', id: 'play' });
play.onclick = () => { if (timer) return stop(); let n = 0; step(0); play.textContent = 'Stop'; timer = setInterval(() => { step(++n); if (n === STEPS.length - 1) stop(); }, 2600); };
$('steps').append(play); stepButtons.forEach((b, n) => b.onclick = () => { stop(); step(n); });
step(3);

// ---- the map
const N = { sc: [0, 10, 'SuttaCentral', 'line numbers only'], vri: [0, 115, 'VRI’s books', 'whole paragraphs'], bb: [0, 220, 'Bodhi, Walshe', 'private'], words: [0, 364, 'Word choices', 'how to translate each term'],
  pali: [300, 62, 'Pāli lines', 'one file a sutta'], pey: [300, 167, 'Peyyāla', 'the supplied words'], bbl: [300, 272, 'English lines', 'facing the Pāli'], new: [600, 364, 'New English', 'your translation'],
  json: [600, 247, 'JSON', 'everything in one form'], site: [900, 305, 'Website', 'Reader, Books, AI'] };
const E = ['sc-pali', 'vri-pali', 'sc-bbl', 'bb-bbl', 'pali-pey', 'pali-json', 'pey-json', 'bbl-json', 'json-new', 'words-new', 'json-site', 'new-site'];
const BW = 218, BH = 66, paths = {}, boxes = {};
for (const id of E) {
  const [a, b] = id.split('-').map(x => N[x]); let d;
  if (a[0] === b[0]) d = `M${a[0] + BW / 2} ${a[1] + BH}V${b[1]}`;
  else { const x = a[0] + BW, y = a[1] + BH / 2, y2 = b[1] + BH / 2, m = (b[0] - x) / 2; d = `M${x} ${y}C${x + m} ${y} ${b[0] - m} ${y2} ${b[0]} ${y2}`; }
  $('map').append(paths[id] = svg('path', { d }));
}
for (const id in N) { const [x, y, t, s] = N[id], g = svg('g', { class: 'n' }); g.append(svg('rect', { x, y, width: BW, height: BH, rx: 6 }), svg('text', { x: x + 14, y: y + 28, class: 't' }, t), svg('text', { x: x + 14, y: y + 50 }, s)); $('map').append(boxes[id] = g); }
const ACTS = [
  ['See everything', '', ['Sources stand at the left. What you read stands at the right.', 'The website works from the JSON, so it changes only when the JSON is made again and copied over.']],
  ['Move a line break', 'pali pey json site pali-pey pali-json json-site', ['It is moved in the text file. A check makes sure that no word changed.', 'The peyyāla stays in place, because it is counted in words and not in lines.', 'The website shows it after the next JSON.', 'If that sutta already has new English, the translation tool reports that the Pāli changed, and those lines are matched again.']],
  ['Correct a restoration', 'pey json site new pey-json json-site json-new new-site', ['One entry in the peyyāla file changes. If the passage returns, every return changes with it.', 'The website shows it after the next JSON.', 'If the sutta has new English, only the written-out lines need another look.']],
  ['Approve a sutta’s peyyāla', 'pey json site pey-json json-site', ['The peyyāla file records it.', `The website then stops calling it unapproved, after the next JSON. Approved so far: ${F.approved} of ${F.files}.`]],
  ['Translate a sutta', 'pali pey json new words site pali-json pey-json json-new words-new new-site', ['The translation starts from the Pāli in the JSON, with the peyyāla written out.', 'Your word choices decide how each term is translated.', 'The English is saved by line number. It goes to the website only when you approve it.']],
  ['Change a word choice', 'words new site words-new new-site', ['Only the lines with that Pāli word are translated again.', 'The Pāli and the peyyāla are not touched.']],
];
const actButtons = ACTS.map(([t], n) => { const b = el('button', { type: 'button', textContent: t, onclick: () => act(n) }); $('acts').append(b); return b; });
function act(n) {
  const on = new Set(ACTS[n][1].split(' ')); actButtons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  $('map').classList.toggle('pick', n > 0); for (const o of [paths, boxes]) for (const id in o) o[id].classList.toggle('on', on.has(id));
  $('what').replaceChildren(...ACTS[n][2].map(t => el('li', { textContent: t })));
}
act(0);

// ---- how far each layer reaches
const NIK = { DN: 'Dīgha', MN: 'Majjhima', SN: 'Saṁyutta', AN: 'Aṅguttara', KN: 'Khuddaka' }, tot = f => Object.values(F.nik).reduce((a, n) => a + n[f], 0);
$('far').textContent = `${fmt(tot('suttas'))} text files, ${fmt(tot('lines'))} lines of Pāli. Of the places VRI marks …pe…, ${fmt(tot('filled'))} of ${fmt(tot('gaps'))} lines are written out.`;
const LAYERS = [['Pāli in lines', 'suttas', 'suttas', 'pali', 'text files'], ['Peyyāla written out', 'filled', 'gaps', 'sup', 'lines with …pe…'], ['Aligned English, private', 'bodhi', 'suttas', 'pali', 'text files'], ['New English', 'new', 'suttas', 'eng', 'text files']];
$('fill').append(el('thead', {}, el('tr', {}, el('th'), ...Object.values(NIK).map(t => el('th', { textContent: t })))), el('tbody', {}, ...LAYERS.map(([t, a, b, c, u]) => el('tr', {}, el('th', {}, t, el('br'), el('small', { textContent: u })), ...Object.keys(NIK).map(n => {
  const v = F.nik[n][a], w = F.nik[n][b], bar = el('b'); bar.style.width = v / w * 100 + '%'; bar.style.setProperty('--m', v ? '3px' : '0');
  return colour(el('td', {}, el('i', {}, bar), a === b ? fmt(v) : `${fmt(v)} of ${fmt(w)}`), c);
})))));
for (const s of G.stored) $('once').append(el('div', { className: 'box' }, ...s.lines.map(t => el('div', { className: 'sup', textContent: t })), el('div', { className: 'uses' }, ...Array.from({ length: s.uses }, () => el('i'))), el('small', { textContent: `used in ${s.uses} places` })));
const st = tot('stored'), ad = tot('added');
$('saved').append(...[[st, `${fmt(st)} lines are stored in passages`], [ad, `${fmt(ad)} lines are added when everything is shown`]].map(([v, t]) => { const i = colour(el('i'), 'sup'); i.style.width = v / ad * 100 + '%'; return el('div', {}, el('div', { className: 'bar' }, i), el('span', { textContent: t })); }));
$('made').textContent = `Figures of ${D.made}. bin/data_report.py makes them again from the files.`;

// ---- Pāli: the review
const R = D.review, KEY = 'report-review';
let marks = {}, now = null, filter = 'all';
try { marks = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private window */ }
const idOf = x => String(x.id ?? x.n), word = x => x.new.join(''), state = x => { const m = marks[idOf(x)]; return !m ? '' : m.ok === true ? 'ok' : m.ok === false ? 'no' : 'said'; };
const form = x => [x.new[0], x.new[1] ? el('mark', { textContent: x.new[1] }) : '', x.new[2]];
const oldOf = x => x.old ?? R.groups[x.g].heads[x.col][0], changeOf = x => x.ch ?? R.groups[x.g].heads[x.col][1];
const button = x => el('button', { type: 'button', className: `f ${state(x)}`, ariaPressed: String(now === x), onclick: () => open(x) }, ...form(x));
const verbs = R.groups.length - 1, nouns = R.items.filter(x => x.g !== verbs).length;
$('changes-say').textContent = `${nouns} changes of declension and ${R.items.length - nouns} of the verb. Each is listed once, however often it occurs. “Not in VRI” means that VRI prints the form nowhere, so only grammar supports it.`;
const table = xs => el('table', { className: 'ls' }, el('thead', {}, el('tr', {}, ...['No.', 'Copied from', 'Written here', 'Change'].map((t, i) => el('th', { textContent: t, className: i === 3 ? 'ch' : '' })))), el('tbody', {}, ...xs.map(x =>
  el('tr', {}, el('td', { className: 'num', textContent: x.n }), el('td', { textContent: oldOf(x) }), el('td', {}, button(x), x.nw ? el('span', { className: 'nw', textContent: ' not in VRI' }) : null), el('td', { className: 'ch', textContent: changeOf(x) })))));
function matrix(g, xs) {
  const names = [...new Set(xs.map(x => x.row))];
  return el('div', { className: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: 'for' }), ...g.heads.map(([w, c]) => el('th', {}, w, el('br'), el('small', { textContent: c }))))), el('tbody', {}, ...names.map(r =>
    el('tr', {}, el('th', { textContent: r }), ...g.heads.map((_, c) => el('td', {}, ...xs.filter(x => x.row === r && x.col === c).map(x => el('div', {}, button(x), el('span', { className: 'num', textContent: ` ${x.n}` }), x.nw ? el('span', { className: 'nw', textContent: ' not in VRI' }) : null)))))))));
}
const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function draw() {
  $('qs').replaceChildren(...R.questions.map(q => el('li', {}, el('button', { type: 'button', className: state(q), onclick: () => open(q) }, el('span', { className: 'num', textContent: q.id }), el('b', { textContent: q.t })))));
  const f = plain($('find').value.trim()), pass = { all: () => true, nw: x => x.nw, open: x => !state(x), no: x => state(x) === 'no' }[filter];
  const xs = R.items.filter(x => pass(x) && (!f || (/^\d+$/.test(f) ? String(x.n) === f : plain(word(x)).includes(f) || plain(oldOf(x)).includes(f))));
  $('list').replaceChildren(...(f || filter !== 'all' ? [el('p', { className: 'soft', textContent: xs.length === 1 ? '1 change' : `${xs.length} changes`, style: 'margin-top:14px' }), xs.length ? table(xs) : ''] :
    R.groups.flatMap((g, i) => { const mine = xs.filter(x => x.g === i); return [el('h3', { textContent: g.t }), g.intro ? el('p', { textContent: g.intro }) : '', g.heads ? matrix(g, mine) : table(mine)]; })));
  $('save').disabled = !Object.keys(marks).length;
}
const order = [...R.questions, ...R.items];
function open(x) {
  const y = scrollY; now = x; draw(); scrollTo(0, y);
  const q = !!x.id, want = q ? x.w : [word(x)], mine = marks[idOf(x)] ?? {}, at = order.indexOf(x), reader = document.body.dataset.reader;
  const set = c => { const m = { ...marks[idOf(x)], ...c }; if (m.ok == null && !m.note) delete marks[idOf(x)]; else marks[idOf(x)] = m; try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* private window */ } };
  const yes = el('button', { type: 'button', textContent: q ? 'Leave it' : 'Right' }), nay = el('button', { type: 'button', textContent: q ? 'Change it' : 'Wrong' });
  const paint = () => { const ok = marks[idOf(x)]?.ok; yes.ariaPressed = String(ok === true); nay.ariaPressed = String(ok === false); };
  const press = v => () => { set({ ok: marks[idOf(x)]?.ok === v ? null : v }); paint(); const s = scrollY; draw(); scrollTo(0, s); };
  yes.onclick = press(true); nay.onclick = press(false); paint();
  const note = el('textarea', { value: mine.note ?? '', placeholder: q ? 'Your answer' : 'A note, or the right form', ariaLabel: 'Note' });
  note.oninput = () => { set({ note: note.value.trim() }); $('save').disabled = !Object.keys(marks).length; }; note.onchange = () => draw();
  const go = d => el('button', { type: 'button', textContent: d < 0 ? 'Previous' : 'Next', disabled: !order[at + d], onclick: () => open(order[at + d]) });
  const seen = new Set(), show = x.at.map(p => {
    const t = D.passages[p], hit = t.r.findIndex(r => rich(r, want).some(e => e.querySelector('mark'))), c = Math.max(0, hit), a = Math.max(0, c - 1), b = Math.min(t.r.length, c + (q ? 5 : 2)), uid = p.split('/')[0];
    if (seen.has(p)) return null; seen.add(p);
    const same = t.r.length === 1 && !t.r[0].includes('⟦');
    return el('div', { className: 'ps' }, el('p', {}, el('b', { textContent: `${t.ref}:${t.no}` }), el('small', { textContent: `  line ${t.line} of the file` }), reader ? ' ' : null, reader ? el('a', { href: `${reader}#${uid}`, textContent: 'Open in the Reader' }) : null),
      same ? el('p', {}, el('span', { className: 'lab', textContent: 'As VRI prints it' }), ...rich(t.p, want)) : null,
      same ? null : el('p', {}, el('span', { className: 'lab', textContent: 'VRI prints' }), t.p || '(nothing here)'),
      same ? null : el('div', {}, el('span', { className: 'lab', textContent: 'Written out' }), a ? el('p', { textContent: '…' }) : null, ...t.r.slice(a, b).map(r => el('p', {}, ...rich(r, want))), b < t.r.length ? el('p', { className: 'soft', textContent: `… and ${t.r.length - b} more lines` }) : null),
      t.before.length ? el('details', {}, el('summary', { textContent: 'Lines before', style: 'font-size:16px;padding:4px 0' }), ...t.before.map(r => el('p', { textContent: r }))) : null);
  }).filter(Boolean), few = show.slice(0, 3), rest = show.slice(3);
  const more = rest.length ? el('button', { type: 'button', textContent: `Show ${rest.length} more places` }) : null;
  if (more) more.onclick = () => more.replaceWith(...rest);
  $('card').className = 'box';
  $('card').replaceChildren(el('div', { className: 'row', style: 'margin:0 0 10px' }, go(-1), go(1), el('button', { type: 'button', id: 'close', textContent: 'Close', onclick: () => { $('card').className = 'box idle'; } })),
    q ? el('h3', { textContent: x.t }) : el('h3', {}, el('span', { className: 'num', textContent: `${x.n}  ` }), ...form(x)), el('p', { textContent: q ? x.x : `Copied from ${oldOf(x)}. ${changeOf(x)}.${x.nw ? ' VRI prints this form nowhere.' : ''}` }),
    el('div', { className: 'row', style: 'margin:0' }, yes, nay), note, ...few, more ?? '');
  $('card').scrollTop = 0;
}
$('find').oninput = draw;
for (const b of document.querySelectorAll('[data-f]')) b.onclick = () => { filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); };
$('save').onclick = () => {
  const out = order.filter(x => marks[idOf(x)]).map(x => { const m = marks[idOf(x)]; return { no: x.id ?? x.n, what: x.t ?? `${oldOf(x)} → ${word(x)}`, places: x.at.map(p => `${D.passages[p].ref}:${D.passages[p].no}`), mark: m.ok === true ? (x.id ? 'leave' : 'right') : m.ok === false ? (x.id ? 'change' : 'wrong') : 'note only', note: m.note ?? '' }; });
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ report: 'pali-review', date: new Date().toLocaleDateString('sv'), list: D.made, answers: out }, null, 1) + '\n'], { type: 'application/json' })), download: 'my-pali-review.json' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('same-say').textContent = `Words replaced without a new ending (${R.same.reduce((a, s) => a + s[1].length, 0)})`;
$('same').append(...R.same.map(([a, b]) => el('li', { textContent: `${a} → ${b.join(', ')}` })));
draw();
})();
