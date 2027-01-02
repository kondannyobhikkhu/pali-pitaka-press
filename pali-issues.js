// The page pali_issues.html: questions, decisions, changes of ending, words VRI does not print. Data: pali_issues_data.js (bin/data_report.py).
// On a site with a Reader, <body data-reader="reader.html"> adds a link to the sutta beside each passage.
(() => {
const $ = id => document.getElementById(id), D = DATA;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };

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

// ---- Pāli: the review
const R = D.review, KEY = 'report-review';
let marks = {}, now = null, filter = 'all';
try { marks = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private window */ }
// an entry is approved, in review, or open. Only a person's "Approved" approves, and with a note only if it was pressed after the note (`seen`). x.asked: what was asked of us and what we did, to be seen first: a mark from before it no longer counts
const YES = new Set(D.approved ?? []), idOf = x => String(x.id ?? x.n), left = x => !YES.has(idOf(x)), stale = x => !!x.asked && (marks[idOf(x)]?.date ?? '') < x.asked.date, word = x => x.new.join(''), state = x => { const m = marks[idOf(x)]; return !m || stale(x) ? '' : m.ok === true && (!m.note || m.seen) ? 'ok' : m.ok != null || m.note ? 'look' : ''; };
const form = x => [x.new[0], x.new[1] ? el('mark', { textContent: x.new[1] }) : '', x.new[2]];
const oldOf = x => x.old ?? R.groups[x.g].heads[x.col][0], changeOf = x => x.ch ?? R.groups[x.g].heads[x.col][1];
const button = x => el('button', { type: 'button', className: `f ${state(x)}`, ariaPressed: String(now === x), onclick: () => open(x) }, ...form(x));
const verbs = R.groups.length - 1, nouns = R.items.filter(x => x.g !== verbs).length;
$('changes-say').textContent = `${nouns} changes of declension and ${R.items.length - nouns} of the verb. Each is listed once, however often it occurs: your mark is for the form, wherever we wrote it with this change, and the places shown may not be all of them.${YES.size ? ' Approved ones are out of the way, at the foot of the page.' : ''} “Not in VRI” means that VRI prints the form nowhere, so only grammar supports it.`;
const ask = (id, qs) => $(id).replaceChildren(...qs.filter(left).map(q => el('li', {}, el('button', { type: 'button', className: state(q), onclick: () => open(q) }, el('span', { className: 'num', textContent: q.id }), el('b', { textContent: q.t })))));
const table = xs => el('table', { className: 'ls' }, el('thead', {}, el('tr', {}, ...['No.', 'Copied from', 'Written here', 'Change'].map((t, i) => el('th', { textContent: t, className: i === 3 ? 'ch' : '' })))), el('tbody', {}, ...xs.map(x =>
  el('tr', {}, el('td', { className: 'num', textContent: x.n }), el('td', { textContent: oldOf(x) }), el('td', {}, button(x), x.nw ? el('span', { className: 'nw', textContent: ' not in VRI' }) : null), el('td', { className: 'ch', textContent: changeOf(x) })))));
function matrix(g, xs) {
  const names = [...new Set(xs.map(x => x.row))];
  return el('div', { className: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: 'for' }), ...g.heads.map(([w, c]) => el('th', {}, w, el('br'), el('small', { textContent: c }))))), el('tbody', {}, ...names.map(r =>
    el('tr', {}, el('th', { textContent: r }), ...g.heads.map((_, c) => el('td', {}, ...xs.filter(x => x.row === r && x.col === c).map(x => el('div', {}, button(x), el('span', { className: 'num', textContent: ` ${x.n}` }), x.nw ? el('span', { className: 'nw', textContent: ' not in VRI' }) : null)))))))));
}
// ---- one button for a whole group: only what is still open and was not changed for a review; can be taken back
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* private window */ } };
const stamp = () => new Date().toISOString();
function together(id, xs) {
  const open_ = xs.filter(x => !state(x) && !x.asked && !marks[idOf(x)]?.draft), done = xs.filter(x => marks[idOf(x)]?.all);
  const act = f => () => { f(); keep(); const y = scrollY; draw(); if (now && !$('card').classList.contains('idle')) open(now); scrollTo(0, y); document.querySelector(`#${id} button`)?.focus({ preventScroll: true }); };
  return el('div', { className: 'row together', id },
    open_.length ? el('button', { type: 'button', textContent: `Mark ${open_.length === xs.length ? 'all' : 'the other'} ${open_.length} as Approved`, onclick: act(() => open_.forEach(x => { marks[idOf(x)] = { ok: true, all: true, date: stamp() }; })) }) : null,
    done.length ? el('button', { type: 'button', textContent: `Undo (${done.length} approved together)`, onclick: act(() => done.forEach(x => delete marks[idOf(x)])) }) : null);
}
const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function draw() {
  ask('qs', R.questions); ask('ds', R.decisions); $('ds-all')?.remove(); $('ds').before(together('ds-all', R.decisions.filter(left))); ask('vs', R.variations); ask('ms', R.misc); $('ms-none').hidden = R.misc.some(left);
  sunk(); const f = plain($('find').value.trim()), pass = { all: () => true, nw: x => x.nw || isForm(x), open: x => !state(x), look: x => state(x) === 'look' }[filter];
  const fits = x => left(x) && pass(x) && (!f || (/^\d+$/.test(f) ? String(x.n) === f : plain(word(x)).includes(f) || !isForm(x) && plain(oldOf(x)).includes(f)));
  const xs = R.items.filter(fits), words = R.forms.map(g => ({ t: g.t, xs: g.xs.filter(fits) })).filter(g => g.xs.length);
  $('forms').replaceChildren(...(f || filter !== 'all' ? [] : [together('forms-all', R.forms.flatMap(g => g.xs).filter(left))]), ...(words.length ? words.flatMap(g => [el('h3', { textContent: g.t }), el('div', { className: 'chips' }, ...g.xs.map(button))]) : [el('p', { className: 'soft', textContent: 'None of these' })]));
  $('list').replaceChildren(...(f || filter !== 'all' ? [el('p', { className: 'soft', textContent: xs.length === 1 ? '1 change' : `${xs.length} changes`, style: 'margin-top:14px' }), xs.length ? table(xs) : ''] :
    R.groups.flatMap((g, i) => { const mine = xs.filter(x => x.g === i); return !mine.length ? [] : [el('h3', { textContent: g.t }), g.intro ? el('p', { textContent: g.intro }) : '', together(`g${i}-all`, mine), ...(g.heads ? [mine.some(x => x.row) ? matrix(g, mine.filter(x => x.row)) : '', mine.some(x => !x.row) ? table(mine.filter(x => !x.row)) : ''] : [table(mine)])]; })));
  $('save').disabled = !order.some(toSave);
}
const toSave = x => { const m = marks[idOf(x)], st = state(x); return !!m && !!(st || m.draft) && (left(x) || st === 'look' || !!m.note || !!m.draft); };
function sunk() {
  const xs = order.filter(x => !left(x)), box = $('approved');
  box.hidden = !xs.length;
  box.replaceChildren(el('summary', { textContent: `Approved (${xs.length})` }), el('div', {}, table(xs.filter(x => x.g !== undefined)), el('div', { className: 'chips' }, ...xs.filter(x => x.g === undefined).map(x => x.id ? el('button', { type: 'button', className: `f ${state(x)}`, textContent: `${x.id}  ${x.t}`, onclick: () => open(x) }) : button(x)))));
}
// a very long line: only what stands around the first marked or supplied word
function near(text, marks) {
  const ws = text.split(' '); if (ws.length < 90) return text;
  let on = false; const sup = ws.map(w => { if (w.includes('⟦')) on = true; const v = on; if (w.includes('⟧')) on = false; return v; });
  let at = ws.findIndex(w => marks.length && rich(w, marks).some(e => e.querySelector('mark'))); if (at < 0) at = sup.indexOf(true);
  const a = Math.max(0, at - 25), b = Math.min(ws.length, Math.max(at, 0) + 35), t = ws.slice(a, b).join(' ');
  return (a ? '… ' : '') + (sup[a] && !ws[a].includes('⟦') ? '⟦' : '') + t + (sup[b - 1] && !ws[b - 1].includes('⟧') ? '⟧' : '') + (b < ws.length ? ' …' : '');
}
const every = [...R.questions, ...R.decisions, ...R.variations, ...R.misc, ...R.items, ...R.forms.flatMap(g => g.xs)], order = [...every.filter(left), ...every.filter(x => !left(x))], isForm = x => x.g === undefined && !x.id;
function open(x) {
  const y = scrollY; now = x; draw(); scrollTo(0, y);
  const q = !!x.id, f = isForm(x), want = q ? x.w : [word(x)], mine = marks[idOf(x)] ?? {}, at = order.indexOf(x), reader = document.body.dataset.reader;
  const set = c => { const m = { ...marks[idOf(x)], ...c, date: stamp() }; if (m.ok == null && !m.note && !m.draft) delete marks[idOf(x)]; else marks[idOf(x)] = m; keep(); };
  const redraw = () => { const s = scrollY; draw(); scrollTo(0, s); };
  const yes = el('button', { type: 'button', id: 'approve' }), look = el('button', { type: 'button', id: 'review' });
  const note = el('textarea', { value: mine.draft ?? (stale(x) ? '' : mine.note) ?? '', placeholder: 'Suggest a change, ask, or write it as it should be', ariaLabel: 'Your review' });
  const submit = el('button', { type: 'button', id: 'submit', textContent: 'Submit' }), told = el('span', { className: 'soft', role: 'status' });
  const answer = el('div', { hidden: true }, note, el('div', { className: 'row', style: 'margin:8px 0' }, submit, told)), said = el('p', { className: 'lookat' });
  const paint = () => {
    const m = marks[idOf(x)] ?? {}, st = state(x), t = note.value.trim();
    yes.textContent = st === 'ok' ? '✓ Approved' : 'Approved'; look.textContent = st === 'look' ? 'In review' : 'Review'; yes.ariaPressed = String(st === 'ok'); look.ariaPressed = String(st === 'look');
    submit.disabled = !t || st === 'look' && t === m.note; told.textContent = m.draft ? 'Not submitted yet' : '';
    said.hidden = stale(x) || !m.note && st !== 'look'; said.replaceChildren(el('b', { textContent: st === 'look' ? 'Submitted for review: ' : 'Your note: ' }), m.note || 'no words were added');
  };
  answer.hidden = !mine.draft;
  yes.onclick = () => { const ok = state(x) !== 'ok'; set({ ok: ok || null, seen: ok || undefined, all: undefined }); paint(); redraw(); };
  look.onclick = () => { answer.hidden = !answer.hidden; if (!answer.hidden) note.focus(); };
  note.oninput = () => { const t = note.value.trim(), m = marks[idOf(x)] ?? {}, st = state(x); if (stale(x)) marks[idOf(x)] = { draft: t || undefined }; else marks[idOf(x)] = { ...m, draft: t && !(st === 'look' && t === m.note) ? t : undefined }; if (!Object.values(marks[idOf(x)]).some(v => v != null)) delete marks[idOf(x)]; keep(); paint(); $('save').disabled = !order.some(toSave); };
  submit.onclick = () => { set({ note: note.value.trim(), ok: false, seen: undefined, draft: undefined, all: undefined }); answer.hidden = true; paint(); redraw(); look.focus(); };
  paint();
  // what a review asked for, and what was done: seen here before it can be approved
  const asked = !x.asked ? '' : el('div', { className: 'asked' }, el('p', {}, el('b', { textContent: 'Asked: ' }), x.asked.q), x.asked.was ? el('p', {}, el('b', { textContent: 'Before: ' }), x.asked.was) : '', x.asked.now ? el('p', {}, el('b', { textContent: 'Now: ' }), x.asked.now) : '', x.asked.how ? el('p', {}, el('b', { textContent: 'How we understood it: ' }), x.asked.how) : '');
  const go = d => el('button', { type: 'button', textContent: d < 0 ? 'Previous' : 'Next', disabled: !order[at + d], onclick: () => open(order[at + d]) });
  const seen = new Set(), show = x.at.map(p => {
    const t = D.passages[p], hit = t.r.findIndex(r => rich(r, want).some(e => e.querySelector('mark'))), c = Math.max(0, hit), a = Math.max(0, c - 1), b = Math.min(t.r.length, c + (q ? 5 : 2)), uid = p.split('/')[0];
    if (seen.has(p)) return null; seen.add(p);
    const same = t.r.length === 1 && !t.r[0].includes('⟦');
    return el('div', { className: 'ps' }, el('p', {}, el('b', { textContent: t.ref + (t.no ? ':' + t.no : '') }), reader ? ' ' : null, reader ? el('a', { href: `${reader}#${p}/${encodeURIComponent(want.join('~'))}`, textContent: 'Open in the Reader' }) : null),
      same ? el('p', {}, el('span', { className: 'lab', textContent: 'As VRI prints it' }), ...rich(near(t.p, want), want)) : null,
      same ? null : el('p', {}, el('span', { className: 'lab', textContent: 'VRI prints' }), near(t.p, want) || '(nothing here)'),
      same ? null : el('div', {}, el('span', { className: 'lab', textContent: 'Written out' }), a ? el('p', { textContent: '…' }) : null, ...t.r.slice(a, b).map(r => el('p', {}, ...rich(near(r, want), want))), b < t.r.length ? el('p', { className: 'soft', textContent: `… and ${t.r.length - b} more lines` }) : null),
      t.before.length ? el('details', {}, el('summary', { textContent: 'Lines before', style: 'font-size:var(--small);padding:4px 0' }), ...t.before.map(r => el('p', { textContent: near(r, []) }))) : null);
  }).concat((x.places ?? []).map(t => el('div', { className: 'ps' },
    el('p', {}, el('b', { textContent: t.ref + (t.no ? ':' + t.no : '') }), reader ? ' ' : null, reader ? el('a', { href: reader + '#' + t.k, textContent: 'Open in the Reader' }) : null),
    el('p', {}, ...rich(near(t.p, want), want)), el('p', {}, ...rich(near(t.e, want), want))))).filter(Boolean), few = show.slice(0, 3), rest = show.slice(3);
  const more = rest.length ? el('button', { type: 'button', textContent: `Show ${rest.length} more places` }) : null;
  if (more) more.onclick = () => more.replaceWith(...rest);
  $('card').className = 'box';
  $('card').replaceChildren(el('div', { className: 'row', style: 'margin:0 0 10px' }, go(-1), go(1), el('button', { type: 'button', id: 'close', textContent: 'Close', onclick: () => { $('card').className = 'box idle'; } })),
    q ? el('h3', { textContent: x.t }) : el('h3', {}, f ? null : el('span', { className: 'num', textContent: `${x.n}  ` }), ...form(x)), x.now ? el('p', {}, 'Now: ', el('b', { textContent: x.now }), el('br'), 'Also possible: ', el('b', { textContent: x.other })) : '', el('p', { textContent: q ? x.x : f ? 'VRI prints this word nowhere. It was made by changing one part of a passage VRI does print.' : `Copied from ${oldOf(x)}. ${changeOf(x)}.${x.nw ? ' VRI prints this form nowhere.' : ''}` }),
    x.done ? el('p', {}, el('b', { textContent: 'Settled. ' }), x.done) : '', asked, el('div', { className: 'row', style: 'margin:0' }, yes, look), said, answer, ...few, more ?? '');
  $('card').scrollTop = 0;
}
$('find').oninput = draw;
for (const b of document.querySelectorAll('[data-f]')) b.onclick = () => { filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); };
$('save').onclick = async () => {
  const out = order.filter(toSave).map(x => { const m = { ...marks[idOf(x)] }; if (m.draft) m.note = m.draft; return { no: x.id ?? x.n, what: x.t ?? (isForm(x) ? word(x) : `${oldOf(x)} → ${word(x)}`), places: x.places ? x.places.map(t => t.ref + (t.no ? ':' + t.no : '')) : x.at.map(p => `${D.passages[p].ref}:${D.passages[p].no}`), mark: state(x) === 'ok' && !m.draft ? 'approved' : 'review', note: m.note ?? '', date: m.date, ...(m.all ? { together: true } : {}) }; });
  const text = JSON.stringify({ report: 'pali-review', date: new Date().toLocaleDateString('sv'), list: D.made, answers: out }, null, 1) + '\n';
  let name = `pali-review-${new Date().toLocaleDateString('sv')}.json`;
  if (window.showSaveFilePicker) {                 // the browser's own "Save as" box, where it has one
    try {
      const f = await (await showSaveFilePicker({ suggestedName: name, types: [{ description: 'Review', accept: { 'application/json': ['.json'] } }] })).createWritable();
      await f.write(text); await f.close(); return;
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  name = prompt('Save as', name)?.trim();           // elsewhere (Firefox, Safari, Brave): ask for the name
  if (!name) return;
  if (!/\.json$/i.test(name)) name += '.json';
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('nowhere-say').textContent = `${R.forms.reduce((a, g) => a + g.xs.length, 0)} more words that appear in the passages we wrote out but nowhere in the text VRI prints. Most are regular compounds, with one member exchanged: ear for eye, sounds for forms.`;
$('same-say').textContent = `Words replaced without a new ending (${R.same.reduce((a, s) => a + s[1].length, 0)})`;
$('same').append(...R.same.map(([a, b]) => el('li', { textContent: `${a} → ${b.join(', ')}` })));
draw();
})();
