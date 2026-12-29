// The page technical.html: the growing sutta, the map, the figures. Data: technical_details_data.js (bin/data_report.py).
(() => {
const $ = id => document.getElementById(id), D = DATA, F = D.figures, G = D.grown, fmt = n => n.toLocaleString('en');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const svg = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
const colour = (e, c) => { e.style.setProperty('--c', `var(--${c})`); return e; };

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
  ['Translate a sutta', 'pali pey json new words site pali-json pey-json json-new words-new new-site', ['The translation starts from the Pāli in the JSON, with the peyyāla written out.', 'Your word choices decide how each term is translated.', 'The English is saved by line number. A whole sutta goes to the website only when you approve it; the written-out passages go there batch by batch.']],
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
const LAYERS = [['Pāli in lines', 'suttas', 'suttas', 'pali', 'text files'], ['Peyyāla written out', 'filled', 'gaps', 'sup', 'lines with …pe…'], ['Aligned English, private', 'bodhi', 'suttas', 'pali', 'text files'], ['English of the written-out passages', 'said', 'full', 'eng', 'text files with peyyāla'], ['Whole suttas in new English', 'new', 'suttas', 'eng', 'text files']];
$('fill').append(el('thead', {}, el('tr', {}, el('th'), ...Object.values(NIK).map(t => el('th', { textContent: t })))), el('tbody', {}, ...LAYERS.map(([t, a, b, c, u]) => el('tr', {}, el('th', {}, t, el('br'), el('small', { textContent: u })), ...Object.keys(NIK).map(n => {
  const v = F.nik[n][a], w = F.nik[n][b], bar = el('b'); bar.style.width = v / w * 100 + '%'; bar.style.setProperty('--m', v ? '3px' : '0');
  return colour(el('td', {}, el('i', {}, bar), a === b ? fmt(v) : `${fmt(v)} of ${fmt(w)}`), c);
})))));
for (const s of G.stored) $('once').append(el('div', { className: 'box' }, ...s.lines.map(t => el('div', { className: 'sup', textContent: t })), el('div', { className: 'uses' }, ...Array.from({ length: s.uses }, () => el('i'))), el('small', { textContent: `used in ${s.uses} places` })));
const st = tot('stored'), ad = tot('added');
$('saved').append(...[[st, `${fmt(st)} lines are stored in passages`], [ad, `${fmt(ad)} lines are added when everything is shown`]].map(([v, t]) => { const i = colour(el('i'), 'sup'); i.style.width = v / ad * 100 + '%'; return el('div', {}, el('div', { className: 'bar' }, i), el('span', { textContent: t })); }));
// ---- one line through every file
const T = D.trace, ABOUT = {
  text: ['The text file', 'Our Pāli. One line of the file is one line of the sutta. The mark {pe} stands where VRI prints …pe…. No supplied word is ever written here.'],
  number: ['The number', 'SuttaCentral’s file has the same line at the same place. Only its number is used.'],
  data: ['The peyyāla file', 'Two entries belong to this line: words put in front of it, and words put at the gap. The lines that follow are in block R3, which several places use.'],
  json: ['The JSON', `Everything worked out, ready to show. The line is now number ${T.k}, counted from 0, because headings and brackets are left out. “lines” is the printed line, “put” is what replaces it.`],
  thai: ['In Thai letters', 'Made from the JSON by rule. The same places and the same block names; only the letters differ.'],
  english: ['The English', 'By number. No ending = the printed line; F1 = the same line written out; R3.1 = the first line of block R3, translated once for all its places.'] };
$('traced').textContent = `This is ${T.ref}: “saññā …pe…”, perception, the third of the five aggregates. The words below are read from the files themselves.`;
$('trace').append(...T.at.map(([k, path, text]) => el('div', { className: 'tr' }, el('div', {}, el('h3', { textContent: ABOUT[k][0] }), el('p', { textContent: ABOUT[k][1] })), el('div', {}, el('code', { textContent: path }), el('pre', { textContent: text })))));

// ---- every book
const BK = F.books, all = i => BK.reduce((a, b) => a + b[i], 0), pct = (a, b) => `${(100 * a / b).toFixed(1)}%`;
$('booksay').textContent = `${fmt(all(2))} text files with ${fmt(all(3))} words of Pāli. ${fmt(all(4))} words, ${pct(all(4), all(3))}, stand in a line whose exact Pāli already has English of ours somewhere.`;
$('books').append(el('thead', {}, el('tr', {}, ...['Book', 'Text files', 'Words', 'With English', 'Peyyāla', 'On the website'].map(t => el('th', { textContent: t })))), el('tbody', {}, ...BK.flatMap(([h, name, n, w, d, on]) => [
  h ? el('tr', {}, el('th', { colSpan: 6, className: 'soft', textContent: h })) : null,
  el('tr', {}, el('td', { textContent: name }), el('td', { textContent: fmt(n) }), el('td', { textContent: fmt(w) }), el('td', { textContent: pct(d, w) }), el('td', { textContent: on ? 'written out' : 'as printed' }), el('td', { textContent: on ? 'yes' : 'not yet' }))].filter(Boolean))));
const lines = F.batches.reduce((a, b) => a + b[1], 0), wds = F.batches.reduce((a, b) => a + b[2], 0);
$('batched').textContent = `${F.batches.length} batches are finished: ${fmt(lines)} different lines, ${fmt(wds)} words of Pāli.`;
$('entries').textContent = fmt(F.entries);
$('made').textContent = `Figures of ${D.made}. bin/data_report.py makes them again from the files.`;
})();
