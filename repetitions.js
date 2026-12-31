// The page Repetitions: the most frequent phrases with their English, to be approved. The list: repetitions_data.js, made by bin/phrases.py
{
const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k.filter(x => x != null)); return e; };
const flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let L = [], R = {}, filter = 'all', shown = 0, timer;
const rows = new Map(), say = (t, undo, bad) => { clearTimeout(timer); $('say').className = bad ? 'bad' : ''; $('say').replaceChildren(t, ...(undo ? [el('button', { textContent: 'Undo', onclick: () => { $('say').hidden = true; undo(); } })] : [])); $('say').hidden = false; if (!bad) timer = setTimeout(() => $('say').hidden = true, undo ? 15000 : 3000); };
const KEY = 'repetitions-review';
// every click is kept in this browser at once; two open pages do not undo each other
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const save = c => {
  const date = new Date().toISOString();
  for (const k in c) R[k] = c[k] = { ...c[k], date };
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...c })); if ($('say').className) $('say').hidden = true; }
  catch { say('This browser does not keep your answers (a private window?). Press “Save the review” before you close the page.', null, true); }
};
const set = (x, c) => { const m = { ok: false, en: '', note: '', ...(stale(x) ? {} : R[x.id]), ...c }; save({ [x.id]: m }); paint(x); count(); };
// approved, in review (something was submitted for it), or open. Only the button "Approved" approves, and not a phrase that has a note, unless it was pressed after the note (`seen`): on the first page a note could stand beside a tick. x.asked: what a review asked and what was done, to be seen first: an answer from before it no longer counts
const stale = x => !!x.asked && (R[x.id]?.date ?? '') < x.asked.date, english = x => !stale(x) && R[x.id]?.en || x.e || '', grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
const state = x => { const m = R[x.id]; return stale(x) ? '' : m?.ok && (!m.note || m.seen) ? 'ok' : m?.note ? 'rev' : ''; };
function paint(x) {
  const r = rows.get(x.id), m = R[x.id] ?? {}, st = state(x);
  r.root.className = 'r ' + st; r.yes.ariaPressed = String(st === 'ok'); r.look.ariaPressed = String(st === 'rev'); r.yes.textContent = st === 'ok' ? '✓ Approved' : 'Approved'; r.look.textContent = st === 'rev' ? 'In review' : 'Review';
  r.en.textContent = english(x); r.own.hidden = !m.en || stale(x); r.was.textContent = x.e;
  r.said.hidden = !m.note || stale(x); r.said.replaceChildren(el('b', { textContent: st === 'rev' ? 'Submitted for review: ' : 'Your note: ' }), m.note ?? '');
  if (document.activeElement !== r.text) { r.text.value = m.draft ?? (stale(x) ? '' : m.note) ?? ''; if (m.draft) r.box.hidden = false; }
  tell(x);
}
function tell(x) { const r = rows.get(x.id), m = R[x.id] ?? {}, t = r.text.value.trim(); r.submit.disabled = !t || state(x) === 'rev' && t === m.note; r.told.textContent = m.draft ? 'Not submitted yet' : ''; }
function row(x) {
  const r = {}, no = x.id.slice(1); rows.set(x.id, r);
  r.en = el('div', { className: 'en' });
  r.yes = el('button', { type: 'button', id: 'ok-' + x.id, className: 'yes', disabled: !x.e, onclick: () => { const ok = state(x) !== 'ok'; set(x, { ok, seen: ok || undefined }); } });
  r.look = el('button', { type: 'button', id: 'rev-' + x.id, className: 'look', onclick: () => { r.box.hidden = !r.box.hidden; if (!r.box.hidden) { grow(r.text); r.text.focus(); } } });
  r.text = el('textarea', { rows: 2, id: 'text-' + x.id, ariaLabel: 'Review of phrase ' + no, placeholder: 'Suggest a change, ask, or write a new translation' });
  r.text.oninput = () => { grow(r.text); const t = r.text.value.trim(); R[x.id] = { ok: false, en: '', note: '', ...(stale(x) ? {} : R[x.id]), draft: t && t !== (stale(x) ? '' : R[x.id]?.note) ? t : undefined }; save({ [x.id]: R[x.id] }); tell(x); };
  r.submit = el('button', { type: 'button', textContent: 'Submit', onclick: () => { const note = r.text.value.trim(); r.box.hidden = true; set(x, { note, ok: false, seen: undefined, draft: undefined }); r.look.focus(); } });
  r.told = el('span', { className: 'soft', role: 'status' });
  r.box = el('div', { className: 'box', hidden: true }, r.text, el('div', { className: 'do' }, r.submit, r.told));
  r.was = el('span'); r.own = el('div', { className: 'own', hidden: true }, el('small', {}, 'Your wording. Before: ', r.was, ' '), el('button', { type: 'button', textContent: 'Put it back', onclick: () => set(x, { en: '', ok: false }) }));
  const asked = !x.asked ? null : el('div', { className: 'asked' }, ...[['You asked: ', x.asked.q], ['Before: ', x.asked.was], ['Now: ', x.asked.now], ['How we understood it: ', x.asked.how]].filter(a => a[1]).map(([a, b]) => el('p', {}, el('b', { textContent: a }), b)));
  r.said = el('div', { className: 'said', hidden: true });
  const alt = (x.alt ?? []).map(([e, why]) => el('div', { className: 'alt' }, el('button', { type: 'button', textContent: 'Use this', onclick: () => set(x, { note: 'Use: ' + e, ok: false, seen: undefined, draft: undefined }) }), 'or: ', e, why ? el('span', { className: 'soft', textContent: ' (' + why + ')' }) : null));
  r.pi = el('div', {}, ...Gloss.link(x.p));
  r.gloss = el('button', { type: 'button', id: 'gloss-' + x.id, className: 'gloss', textContent: 'gloss', ariaPressed: 'false', onclick: async () => {       // the meanings in place, under the words; again: the plain text
    const on = r.gloss.ariaPressed !== 'true'; r.gloss.ariaPressed = String(on);
    if (!on) { r.pi.replaceChildren(...Gloss.link(x.p)); return hits(x); }
    if (!await Gloss.fill(r.pi, x.p)) { r.gloss.ariaPressed = 'false'; say('The word meanings could not be loaded.'); } else if (r.gloss.ariaPressed !== 'true') r.pi.replaceChildren(...Gloss.link(x.p));
    hits(x);
  } });
  const more = el('details', {}, el('summary', { textContent: `In ${x.n} suttas` + (x.v.length ? `, with ${x.v.length + x.more} variation${x.v.length + x.more > 1 ? 's' : ''}` : '') }));
  more.addEventListener('toggle', () => more.append(...x.ex.map(q => el('p', {}, el('b', { textContent: q.ref + '  ' }), ...Gloss.link(q.p), q.e ? el('br') : null, q.e ? el('span', { className: 'e', textContent: q.e }) : null)),
    ...(x.v.length ? [el('p', {}, el('b', { textContent: 'Variations, to be translated later' }), ...x.v.flatMap(v => [el('br'), ...Gloss.link(v)]), x.more ? el('br') : null, x.more ? `and ${x.more} more` : null)] : [])), { once: true });       // made when first opened: thousands of links
  r.root = el('div', { className: 'r' }, el('div', { className: 'n', textContent: no }), el('div', { className: 'pa', lang: 'pi' }, r.pi, r.gloss), el('div', {}, r.en, r.own, asked, ...alt, r.said, r.box), el('div', { className: 'act' }, r.yes, r.look), more);
  return r.root;
}
// the Pāli word asked for: up to three letters the whole word (if there is none, how a word begins), longer ones also inside a word; bho with its other cases
const CASES = { bho: ['bho', 'bhonto', 'bhoto', 'bhota', 'bhavam', 'bhavantam'] }, wordsOf = s => s.toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean);
let want = null;
function ask() {
  const raw = $('word').value.trim().toLowerCase().normalize('NFC').replace(/ṃ/g, 'ṁ'), q = flat(raw), as = raw === q ? flat : s => s.toLowerCase().normalize('NFC');        // typed without marks: found with any
  if (!q) return want = null;
  if (raw.length > 3) return want = s => as(s).includes(raw);
  const all = CASES[raw] ?? [raw], whole = s => wordsOf(as(s)).some(w => all.includes(w));
  want = L.some(x => whole(x.p)) ? whole : s => wordsOf(as(s)).some(w => w.startsWith(raw));
}
const hits = x => { const r = rows.get(x.id); for (const a of r.pi.querySelectorAll('.dpd')) a.classList.toggle('hit', !!want && want(a.textContent)); };
const pass = x => { const m = R[x.id] ?? {}, f = flat($('find').value.trim()); return ({ all: true, open: !state(x), rev: state(x) === 'rev', back: stale(x), note: !!(m.note || m.draft) && !stale(x) || !!x.asked, own: !!m.en, alt: !!x.alt?.length })[filter] && (!want || want(x.p)) && (!f || x.id.slice(1) === f || flat(english(x)).includes(f)); };
const left = () => L.filter(x => x.e && !state(x) && !x.asked && !R[x.id]?.draft && !rows.get(x.id).root.hidden);
function count() {
  const n = L.filter(x => state(x) === 'ok').length, rev = L.filter(x => state(x) === 'rev').length, own = L.filter(x => R[x.id]?.en).length, k = left().length;
  $('count').textContent = (shown < L.length ? `${shown} shown. ` : '') + `${n} of ${L.length} approved` + (rev ? `, ${rev} in review` : '') + (own ? `, ${own} in your own wording` : ''); $('bar').firstChild.style.width = 100 * n / L.length + '%';
  $('all').textContent = k ? `Mark ${k === 1 ? 'the 1' : `all ${k}`} shown as Approved` : 'Nothing open here'; $('all').disabled = !k;
}
function show() { shown = 0; for (const x of L) { const v = pass(x); rows.get(x.id).root.hidden = !v; if (v) shown++; hits(x); } $('none').hidden = shown > 0; count(); }
$('find').oninput = show; $('word').oninput = () => { ask(); show(); };
for (const b of document.querySelectorAll('[data-f]')) b.onclick = () => { filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.ariaPressed = String(x === b)); show(); };
const many = (xs, ok) => { const c = {}; for (const x of xs) c[x.id] = R[x.id] = { en: '', note: '', ...R[x.id], ok }; save(c); xs.forEach(paint); show(); };
$('all').onclick = () => { const xs = left(); many(xs, true); say(`${xs.length} approved.`, () => many(xs, false)); };
addEventListener('resize', () => rows.forEach(r => { if (!r.box.hidden) grow(r.text); }));
addEventListener('storage', e => { if (e.key === KEY) { R = latest(); L.forEach(paint); show(); } });
const D = window.REPETITIONS;
// the published answers and those of this browser: for each phrase the later one counts; a draft is never lost
function latest() {
  const mine = read(), out = { ...D.review }, when = m => Date.parse(m?.date) || 0;
  for (const k in mine) out[k] = !out[k] || when(mine[k]) >= when(out[k]) ? mine[k] : { ...out[k], ...(mine[k].draft ? { draft: mine[k].draft } : {}) };
  return out;
}
$('save').onclick = async () => {
  const day = new Date().toLocaleDateString('sv'), answers = {};
  for (const x of L) { const m = R[x.id]; if (m && !(stale(x) && !m.draft) && (m.ok || m.en || m.note || m.draft)) answers[x.id] = { state: m.draft ? 'review' : { ok: 'approved', rev: 'review' }[state(x)] ?? 'open', ok: state(x) === 'ok' && !m.draft, en: m.en, note: m.draft || m.note, date: m.date, was: x.e }; }
  const n = Object.keys(answers).length;
  if (!n) return say('Nothing is approved or in review yet.');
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
L = D.list; R = latest();
$('list').append(...L.map(row)); L.forEach(paint); show();
}
