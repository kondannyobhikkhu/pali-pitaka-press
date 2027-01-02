// Shared by Translation Dictionary and Stock Phrases: a person's answers, the review field, the lines with their search, and the saved file.
//   KEY: the name in the browser's store and of the report; keys: what the page has; pub, again: from the data; cardOf: key -> card; done: what draws the page again after a review; counted: told when the lines are counted
// An answer to something the page no longer has is never thrown away: it stays in the store, and the saved file has it under "kept"
globalThis.ANSWERS = ({ KEY, made, keys, pub = {}, again = {}, cardOf = new Map(), TABLE = [], approve = false, done: redraw, counted }) => {
const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k.filter(x => x != null)); return e; };
const raw = (t, p = {}, ...k) => { const e = el(t, p, ...k); e.dataset.raw = ''; return e; };
const flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), low = s => s.toLowerCase().normalize('NFC').replace(/ṃ/g, 'ṁ');
let R = {}, timer;
const boxes = new Set();      // the review fields that are open

// ---- the answers: kept in this browser at every click; two open pages do not undo each other; of a published answer and one's own the later counts
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const when = m => Date.parse(m?.date) || 0;
function latest() {
  const mine = read(), out = { ...pub };
  for (const k in mine) out[k] = !out[k] || when(mine[k]) >= when(out[k]) ? mine[k] : { ...out[k], ...(mine[k].draft ? { draft: mine[k].draft } : {}) };
  return out;
}
const back = k => !!again[k] && when(R[k]) < when(again[k]);                                   // changed for a review: to be seen first; an answer from before no longer counts
const old = k => back(k) || cardOf.has(k) && R[k]?.was !== undefined && R[k].was !== cardOf.get(k).en;      // or the card has another English since
const ans = k => old(k) ? (R[k]?.draft ? { draft: R[k].draft } : {}) : R[k] ?? {};
function set(k, c) {
  const m = { ...ans(k), ...c, date: new Date().toISOString() };
  if (cardOf.has(k)) m.was = cardOf.get(k).en;
  for (const a in m) if (m[a] === undefined) delete m[a];
  R[k] = m;
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [k]: m })); if ($('say').className) $('say').hidden = true; }
  catch { say('This browser does not keep your answers (a private window?). Press “Save the review” before you close the page.', null, true); }
}
function say(t, undo, bad) {
  clearTimeout(timer); $('say').className = bad ? 'bad' : '';
  $('say').replaceChildren(el('span', { textContent: t }), ...(undo ? [el('button', { type: 'button', textContent: 'Undo', onclick: () => { $('say').hidden = true; undo(); } })] : []));
  $('say').hidden = false; if (!bad) timer = setTimeout(() => $('say').hidden = true, undo ? 15000 : 4000);
}
// Open questions: {q, at: [{ref, u}], date?}. Answered here: approved, changed or with a note (after the question was put, where its date is known); the next list leaves it out
const asked = (k, q) => { const m = ans(k); return (q ?? []).filter(x => !(m.ok === true || m.note || m.choice) || when(m) < when(x)); };
const questions = (k, q) => asked(k, q).map(x => el('div', { className: 'again' }, el('b', { textContent: 'Question:' }), ' ', raw('span', { textContent: x.q }), ...(x.at ?? []).flatMap((a, i) => [i ? ', ' : ' ', raw('a', { href: 'reader.html#' + a.u, textContent: a.ref })])));
const number = (b, n) => { b.querySelector('i')?.remove(); if (n) b.append(raw('i', { textContent: ` (${n})` })); };
const known = new Set(keys), lost = () => Object.entries(read()).filter(([k, m]) => !known.has(k) && (m.choice || m.note || m.draft || m.ok !== undefined || m.add !== undefined));

const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
// "Review": a field for a change, a question or another wording; what is typed and not submitted is kept as well
function review(k, id, label, done = redraw) {
  const m = ans(k), t = raw('textarea', { rows: 2, id: 'text-' + id, ariaLabel: 'Review', value: m.draft ?? m.note ?? '', placeholder: TH('Suggest a change, ask, or write it as it should be') });
  const told = el('span', { className: 'soft', textContent: m.draft ? 'Not submitted yet' : '' }), send = el('button', { type: 'button', textContent: 'Submit', onclick: () => { boxes.delete(k); set(k, { note: t.value.trim(), ok: cardOf.has(k) ? false : undefined, draft: undefined }); done('rev-' + id); } });
  const can = () => send.disabled = !t.value.trim() || t.value.trim() === m.note; can();
  t.oninput = () => { grow(t); const v = t.value.trim(); set(k, { draft: v && v !== m.note ? v : undefined }); told.textContent = ans(k).draft ? 'Not submitted yet' : ''; can(); };
  const box = el('div', { className: 'box', hidden: !boxes.has(k) && !m.draft }, t, el('div', { className: 'row' }, send, told));
  const on = !!m.note, b = el('button', { type: 'button', id: 'rev-' + id, className: 'look', ariaPressed: String(on), textContent: on ? 'In review' : label, onclick: () => { box.hidden = !box.hidden; boxes[box.hidden ? 'delete' : 'add'](k); if (!box.hidden) { grow(t); t.focus(); } } });
  const said = on ? el('p', { className: 'said' }, el('b', { textContent: 'Submitted for review:' }), ' ', raw('span', { textContent: m.note }), ' ', el('button', { type: 'button', textContent: 'Take it back', onclick: () => { set(k, { note: '' }); done('rev-' + id); } })) : null;
  requestAnimationFrame(() => { if (!box.hidden) grow(t); });
  return [b, box, said];
}
const count = (n, t) => `${n.toLocaleString('en')} ${t}${n === 1 ? '' : 's'}`;
const TH = t => globalThis.T ? globalThis.T(t) : t;
const changed = k => !again[k] || !back(k) ? null : el('div', { className: 'again' }, ...[['You asked:', again[k].q], ['Before:', again[k].was], ['Now:', again[k].now], ['How we understood it:', again[k].how]].filter(a => a[1]).map(([a, b]) => el('p', {}, el('b', { textContent: a }), ' ', raw('span', { textContent: b }))));

