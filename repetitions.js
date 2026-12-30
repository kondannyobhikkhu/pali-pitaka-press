// The page Repetitions: the most frequent phrases with their English, to be approved. The list: repetitions_data.js, made by bin/phrases.py
{
const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k.filter(x => x != null)); return e; };
const flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let L = [], R = {}, filter = 'all', timer;
const rows = new Map(), say = (t, undo, bad) => { clearTimeout(timer); $('say').className = bad ? 'bad' : ''; $('say').replaceChildren(t, ...(undo ? [el('button', { textContent: 'Undo', onclick: () => { $('say').hidden = true; undo(); } })] : [])); $('say').hidden = false; if (!bad) timer = setTimeout(() => $('say').hidden = true, undo ? 15000 : 3000); };
const KEY = 'repetitions-review';
// every click is kept in this browser at once; two open pages do not undo each other
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const save = c => {
  const date = new Date().toISOString();
  for (const k in c) R[k] = c[k] = { ...c[k], date };
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...c })); if ($('say').className) $('say').hidden = true; }
  catch { say('This browser does not keep your ticks (a private window?). Press “Save the review” before you close the page.', null, true); }
};
const set = (x, c) => { const m = { ok: false, en: '', note: '', ...R[x.id], ...c }; R[x.id] = m; paint(x); count(); save({ [x.id]: m }); };
const english = x => R[x.id]?.en || x.e || '', grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
function paint(x) {
  const r = rows.get(x.id), m = R[x.id] ?? {};
  r.root.className = 'r' + (m.ok ? ' ok' : ''); r.box.checked = !!m.ok; r.word.textContent = m.ok ? 'Approved' : 'Approve';
  if (document.activeElement !== r.en) { r.en.value = english(x); grow(r.en); }
  r.own.hidden = !m.en; r.was.textContent = x.e;
}
function row(x) {
  const r = {}; rows.set(x.id, r);
  r.en = el('textarea', { rows: 1, value: english(x), id: 'en-' + x.id, ariaLabel: 'English of phrase ' + x.id.slice(1), placeholder: 'not translated yet', oninput: () => grow(r.en) });
  r.en.onchange = () => { const v = r.en.value.trim(), en = v === x.e ? '' : v; if (en === (R[x.id]?.en ?? '')) return; set(x, { en, ok: en ? true : !!R[x.id]?.ok }); };
  r.box = el('input', { type: 'checkbox', id: 'ok-' + x.id, disabled: !x.e, onchange: () => set(x, { ok: r.box.checked }) }); r.word = el('span');
  r.was = el('span'); r.own = el('div', { className: 'own', hidden: true }, el('small', {}, 'Your wording. Before: ', r.was, ' '), el('button', { textContent: 'Put it back', style: 'min-height:32px;padding:0 10px;font-size:var(--small)', onclick: () => { r.en.value = x.e; set(x, { en: '', ok: false }); r.en.value = x.e; grow(r.en); } }));
  const alt = (x.alt ?? []).map(([e, why]) => el('div', { className: 'alt' }, el('button', { textContent: 'Use this', onclick: () => { set(x, { en: e, ok: true }); r.en.value = e; grow(r.en); } }), 'or: ', e, why ? el('span', { className: 'soft', textContent: ' (' + why + ')' }) : null));
  const note = el('input', { className: 'note', id: 'note-' + x.id, value: R[x.id]?.note ?? '', placeholder: 'A note', ariaLabel: 'Note on phrase ' + x.id.slice(1) }); note.onchange = () => set(x, { note: note.value.trim() });
  const more = el('details', {}, el('summary', { textContent: `In ${x.n} suttas` + (x.v.length ? `, with ${x.v.length + x.more} variation${x.v.length + x.more > 1 ? 's' : ''}` : '') }),
    ...x.ex.map(q => el('p', {}, el('b', { textContent: q.ref + '  ' }), q.p, q.e ? el('br') : null, q.e ? el('span', { className: 'e', textContent: q.e }) : null)),
    x.v.length ? el('p', {}, el('b', { textContent: 'Variations, to be translated later' }), ...x.v.flatMap(v => [el('br'), v]), x.more ? el('br') : null, x.more ? `and ${x.more} more` : null) : null, note);
  r.root = el('div', { className: 'r' }, el('div', { className: 'n', textContent: x.id.slice(1) }), el('div', { className: 'pa', lang: 'pi', textContent: x.p }), el('div', {}, r.en, r.own, ...alt), el('label', { htmlFor: 'ok-' + x.id }, r.box, r.word), more);
  return r.root;
}
const pass = x => { const m = R[x.id] ?? {}, f = flat($('find').value.trim()); return ({ all: true, open: !m.ok, own: !!m.en, alt: !!x.alt?.length, note: !!m.note })[filter] && (!f || x.id.slice(1) === f || flat(x.p).includes(f) || flat(english(x)).includes(f)); };
const left = () => L.filter(x => x.e && !R[x.id]?.ok && !rows.get(x.id).root.hidden);
function count() {
  const n = L.filter(x => R[x.id]?.ok).length, own = L.filter(x => R[x.id]?.en).length, k = left().length;
  $('count').textContent = `${n} of ${L.length} approved` + (own ? `, ${own} in your own wording` : ''); $('bar').firstChild.style.width = 100 * n / L.length + '%';
  $('all').textContent = k ? `Approve ${k === 1 ? 'the 1' : `all ${k}`} shown` : 'All shown are approved'; $('all').disabled = !k;
}
function show() { let k = 0; for (const x of L) { const v = pass(x); rows.get(x.id).root.hidden = !v; if (v) { k++; } } $('none').hidden = k > 0; for (const x of L) if (!rows.get(x.id).root.hidden) grow(rows.get(x.id).en); count(); }
$('find').oninput = show;
for (const b of document.querySelectorAll('[data-f]')) b.onclick = () => { filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.ariaPressed = String(x === b)); show(); };
const many = (xs, ok) => { const c = {}; for (const x of xs) { c[x.id] = R[x.id] = { en: '', note: '', ...R[x.id], ok }; paint(x); } show(); save(c); };
$('all').onclick = () => { const xs = left(); many(xs, true); say(`${xs.length} approved.`, () => many(xs, false)); };
addEventListener('resize', () => rows.forEach(r => grow(r.en)));
addEventListener('storage', e => { if (e.key === KEY) { R = { ...D.review, ...read() }; L.forEach(paint); show(); } });
const D = window.REPETITIONS;
$('save').onclick = async () => {
  const day = new Date().toLocaleDateString('sv'), answers = {};
  for (const x of L) { const m = R[x.id]; if (m && (m.ok || m.en || m.note)) answers[x.id] = { ok: !!m.ok, en: m.en, note: m.note, date: m.date, was: x.e }; }
  const n = Object.keys(answers).length;
  if (!n) return say('Nothing is ticked yet.');
  const text = JSON.stringify({ report: 'repetitions-review', date: day, list: D.made, answers }, null, 1) + '\n';
  let name = `repetitions-review-${day}.json`;
  if (window.showSaveFilePicker) {                 // the browser's own "Save as" box, where it has one
    try {
      const f = await (await showSaveFilePicker({ suggestedName: name, types: [{ description: 'Review', accept: { 'application/json': ['.json'] } }] })).createWritable();
      await f.write(text); await f.close(); return say(`${n} phrases saved to the file.`);
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  name = prompt('Save as', name)?.trim();           // elsewhere (Firefox, Safari, Brave): ask for the name
  if (!name) return;
  if (!/\.json$/i.test(name)) name += '.json';
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say(`${n} phrases saved to the file.`);
};
L = D.list; R = { ...D.review, ...read() };
$('list').append(...L.map(row)); L.forEach(paint); show();
document.fonts.ready.then(show);
}
