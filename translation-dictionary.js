// The page Translation Dictionary. Critical Contextual Words: each word of the teaching with its first English, and its cards (how it is put in a certain context), to be chosen and approved.
// Simple Guide Table: all other words, single ones; nothing there waits for approval, but each can be changed.
// It was called Teaching Words: the names in the browser's store and in the saved file are still those. The list: translation-dictionary-data.js, made in the PaliTexts repository (bin/teaching_words.py), which also takes the saved review:
//   {"w:<word>": {choice, note, date}, "c:<card>": {ok, was, note, date}, "a:<word asked for>": {add, note, date}, "t:<line of the table>": {choice, note, date}}
// The answers, the lines and the saved file: answers.js. Only a person's "Approved" approves, and nothing that has a note (docs/REVIEWS.md there). What comes from the data has data-raw: lang.js leaves it in English
{
const D = window.TEACHING_WORDS, W = D.families.flatMap(f => f.words), TABLE = D.table ?? [];
const cardOf = new Map(W.flatMap(x => x.cards.map(c => ['c:' + c.id, c])));
const { $, el, raw, flat, low, count, TH, back, ans, set, say, review, changed, boxes, build, rows, asked, questions, number, open2, load, was: answer } = ANSWERS({ KEY: 'teaching-words-review', made: D.made, pub: D.review, again: D.again, cardOf, TABLE, done: id => redraw(id), counted: () => numbers(),
  keys: [...W.map(x => 'w:' + x.w), ...cardOf.keys(), ...(D.ask ?? []).map(a => 'a:' + a.w), ...TABLE.map(x => x.k)] });
let filter = 'all', cur = null;
const chip = new Map(), groups = [];

const cardState = c => { const k = 'c:' + c.id, m = ans(k); return back(k) ? 'back' : m.note ? 'rev' : asked(k, c.q).length ? '' : m.ok || m.ok === undefined && c.state === 'approved' ? 'ok' : ''; };
const wordState = x => { const k = 'w:' + x.w, m = ans(k); return back(k) ? 'back' : m.note ? 'rev' : m.choice || x.mine ? 'ok' : ''; };
const choice = x => ans('w:' + x.w).choice || x.en, chosen = x => !!(ans('w:' + x.w).choice || x.mine);
const openCards = x => x.cards.filter(c => ['', 'back'].includes(cardState(c))), isBack = x => wordState(x) === 'back' || x.cards.some(c => cardState(c) === 'back');

// ---- the list
const INTRO = { no: 'not yet chosen', cards: 'cards still open', back: 'changed, for you to see' };
function paint(x) {
  const b = chip.get(x), n = openCards(x).length, no = !chosen(x), bk = isBack(x);
  b.className = 'w' + (no ? ' no' : '') + (bk ? ' back' : ''); b.ariaPressed = String(x === cur);
  b.replaceChildren(el('b', { textContent: x.w, lang: 'pi' }), el('span', { textContent: choice(x) || '?' }), n || bk ? el('i', { textContent: n || '!' }) : '');
  b.title = [no && INTRO.no, n && `${n} ${INTRO.cards}`, bk && INTRO.back].filter(Boolean).join(', ');
}
function found(x) {
  const t = $('q').value.trim(); if (!t) return true;
  const q = low(t), as = q === flat(t) ? flat : low;                                          // typed without marks: found with any
  return [x.w, choice(x), ...x.also, ...x.forms.map(f => f[0]), ...x.cards.map(c => c.en)].some(s => s && as(s).includes(q));
}
const first = x => { const t = flat($('q').value.trim()); return flat(x.w).startsWith(t) ? 0 : flat(choice(x)).startsWith(t) ? 1 : 2; };
let stay = null;                                                                                // opened from the list shown: it stays there until one goes on, also when it is done
const qs = x => x.cards.reduce((a, c) => a + asked('c:' + c.id, c.q).length, 0);
function numbers() { const n = W.reduce((a, x) => a + qs(x), 0), b = p => document.querySelector(`[data-${p}]`); number(b('f=q'), n); number(b('part=words'), n); number(b('part=table'), open2()); }
const passes = { all: () => true, q: x => qs(x) > 0, word: x => !chosen(x), card: x => openCards(x).length > 0, back: isBack };
const seen = () => W.filter(x => !chip.get(x).hidden);
function show() {
  for (const x of W) { paint(x); chip.get(x).hidden = !((passes[filter](x) || x === stay && !$('q').value) && found(x)); }
  for (const [g, xs] of groups) g.hidden = xs.every(x => chip.get(x).hidden);
  const n = W.filter(chosen).length, c = W.reduce((a, x) => a + x.cards.length, 0), ok = W.reduce((a, x) => a + x.cards.filter(y => cardState(y) === 'ok').length, 0), rev = [...W.map(wordState), ...W.flatMap(x => x.cards.map(cardState))].filter(s => s === 'rev').length;
  $('count').replaceChildren(el('span', { textContent: `${n} of ${W.length} words chosen.` }), ' ', el('span', { textContent: `${ok} of ${c} cards approved.` }), ...(rev ? [' ', el('span', { textContent: `${rev} in review.` })] : []), ' ', el('span', { textContent: 'A number: so many cards still open. A broken line: not yet chosen.' }));
  $('none').hidden = seen().length > 0; numbers();
}
function go(x, move) {
  if (!x) return;
  if (!chip.get(x).hidden) stay = x;
  cur = x; boxes.clear(); try { history.replaceState(null, '', '#' + encodeURIComponent(x.w)); } catch { /* not allowed: no matter */ }
  show(); panel(); $('open').scrollTop = 0;
  if (move) { if (matchMedia('(max-width: 900px)').matches) $('open').scrollIntoView(); else chip.get(x).scrollIntoView({ block: 'nearest' }); }
}
function step(d) { const v = seen(), i = v.indexOf(cur); go(v[i < 0 ? 0 : i + d], true); }

// ---- the opened word
function redraw(id) { show(); panel(); asks(); if (id) document.getElementById(id)?.focus({ preventScroll: true }); }
function marked(p, at, x) {                                                                   // the word in the line: where the data says, else by its forms
  if (!at?.length) {
    const forms = new Set((x.forms ?? []).map(f => f[0])), stem = low(x.w).slice(0, -1); at = [];
    for (const m of p.matchAll(/[\p{L}\p{M}]+/gu)) { const t = low(m[0]); if (forms.has(t) || (stem.length > 3 ? t.includes(stem) : t.startsWith(stem))) at.push([m.index, m.index + m[0].length]); }
  }
  const out = []; let i = 0;
  for (const [a, b] of at) { if (a < i) continue; out.push(p.slice(i, a), el('mark', { textContent: p.slice(a, b) })); i = b; }
  return [...out, p.slice(i)];
}
const example = (e, x) => raw('p', { className: 'ex' }, el('a', { href: 'reader.html#' + e.u, textContent: e.ref }), '  ', el('span', { lang: 'pi' }, ...marked(e.p, e.m, x)), el('span', { className: 'e', textContent: e.e }), e.why ? el('span', { textContent: e.why }) : null);
function undoable(text, ks, act) { const was = ks.map(answer); act(); redraw(); say(text, () => { ks.forEach((k, i) => set(k, { ok: undefined, note: undefined, choice: undefined, add: undefined, ...(was[i] ?? {}) })); redraw(); }); }
function card(c, i, x) {
  const k = 'c:' + c.id, st = cardState(c), id = 'c' + i, [rev, box, said] = review(k, id, 'Review');
  const yes = el('button', { type: 'button', id: 'ok-' + id, className: 'yes', ariaPressed: String(st === 'ok'), textContent: st === 'ok' ? '✓ Approved' : 'Approved', onclick: () => {
    if (st === 'rev') return undoable('Approved. Your note was taken back.', [k], () => set(k, { ok: true, note: '', draft: undefined }));
    set(k, { ok: st !== 'ok', note: '', draft: undefined }); redraw('ok-' + id);
  } });
  return el('div', { className: 'c' }, raw('div', { className: 'soft', textContent: c.when }), raw('div', { className: 'en', textContent: c.en }), changed(k), ...questions(k, c.q),
    c.better ? el('p', {}, el('span', { className: 'soft', textContent: 'Perhaps better:' }), ' ', raw('span', { textContent: c.better }), ' ', el('button', { type: 'button', textContent: 'Use this', onclick: () => { set(k, { ok: false, note: 'Use: ' + c.better, draft: undefined }); redraw('rev-' + id); } })) : null,
    el('div', { className: 'row' }, yes, rev, el('small', { className: 'soft', textContent: `${count(c.n, 'line')} in ${count(c.s, 'sutta')}` })), box, said,
    c.why ? el('p', { className: 'why soft' }, el('b', { textContent: 'Why:' }), ' ', raw('span', { textContent: c.why })) : null, c.except?.length ? el('p', { className: 'why soft' }, el('b', { textContent: 'Except:' }), ' ', raw('span', { textContent: c.except.join('; ') })) : null,
    ...c.ex.map(e => example(e, x)));
}
function panel() {
  const x = cur; if (!x) return $('open').replaceChildren(el('p', { className: 'soft', textContent: 'Click a word in the list.' }));
  const k = 'w:' + x.w, v = seen(), i = v.indexOf(x), now = choice(x), is = chosen(x), all = [...new Set([x.en, ...x.also, now].filter(Boolean))], [rev, box, said] = review(k, 'w', 'Note or question');
  const pick = e => { set(k, { choice: e }); redraw(); };
  const other = el('input', { id: 'other', size: 16, autocomplete: 'off', placeholder: 'another word', ariaLabel: 'Another English word' }), take = el('button', { type: 'button', textContent: 'Choose', disabled: true, onclick: () => pick(other.value.trim()) });
  other.oninput = () => take.disabled = !other.value.trim(); other.onkeydown = e => { if (e.key === 'Enter' && other.value.trim()) pick(other.value.trim()); };
  const left = x.cards.filter(c => cardState(c) === '' && !ans('c:' + c.id).draft && !asked('c:' + c.id, c.q).length);
  $('open').replaceChildren(...[
    el('div', { className: 'row' }, el('button', { type: 'button', id: 'prev', textContent: '‹ Previous', title: 'Also with the left arrow key', disabled: i <= 0, onclick: () => step(-1) }), el('button', { type: 'button', id: 'next', textContent: 'Next ›', title: 'Also with the right arrow key', disabled: i < 0 || i === v.length - 1, onclick: () => step(1) }),
      i < 0 ? null : el('small', { className: 'soft', textContent: `${i + 1} of ${v.length}` }), el('button', { type: 'button', id: 'up', textContent: '↑ The list', onclick: () => { $('finds').scrollIntoView(); chip.get(x).focus({ preventScroll: true }); } })),
    raw('h2', { textContent: x.w, lang: 'pi' }), el('p', { className: 'soft' }, el('small', { textContent: `${count(x.n, 'time')} in ${count(x.s, 'sutta')}` })),
    changed(k), el('p', { className: 'soft', textContent: is ? 'Your first choice:' : 'Not yet chosen. Click the English to be used first:' }),
    el('div', { className: 'row' }, ...all.map(e => raw('button', { type: 'button', className: 'pick', ariaPressed: String(is && e === now), textContent: e, onclick: () => pick(e) })), other, take),
    x.note ? raw('p', { className: 'soft', textContent: x.note }) : null,
    x.same.length ? el('p', {}, el('span', { className: 'soft', textContent: 'Same English as' }), ' ', ...x.same.flatMap((s, j) => [j ? ', ' : '', raw('a', { href: '#' + encodeURIComponent(s), textContent: s, lang: 'pi' })])) : '',
    el('div', { className: 'row' }, rev), box, said ?? '',
    el('div', { className: 'cards' }, el('div', { className: 'row' }, el('h3', { textContent: x.cards.length ? 'In a certain context' : 'No cards yet: the first choice is used everywhere.' }),
      left.length > 1 ? el('button', { type: 'button', id: 'every', textContent: `Approve all ${left.length}`, onclick: () => undoable(`${left.length} approved.`, left.map(c => 'c:' + c.id), () => left.forEach(c => set('c:' + c.id, { ok: true, note: '' }))) }) : null), ...x.cards.map((c, j) => card(c, j, x)))].filter(Boolean));
}

// ---- words the translator asks for
const unfolded = new Set();
function asks() {
  const L = D.ask ?? []; $('ask').hidden = !L.length;
  $('asks').replaceChildren(...L.map((a, i) => {
    const k = 'a:' + a.w, m = ans(k), [rev, box, said] = review(k, 'a' + i, 'Note or question');
    const b = (t, v) => el('button', { type: 'button', id: `a${i}-${v}`, className: v ? 'yes' : '', textContent: t, ariaPressed: String(m.add === v), onclick: () => { set(k, { add: m.add === v ? undefined : v }); redraw(`a${i}-${v}`); } });
    return el('div', { className: 'c' }, raw('div', { className: 'en' }, el('b', { textContent: a.w, lang: 'pi' }), '  ' + a.en), el('div', { className: 'row' }, b('Add to the words', true), b('Leave out', false), rev), box, said, el('details', { open: unfolded.has(k), ontoggle: e => unfolded[e.target.open ? 'add' : 'delete'](k) }, el('summary', { textContent: count(a.places.length, 'place') }), ...a.places.map(e => example(e, a))));
  }));
}

function part(p) {
  for (const b of document.querySelectorAll('[data-part]')) b.ariaPressed = String(b.dataset.part === p);
  $('words-part').hidden = p !== 'words'; $('table-part').hidden = p !== 'table';
  if (p === 'table' && !rows.size) build([{ items: TABLE }]);                                  // made when it is first opened
  high();
}

// ---- the start
for (const f of D.families) {
  const ws = el('div', { className: 'ws' });
  for (const x of f.words) { const b = raw('button', { type: 'button', onclick: () => go(x, matchMedia('(max-width: 900px)').matches) }); chip.set(x, b); ws.append(b); }
  const g = el('div', { className: 'g' }, el('h3', { textContent: f.name }), ws); groups.push([g, f.words]); $('groups').append(g);
}
$('patterns').append(...(D.learned ?? []).map(([t, s]) => {                                    // SN 12.25, 12.51: each a link into the Reader
  let book = ''; const parts = s.split(/((?:DN|MN|SN|AN) |\b\d+\.\d+\b)/).map(p => /^(DN|MN|SN|AN) $/.test(p) ? (book = p.trim().toLowerCase(), p) : book && /^\d+\.\d+$/.test(p) ? el('a', { href: `reader.html#${book}${p}`, textContent: p }) : p);
  return raw('div', {}, el('h3', { textContent: t }), ...parts);
}));
$('learned').hidden = !D.learned?.length;
for (const b of document.querySelectorAll('[data-f]')) b.onclick = () => { filter = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.ariaPressed = String(x === b)); stay = null; show(); go(cur && !chip.get(cur).hidden ? cur : seen()[0] ?? cur); };
$('q').oninput = () => { show(); panel(); };
$('q').onkeydown = e => { if (e.key === 'Enter') go(seen().sort((a, b) => first(a) - first(b))[0], true); };
addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest?.('input, textarea, select')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && cur && !$('words-part').hidden) { e.preventDefault(); step(d); } });
for (const b of document.querySelectorAll('[data-part]')) b.onclick = () => { part(b.dataset.part); try { history.replaceState(null, '', b.dataset.part === 'table' ? '#table' : '#' + encodeURIComponent(cur.w)); } catch { /* no matter */ } };
const fromHash = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch { /* not a word */ } return W.find(x => x.w === h); };
addEventListener('hashchange', () => { if (location.hash === '#table') return part('table'); const x = fromHash(); if (x) part('words'); if (x && x !== cur) { if (chip.get(x).hidden) { $('q').value = ''; document.querySelector('[data-f=all]').click(); } go(x, true); } });
function high() { document.documentElement.style.setProperty('--finds', (getComputedStyle($('finds')).position === 'sticky' ? $('finds').offsetHeight : 0) + 'px'); }
addEventListener('resize', high); document.fonts.ready.then(high); high();
const table = location.hash === '#table';
load(); asks(); go(fromHash() ?? W[0], !!fromHash());
if (table) { part('table'); history.replaceState(null, '', '#table'); }
}