// ---- lines: Pāli, English, each to be changed or given a note; with `approve` also to be approved
const rows = new Map(); let tf = 'all';
const LONG = 110, english = x => ans(x.k).choice || x.en, touched = x => { const m = ans(x.k); return !!(m.note || m.draft || m.choice && m.choice !== x.en || (approve ? m.ok !== undefined && m.ok !== x.ok : m.ok)); };
const good = x => { const m = ans(x.k); return !m.note && !back(x.k) && !asked(x.k, x.q).length && (m.ok ?? (x.ok || english(x) !== x.en)); };
function fillRow(x, edit, id) {
  const r = rows.get(x), k = x.k, m = ans(k), now = english(x), other = now !== x.en, put = (c, to) => { set(k, c); fillRow(x, edit, to); count2(); };
  const from = other ? 'chosen by you' : { user: 'chosen by you', list: 'from the word list' }[x.from], also = x.also ?? [];
  const turn = () => { if (!getSelection().toString()) r.classList.toggle('full'); };
  r.className = 't' + (Math.max(x.p.length, now.length) > LONG ? ' long' : '') + (other ? ' new' : '') + (r.classList.contains('full') ? ' full' : '');
  const open = el('button', { type: 'button', id: r.id + '-open', textContent: edit ? 'Close' : 'Change', ariaExpanded: String(!!edit), onclick: () => { fillRow(x, !edit, r.id + '-open'); if (!edit) r.querySelector('input').focus(); } });
  const can = approve || x.q?.length, ok = can && good(x), yes = can ? el('button', { type: 'button', id: r.id + '-ok', className: 'yes', ariaPressed: String(ok), textContent: ok ? '✓ Approved' : 'Approved', onclick: () => {
    const was = R[k]; put({ ok: !ok, note: '', draft: undefined }, r.id + '-ok');
    if (m.note) say('Approved. Your note was taken back.', () => { set(k, { ok: undefined, ...was }); fillRow(x, false); count2(); });
  } }) : null;
  const box = [];
  if (edit) {
    const i = el('input', { size: 30, autocomplete: 'off', placeholder: 'another English', ariaLabel: 'Another English' }), go2 = () => { const v = i.value.trim(); if (v) put({ choice: v, ok: undefined }, r.id + '-open'); }, b = el('button', { type: 'button', textContent: 'Choose', disabled: true, onclick: go2 });
    i.oninput = () => b.disabled = !i.value.trim(); i.onkeydown = e => { if (e.key === 'Enter') go2(); };
    const all = [...new Set([x.en, ...also, now])], [rev, field, said] = review(k, r.id, 'Note or question', to => { fillRow(x, true, to); count2(); });
    box.push(el('div', { className: 'edit' }, el('div', { className: 'row' }, ...(all.length > 1 ? all.map(e => raw('button', { type: 'button', ariaPressed: String(e === now), textContent: e, onclick: () => put({ choice: e === x.en ? '' : e, ok: undefined }, r.id + '-open') })) : []), i, b, rev), field, said));
  }
  r.replaceChildren(raw('div', { className: 'tp' }, el('div', { className: 'cut', lang: 'pi', textContent: x.p, onclick: turn }), x.note ? el('small', { className: 'soft', textContent: x.note }) : null),
    el('div', { className: 'te' }, ...[raw('div', { className: 'cut', textContent: now, onclick: turn }), also.length && !edit ? el('small', { className: 'soft' }, el('span', { textContent: 'also:' }), ' ', raw('span', { textContent: also.join(', ') })) : null,
      other ? el('small', { className: 'soft' }, el('span', { textContent: 'Before:' }), ' ', raw('span', { textContent: x.en })) : null, m.note && !edit ? el('small', { className: 'said' }, el('b', { textContent: 'Submitted for review:' }), ' ', raw('span', { textContent: m.note })) : null, changed(k), ...questions(k, x.q), back(k) && !can ? el('button', { type: 'button', textContent: 'Approved', onclick: () => put({}, r.id + '-open') }) : null].filter(Boolean)),
    el('div', { className: 'by' }, x.u ? raw('a', { href: 'reader.html#' + x.u, textContent: x.ref }) : '', x.u && from ? ' · ' : '', from ? el('span', { textContent: from }) : ''), el('div', { className: 'do' }, yes, open), ...box);
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
const fits = { all: () => true, q: x => asked(x.k, x.q).length > 0, open: x => !good(x), mine: touched, back: x => back(x.k) };
const open2 = () => TABLE.reduce((a, x) => a + asked(x.k, x.q).length, 0);
function count2() { number(document.querySelector('[data-t=q]'), open2()); counted?.(); const n = TABLE.filter(x => !rows.get(x).hidden).length, c = TABLE.filter(touched).length; $('tcount').replaceChildren(el('span', { textContent: `${n} of ${TABLE.length} lines.` }), ...(approve ? [' ', el('span', { textContent: `${TABLE.filter(good).length} approved.` })] : []), ...(c ? [' ', el('span', { textContent: `${c} changed by you, or with a note.` })] : []), ...(n ? [] : [' ', el('span', { textContent: 'None of these.' })]), ...(lost().length ? [' ', el('span', { textContent: `${count(lost().length, 'answer')} of yours to lines no longer here: kept, and put into the saved file.` })] : [])); }
function showTable() {
  const t = $('tq').value.trim(), q = low(t), as = q === flat(t) ? flat : low;
  for (const x of TABLE) { const r = rows.get(x); r.hidden = !(fits[tf](x) && (!t || [x.p, english(x), ...(x.also ?? []), x.note].some(s => s && as(s).includes(q)))); r.classList.toggle('full', !!t); }
  for (const [g, xs] of heads) g.hidden = xs.every(x => rows.get(x).hidden);
  count2();
}
const heads = [];
function build(groups) {                                                                      // [{name, items}]
  const f = document.createDocumentFragment(); let i = 0;
  for (const g of groups) {
    const box = el('section', {}, g.name ? el('h2', { textContent: g.name }) : null); heads.push([box, g.items]); f.append(box);
    for (const x of g.items) { const r = el('div', { id: 't' + i++ }); rows.set(x, r); fillRow(x); box.append(r); }
  }
  $('rows').append(f); document.querySelector('[data-t=q]').hidden = !TABLE.some(x => x.q?.length); document.querySelector('[data-t=back]').hidden = !TABLE.some(x => back(x.k)); showTable();
}
for (const b of document.querySelectorAll('[data-t]')) b.onclick = () => { tf = b.dataset.t; document.querySelectorAll('[data-t]').forEach(x => x.ariaPressed = String(x === b)); showTable(); };
$('tq').oninput = showTable;

// ---- the file
async function saveAll() {
  const day = new Date().toLocaleDateString('sv'), answers = {}, kept = Object.fromEntries(lost());
  for (const k of keys) {
    const m = ans(k), note = m.draft || m.note || ''; if (!R[k] || old(k) && !m.draft || pub[k] && !m.draft && when(R[k]) <= when(pub[k])) continue;      // only what is new since the last review taken in
    const kind = k[0], c = kind === 'c' && cardOf.get(k);
    if (!note && !pub[k] && !('wts'.includes(kind) ? m.choice || m.ok !== undefined : kind === 'c' ? m.ok || c.state === 'approved' : m.add !== undefined)) continue;
    answers[k] = { ...('wts'.includes(kind) ? { choice: m.choice ?? '', ...('ts'.includes(kind) && m.ok !== undefined ? { ok: m.ok && !note } : {}) } : kind === 'c' ? { ok: !!m.ok && !note, was: c.en } : m.add === undefined ? {} : { add: m.add }), note, date: R[k].date };
  }
  const n = Object.keys(answers).length + lost().length;
  if (!n) return say('Nothing new is chosen, approved or in review yet.');
  const text = JSON.stringify({ report: KEY, date: day, list: made, answers, ...(lost().length ? { kept } : {}) }, null, 1) + '\n', done = `${count(n, 'answer')} saved to the file.`;
  let name = `${KEY}-${day}.json`;
  if (window.showSaveFilePicker) {                                                            // the browser's own "Save as" box, where it has one
    try {
      const f = await (await showSaveFilePicker({ suggestedName: name, types: [{ description: 'Review', accept: { 'application/json': ['.json'] } }] })).createWritable();
      await f.write(text); await f.close(); return say(done);
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  name = prompt(TH('Save as'), name)?.trim(); if (!name) return;
  if (!/\.json$/i.test(name)) name += '.json';
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say(done);
}
document.querySelectorAll('.save').forEach(b => b.onclick = saveAll);
const load = () => { R = latest(); }, again2 = () => { for (const x of rows.keys()) fillRow(x); if (rows.size) showTable(); };
addEventListener('storage', e => { if (e.key === KEY && !document.activeElement?.closest('textarea')) { load(); redraw?.(); again2(); } });
return { $, el, raw, flat, low, count, TH, back, ans, set, say, grow, review, changed, boxes, build, rows, asked, questions, number, open2, load, was: k => R[k] };
};
