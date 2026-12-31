import { impose } from './impose.js';
import { open, pageNow } from './viewer.js';
import { $, FIELDS, FROM, NOTHING, S, add, build, changed, db, el, fold, hasEnglish, inPart, isOn, isSet, keep, load, loadChosen, loadEnglish, missing, nameOf, outdated, pali, put, recall, save,
  shape, shortId, span, takeIn, tally, units, usable } from './texts.js';
import { pairs, tex } from './tex.js';
import { cover, coverName, drawCover } from './cover.js';

const form = $('form'), F = form.elements;
let engine, waiting, urls = [];
const from = (s, i) => i.includes(':R') ? '' : `, from ${shortId(s, i).replace(/F\d+$/, '')} on`;      // the names of restored passages mean nothing to a reader

// ---- which English each sutta is printed with: as chosen in the list (loading a translation here chooses it), else as in the Reader; one that no longer fits the Pāli gives way to the site's (texts.js)
let picked = recall('english-of', {});            // {uid: own | site | full | no}
const has = (s, k) => k === 'no' || usable(s, k);
S.want = s => F.eng.value === 'no' ? 'no' : picked[s.id] && (picked[s.id] === 'no' || FROM[picked[s.id]]?.(s)) ? picked[s.id] : S.source === 'full' && S.full?.suttas[s.id] ? 'full' : 'site';
function chooser(u) {                             // for a sutta, or a whole group in one
  const kinds = ['site', 'full', 'own'].filter(k => u.all.some(s => has(s, k))), now = new Set(u.all.map(S.of));
  if (!kinds.length || F.eng.value === 'no') return [];
  const c = el('select', { ariaLabel: `English of ${u.ref ?? u.name}`, title: 'Which English' }, ...(now.size > 1 ? [el('option', { value: '', textContent: 'different ones', selected: true })] : []),
    ...[...kinds, 'no'].map(k => el('option', { value: k, textContent: k === 'no' ? 'Pāli only' : k === 'own' ? nameOf.own(u.all.find(s => has(s, k))) : nameOf[k](), selected: now.size === 1 && now.has(k) })));
  c.onchange = () => { for (const s of u.all) if (c.value && has(s, c.value)) picked[s.id] = c.value; put('english-of', picked); drawOrder(); };
  return [c];
}

$('mine-off').onclick = () => {                   // the site's English again, for the whole book; the person's files stay
  for (const s of S.chosen) if (['full', 'own'].includes(picked[s.id])) delete picked[s.id];
  S.source = 'site'; put('english-choice', 'site'); put('english-of', picked); drawOrder();
};

// ---- what is in the book: chosen in the Reader, put in order here
function drawOrder() {
  const us = units();
  $('count').textContent = S.chosen.length ? `In the book: ${tally('chosen')}` : 'In the book';
  $('empty').hidden = !!S.chosen.length; $('clear').hidden = !S.chosen.length;
  $('order').replaceChildren(...us.map((u, i) => {
    const text = u.c ? `${u.name}, ${span(u.all)}` : `${u.ref}  ${u.title}`;
    const button = (sign, label, off, fn) => el('button', { type: 'button', textContent: sign, ariaLabel: `${label}: ${text}`, title: label, disabled: off, onclick: fn });
    const move = d => () => { [us[i], us[i + d]] = [us[i + d], us[i]]; S.chosen = us.flatMap(x => x.all); drawOrder(); };
    return el('li', {}, u.c ? el('span', { textContent: text }) : el('a', { href: `reader.html#${u.id}`, textContent: text, title: 'Read it' }), button('↑', 'Earlier', !i, move(-1)),
      button('↓', 'Later', i === us.length - 1, move(1)), button('×', 'Take out', false, () => { S.chosen = us.toSpliced(i, 1).flatMap(x => x.all); drawOrder(); }), ...chooser(u));
  }));
  keep('chosen');
  options();
}
const before = (a, b) => a.n - b.n || (a.a ?? 0) - (b.a ?? 0);
$('sort').onclick = () => { S.chosen.sort(before); drawOrder(); };
$('clear').onclick = () => { S.chosen = []; drawOrder(); };

// Which lines have English is known once they are here: fetched together, each sutta once, and the page drawn again once when all have come
const asked = new WeakSet();                     // the entries of S.site: new ones after the English is loaded again
function fetchLines(list) {
  const need = list.filter(s => inPart(s) && !S.site.suttas[s.id].lines && !asked.has(S.site.suttas[s.id]));
  if (!need.length) return;
  need.forEach(s => asked.add(S.site.suttas[s.id]));
  Promise.allSettled(need.map(pali)).then(options);
}

function options() {
  const chosen = S.chosen, both = F.eng.value !== 'no', say = [];
  $('eng-size').hidden = $('pe-eng').hidden = !both;
  $('sig').hidden = F.fold.value === 'no';
  $('sort').hidden = chosen.every((s, i) => !i || before(chosen[i - 1], s) < 0);
  drawCover(both);
  const mine = both ? chosen.filter(s => ['full', 'own'].includes(S.want(s))) : [], called = l => [...new Set(l.map(s => `“${nameOf[S.want(s)](s)}”`))].join(', ');
  $('mine').hidden = !mine.length;
  if (mine.length) $('mine-say').textContent = `Your own English is chosen for ${mine.length} of ${chosen.length}: ${called(mine)}`;
  const n = k => k === chosen.length ? (k === 1 ? `This ${chosen[0].a === undefined ? 'sutta' : 'section'}` : `All ${k}`) : `${k} of ${chosen.length}`;
  if (both && chosen.length) {
    const old = chosen.filter(outdated), none = chosen.filter(s => !hasEnglish(s) && picked[s.id] !== 'no').length, draft = chosen.filter(s => S.of(s) === 'full' && missing(s) === null && !s.ok).length;
    if (old.length) say.push(`${called(old)} no longer fits the Pāli of ${old.slice(0, 8).map(s => s.ref).join(', ')}${old.length > 8 ? ` and ${old.length - 8} more` : ''}. The site’s own English is used there, or Pāli only where it has none.`);
    if (none) say.push(`${n(none)}: no English, so printed in Pāli only.`);
    fetchLines(chosen);
    const part = [], wanting = [], moved = [], named = l => l.length < 4 ? l.map(s => s.ref).join(', ') : n(l.length);
    for (const s of chosen) {
      if (inPart(s) && !S.site.suttas[s.id].lines) continue;
      const gone = missing(s);
      if (gone?.length) (inPart(s) ? part : wanting).push(inPart(s) ? s : [s, gone]);
      else if (changed(s)) moved.push(s);
    }
    if (part.length) say.push(`${named(part)}: only the passages written out for …pe… are in English so far, so ${part.length === 1 ? 'it is' : 'they are'} printed in Pāli only. Lines that all have English can be added as a section in the Reader.`);
    for (const [s, gone] of wanting.slice(0, 8)) say.push(`${s.ref}: ${gone.length} ${gone.length === 1 ? 'line has' : 'lines have'} no English yet${from(s, gone[0])}, so printed in Pāli only.`);
    if (wanting.length > 8) say.push(`And ${wanting.length - 8} more: lines have no English yet, so printed in Pāli only.`);
    if (wanting.length) say.push('Ask your AI for them, then load its file again.');
    if (moved.length) say.push(`${named(moved)}: the Pāli has changed since this English was made. Look it over.`);
    if (draft) say.push(`${n(draft)}: the Pāli and English lines were matched by computer and not yet checked by hand.`);
  }
  const unread = chosen.filter(s => s.open && Object.keys(shape(s) ?? {}).some(i => (s.a === undefined || (+i >= s.a && +i <= s.b)) && (isOn(s, +i, 'p') || (both && isOn(s, +i, 'e'))))).length;
  if (unread) say.push(`${n(unread)}: the passages written out where the Pāli abbreviates (…pe…) are not yet checked by hand.`);
  const places = chosen.reduce((k, s) => k + isSet(s), 0);
  if (places) say.push(`Peyyāla: ${places} ${places === 1 ? 'place is' : 'places are'} printed as you set ${places === 1 ? 'it' : 'them'} in the Reader, whatever is chosen below.`);
  $('notes').textContent = say.join(' ');
  $('make').disabled = !chosen.length || !!waiting;
  $('own-remove').hidden = !Object.keys(S.own).length;
  $('tex').disabled = !chosen.length;
}

const KEEP = ['eng', 'fold', 'paper', 'font', 'pali', 'english', 'spacing', 'start', 'contents', 'sheets', 'texkind'];
form.addEventListener('change', e => {
  if (e.target === F.pep || e.target === F.pee) { S.pe = { p: F.pep.value === 'yes', e: F.pee.value === 'yes' }; put('peyyala', S.pe); }      // the same switches as in the Reader
  if (e.target === F.eng) drawOrder();
  if (![...KEEP, 'pep', 'pee'].includes(e.target.name)) return;
  if (e.target.name === 'pali') F.english.value = Math.min(12, Math.round(F.pali.value * 0.8));   // 10/8, 11/9, 12/10
  options();
  keepBook();
});
const keepBook = () => put('book', Object.fromEntries(KEEP.map(k => [k, F[k].value])));

// ---- making
function say(text, bad) { $('status').textContent = text; $('status').classList.toggle('bad', !!bad); }

function typeset(files, inputs) {
  return new Promise((ok, no) => {
    waiting = { ok, no };
    engine.postMessage({ files, inputs });
  });
}

/** The book as data and choices, for the typesetter and for LaTeX. */
async function gather() {
  const both = F.eng.value !== 'no', books = [...S.chosen], o = Object.fromEntries(new FormData(form));
  const data = await Promise.all(books.map(async s => {
    const b = build(s, await pali(s)), rows = both && b.eng ? b.rows : b.rows.filter(r => r.p);
    return { p: { ref: s.ref, title: s.title, lines: rows.map(r => r.p) }, e: both && b.eng ? { title: b.title, source: b.source, lines: rows.map(r => r.e) } : null };
  }));
  return { data, books, o: { ...o, eng: both ? 'yes' : 'no', own: books.some(s => S.of(s) === 'full') ? 'no' : 'yes', cover: cover() } };
}
const fileName = title => fold(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || units().map(u => span(u.all).replace(/\s/g, '')).join('-').replace(/:/g, '.').slice(0, 60);

form.onsubmit = async e => {
  e.preventDefault();
  if (!S.chosen.length || waiting) return;
  say(S.chosen.length > 100 ? 'Making the book. A large one can take a minute…' : 'Making the book…');
  try {
    const { data, books, o } = await gather(), { eng, own, paper, fold, font, pali, english, spacing, start, contents, cover } = o;
    if (waiting) return;
    const job = typeset({ '/data/book.json': JSON.stringify(data), '/data/cover.json': JSON.stringify(cover) }, { eng, own, paper, fold, font, pali, english, spacing, start, contents });
    options();
    const pdf = await job;
    const booklet = fold === 'yes', print = booklet ? await impose(pdf, +o.sheets) : { bytes: pdf };
    show(pdf, print, booklet, books, o);
  } catch (err) {
    say(/call stack/.test(err.message) ? 'This book is too long to make in one piece. Make it as two or more volumes, with fewer suttas in each.'
      : 'It did not work: ' + (err.message || err), true);
  } finally {
    options();
  }
};
$('tex').onclick = async () => {
  try {
    const { data, o } = await gather();
    const only = o.texkind === 'text';
    save(only ? pairs(data) : tex(data, o), `${fileName(coverName())}${only ? '-text' : ''}.tex`, 'text/x-tex');
    say(only ? 'Saved: the text only. Put it in your own document with \\input or \\include; the top of the file says how to set its look.' : 'Saved as a LaTeX file. Build it with: latexmk -lualatex');
  } catch (err) { say('It did not work: ' + (err.message || err), true); }
};

function show(pdf, print, booklet, books, o) {
  urls.forEach(URL.revokeObjectURL);
  const url = b => { const u = URL.createObjectURL(new Blob([b], { type: 'application/pdf' })); urls.push(u); return u; };
  urls = [];
  const name = fileName(coverName());
  const read = url(pdf), sheets = booklet ? url(print.bytes) : read;
  $('print').href = sheets;
  $('save-print').href = sheets; $('save-print').download = `${name}-print.pdf`; $('save-print').hidden = !booklet;
  $('save-read').href = read; $('save-read').download = `${name}.pdf`; $('save-read').textContent = booklet ? 'Save reading copy' : 'Save';
  const size = o.paper === 'a4' ? 'A4' : 'US Letter';
  $('how').textContent = booklet
    ? `${print.sheets} sheets of ${size}. Print on both sides, flip on the long edge, at actual size (100%). ` +
      (+o.sheets && print.sheets > +o.sheets ? `Fold every ${o.sheets} sheets together, then stack the signatures in order.` : 'Fold all the sheets together.')
    : `${size} pages. Print at actual size (100%).`;
  const at = { true: 1, false: 1 };                // the page last seen in each
  let now = null;
  const see = printing => {
    if (now === printing) return;
    if (now !== null) at[now] = pageNow();
    now = printing;
    open(printing ? print.bytes : pdf, at[printing], printing && booklet).catch(e => say('The preview could not be shown: ' + e.message, true));
    $('see-print').ariaPressed = String(printing); $('see-read').ariaPressed = String(!printing);
  };
  $('see-print').onclick = () => see(true);
  $('see-read').onclick = () => see(false);
  $('which').hidden = !booklet;
  $('result').hidden = false;                      // before see: the viewer measures its own size
  see(true);
  say('');
}

// ---- a translation made by an AI from the AI page's file: loaded here, used only here
function tell(text, bad) { $('own-state').textContent = text; $('own-state').classList.toggle('bad', !!bad); }
$('own-add').onclick = () => $('own-file').click();
$('own-file').onchange = async () => {
  const f = [...$('own-file').files], said = [];
  $('own-file').value = '';
  if (!f.length) return;
  const { got, source, strange } = takeIn(await Promise.all(f.map(x => x.text()))), name = f[0].name.replace(/( ?\(\d+\))?\.[^.]*$/, '');
  if (!got.size) return tell(NOTHING, true);
  for (const [s, lines] of got) {
    const was = S.own[s.id], more = was && (was.source || was.name) === (source || name) && was.key === s.key;      // the same translation again: what is new is put to what is there
    S.own[s.id] = { name, source, ...FIELDS(s), lines: more ? { ...was.lines, ...lines } : lines };
    picked[s.id] = 'own';
    if (!S.chosen.some(x => x.id === s.id)) add('chosen', s);
  }
  put('english-of', picked);
  if (F.eng.value === 'no') { F.eng.value = 'yes'; keepBook(); }
  drawOrder();
  const here = [...got.keys()].flatMap(s => S.chosen.filter(x => x.id === s.id));      // a section counts for itself
  for (const s of here.slice(0, 12)) { const m = missing(s); said.push(`${s.ref}: ` + (m.length ? `${m.length} ${m.length === 1 ? 'line' : 'lines'} missing${from(s, m[0])}` : 'complete')); }
  if (here.length > 12) said.push(`and ${here.length - 12} more`);
  if (strange) said.push(`${strange} ${strange === 1 ? 'line has a number' : 'lines have numbers'} that no sutta here has: left out.`);
  try { await db(s => s.put(S.own, 'own')); } catch { said.push('This browser cannot remember it for next time.'); }
  tell(`Loaded “${source || name}”.\n` + said.join('\n'));
};
$('own-remove').onclick = async () => {
  const n = Object.keys(S.own).length;
  if (!confirm(globalThis.T(`Remove the loaded English of ${n} ${n === 1 ? 'sutta' : 'suttas'} from this browser? The files on your computer stay.`))) return;
  S.own = {}; drawOrder(); tell('Removed.');
  try { await db(s => s.delete('own')); } catch { /* private window: nothing was kept */ }
};

// ---- start
try {
  for (const [k, v] of Object.entries(recall('book', { pali: 11, english: 9 }))) if (F[k]) F[k].value = v;
} catch { F.pali.value = 11; F.english.value = 9; }
say('Loading. The first visit takes longest.');
engine = new Worker('worker.js', { type: 'module' });
engine.onerror = e => { waiting?.no(new Error(e.message || 'the typesetter stopped')); waiting = null; say('The typesetter could not start. Try an up-to-date browser.', true); };
engine.onmessage = ({ data }) => {
  if (data.ready) { if (!waiting) say(''); return; }
  const w = waiting;
  waiting = null;
  if (!w) return say('The typesetter could not start: ' + data.error, true);
  if (data.pdf) w.ok(data.pdf); else w.no(new Error(data.error));
};
try {
  await load();
  F.pep.value = S.pe.p ? 'yes' : 'no'; F.pee.value = S.pe.e ? 'yes' : 'no';
  drawOrder();
} catch (e) { say('The suttas could not be loaded: ' + e.message, true); }
addEventListener('pageshow', async e => { if (e.persisted) { loadChosen(); await loadEnglish(); picked = recall('english-of', {}); drawOrder(); } });
addEventListener('storage', async e => { if (e.key === 'chosen') { loadChosen(); drawOrder(); } else if (e.key === 'english-choice') { await loadEnglish(); drawOrder(); } });
