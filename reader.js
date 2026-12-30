// The Reader: find a sutta, read it, send it, a group or some of its lines to Books or to the AI page. Keys: s n N P, with or without Space before them.
import { $, FIELDS, NOTHING, S, add, build, canSet, changed, db, el, fold, hasEnglish, inPart, isOn, keep, letters, lineIds, load, loadChosen, loadEnglish, missing, nameOf, outdated, pali, put, recall, search, section, setAll, setAt, setHere,
  shape, shortId, shown, span, takeIn, tally, englishName } from './texts.js';

const T = $('text'), side = $('list');
let look = recall('view', 'side'), now = null, sel = null, from = null, last = null, turn = 0, what = [];      // the open sutta; the chosen lines [a, b]; a line number clicked first; the box ticked last
const say = (t, bad) => { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); };

// ---- the suttas
const whole = () => new Set(S.chosen.filter(s => s.a === undefined));
function toggle(b, on) {
  const these = new Set(b.all.map(s => s.id));
  S.chosen = S.chosen.filter(s => !these.has(s.id) || (!on && s.a !== undefined));      // a whole sutta takes the place of its sections
  if (on) S.chosen.push(...b.all);
  book();
}
function book() {
  keep('chosen'); marks(); counts();
}
function counts() {
  $('count').textContent = S.chosen.length ? `In the book: ${tally('chosen')}.` : 'Nothing in the book yet.';
  $('count-ai').textContent = S.ai.length ? `For the AI: ${tally('ai')}.` : 'Nothing for the AI yet.';
}
function marks() {
  const has = whole(), some = new Set(S.chosen.map(s => s.id));
  for (const i of side.querySelectorAll('input')) {
    const all = i.branch.all, n = all.reduce((k, s) => k + has.has(s), 0);
    i.checked = n === all.length;
    i.indeterminate = !i.checked && all.some(s => some.has(s.id));
  }
  for (const d of side.querySelectorAll('.leaf')) d.classList.toggle('now', d.sutta === now);
}
function box(b) {
  const i = el('input', { type: 'checkbox', ariaLabel: `Put ${b.name ?? b.ref} in the book`, title: 'Put in the book' });
  i.branch = b;
  i.onclick = e => {
    e.stopPropagation();
    if (e.shiftKey && !b.c && last) toggle({ all: S.all.slice(Math.min(last.n, b.n), Math.max(last.n, b.n) + 1) }, i.checked);      // from the box before to this one
    else toggle(b, i.checked);
    if (!b.c) last = b;
  };
  return i;
}
function leaf(s) {
  const name = el('span', { textContent: shown(s.title) }), e = englishName(s);
  if (e) name.append(el('small', { textContent: e }));
  const d = el('div', { className: 'leaf' }, box(s), el('button', { type: 'button', onclick: () => go(s) }, el('span', { className: 'ref', textContent: s.ref }), name));
  d.sutta = s;
  return d;
}
function fill(d) { if (!d.inside.firstChild) d.inside.append(...d.branch.c.map(branch)); }
function branch(b) {
  if (!b.c) return leaf(b);
  const inside = el('div'), d = el('details', {},
    el('summary', {}, box(b), el('span', { textContent: shown(b.name) }), el('span', { className: 'n', textContent: span(b.all) })), inside);
  Object.assign(d, { branch: b, inside });
  d.ontoggle = () => { if (d.open) { fill(d); marks(); } };
  return d;
}
const isOpen = () => !!side.querySelector('details[open]');      // the tree starts closed, and only one that has been opened follows the reading (user, 2026-12-26)
function drawList() {
  const q = fold($('find').value);
  if (!q) {
    const was = isOpen();
    side.replaceChildren(...S.index.map(branch));
    if (now && was) reveal();
  } else {
    const found = search(q), some = found.slice(0, 200);
    side.replaceChildren(...some.map(leaf));
    if (found.length > some.length) side.append(el('p', { className: 'none', textContent: `and ${found.length - some.length} more: type more of the name` }));
    if (!found.length) side.append(el('p', { className: 'none', textContent: 'No sutta found.' }));
  }
  marks();
}
function reveal() {                               // open the tree down to the sutta that is being read
  const way = [];
  for (let b = now.up; b; b = b.up) way.unshift(b);
  let at = side;
  for (const b of way) {
    const d = [...at.children].find(x => x.branch === b);
    if (!d) return null;
    fill(d); d.open = true; at = d.inside;
  }
  const l = [...at.children].find(x => x.sutta === now);
  l?.scrollIntoView({ block: 'nearest' });
  return l;
}
let typing;
$('find').oninput = () => { clearTimeout(typing); typing = setTimeout(drawList, 120); };
$('find').onkeydown = e => {
  if (e.key === 'Enter' || e.key === 'ArrowDown') {
    e.preventDefault(); clearTimeout(typing); drawList();
    const first = side.querySelector('.leaf button, summary');
    if (e.key === 'Enter' && fold($('find').value)) { $('find').blur(); side.querySelector('.leaf button')?.click(); T.focus({ preventScroll: true }); } else first?.focus();
  } else if (e.key === 'Escape') { $('find').value = ''; drawList(); T.focus(); }
};
side.onkeydown = e => {                           // arrows: up and down the rows, right and left open and close
  const at = e.target.closest('summary, .leaf button');
  if (!at || !e.key.startsWith('Arrow')) return;
  e.preventDefault();
  const d = at.parentElement, rows = [...side.querySelectorAll('summary, .leaf button')].filter(x => x.offsetParent), i = rows.indexOf(at);
  if (e.key === 'ArrowDown') rows[i + 1]?.focus();
  else if (e.key === 'ArrowUp') (rows[i - 1] ?? $('find')).focus();
  else if (e.key === 'ArrowRight') { if (at.tagName === 'SUMMARY') { if (d.open) rows[i + 1]?.focus(); else { fill(d); d.open = true; marks(); } } }
  else if (at.tagName === 'SUMMARY' && d.open) d.open = false;
  else d.parentElement.closest('details')?.querySelector('summary').focus();
};

// ---- the text
// a link may name a place: #mn28/144/sotaṁ = line 144 (from 0) of the file, and the words to mark there (Pali Issues)
let spot = null, seek = false;
const LETTER = '[\\p{L}\\p{M}]';
function marked(text) {
  const out = [], re = new RegExp(`(?<!${LETTER})(?:${spot.words.map(w => shown(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?!${LETTER})`, 'giu');
  let at = 0;
  if (spot.words.length) for (const m of text.matchAll(re)) { out.push(text.slice(at, m.index), el('mark', { textContent: m[0] })); at = m.index + m[0].length; }
  return [...out, text.slice(at)];
}
const go = s => { if (s) location.hash = s.id; };
const step = d => go(S.all[(now?.n ?? -1) + d]);
function empty() {                                // nothing is open until a sutta is chosen (user, 2026-12-26)
  turn++;
  T.className = ''; T.replaceChildren();
  for (const x of $('tools').querySelectorAll('button, select, input')) if (!['side-on', 'letters'].includes(x.id)) x.disabled = true;
  $('send').hidden = true; $('what').replaceChildren(); what = [];
  $('pe-p').checked = S.pe.p; $('pe-e').checked = S.pe.e;
  $('view').value = look;
  say('');
  document.title = 'Pali Reader · Pali Piṭaka Press';
}
async function show(fresh) {
  if (!now) return empty();
  const s = now, mine = ++turn;
  for (const x of $('tools').querySelectorAll(':disabled')) x.disabled = false;
  $('send').hidden = false;
  $('prev').disabled = !S.all[s.n - 1]; $('next').disabled = !S.all[s.n + 1];
  let p;
  try { p = await pali(s); } catch (e) { return say('It did not work: ' + e.message, true); }
  if (mine !== turn) return;
  const top = fresh ? null : [...T.querySelectorAll('.r')].find(r => r.getBoundingClientRect().bottom > T.getBoundingClientRect().top + 4), off = top && top.getBoundingClientRect().top - T.getBoundingClientRect().top;
  let line = null;
  const b = build(s, p, true), view = !b.eng ? 'pali' : spot && look === 'english' ? 'side' : look;
  T.className = view; T.classList.toggle('thai', letters() === 'thai');
  T.replaceChildren(el('h2', { textContent: s.title ? `${shown(s.title)}, ${s.ref}` : s.ref }), el('p', { className: 'sub', textContent: view === 'pali' ? '' : b.title || (englishName(s) ?? '') }),
    ...b.rows.map(r => {
      const no = r.id ? el('button', { type: 'button', className: 'no', tabIndex: -1, textContent: shortId(s, r.id), title: 'Choose lines: click the first number, then the last' }) : el('span');
      const here = r.i === line ? [] : [['p', 'Pāli'], ['e', 'English']].filter(([k]) => canSet(s, r.i, k) && (k === 'p' ? view !== 'english' : b.eng && view !== 'pali'));
      line = r.i;
      const row = el('div', { className: 'r' }, el('div', { className: 'sw' }, ...here.map(([k, name]) => {
          const on = isOn(s, r.i, k), c = el('button', { type: 'button', role: 'switch', ariaChecked: String(on), ariaLabel: `${name} peyyāla written out here`, title: `${name}: ${on ? 'written out; click for …' : 'as printed; click to write it out'}`, textContent: name[0] });
          c.dataset.k = k;
          c.onclick = async () => { if (S.spot?.i === r.i) S.spot = null; setAt(s, r.i, k, !on); await show(); T.querySelector(`.r[data-i="${r.i}"] .sw [data-k=${k}]`)?.focus({ preventScroll: true }); };
          return c;
        })), no, el('div', { className: 'p', lang: 'pi' }, ...(spot?.i === r.i ? marked : t => [t])(shown(r.p.replace(/[¶¦]/g, '')))), el('div', { className: 'e', textContent: r.e }));
      row.dataset.i = r.i;
      if (spot?.i === r.i) row.classList.add('spot');
      return row;
    }));
  if (fresh) T.scrollTop = 0;
  else if (top) { const r = T.querySelector(`.r[data-i="${top.dataset.i}"]`); if (r) T.scrollTop += r.getBoundingClientRect().top - T.getBoundingClientRect().top - off; }
  paint();
  if (seek) {
    seek = false;
    const at = T.querySelector('.spot mark') ?? T.querySelector('.spot');
    if (at) T.scrollTop += at.getBoundingClientRect().top - T.getBoundingClientRect().top - T.clientHeight * .3;
  }
  // what can be switched here
  const inPali = !!shape(s), inEnglish = b.rows.some(r => canSet(s, r.i, 'e')) && b.eng;
  for (const [k, can, x] of [['pe-p', inPali, S.pe.p], ['pe-e', inEnglish, S.pe.e]]) { $(k).disabled = !can; $(k).checked = can && x; $(k).indeterminate = can && Object.keys(setHere(s, k.at(-1))).length > 0; }
  $('view').disabled = !b.eng; $('view').value = view;
  const gone = missing(s)?.length ?? 0, some = Object.keys(S.site.suttas).length || S.full;
  const instead = S.source === 'full' && S.of(s) !== 'full' ? `“${nameOf.full()}” ${outdated(s) ? 'no longer fits the Pāli of this sutta' : 'has no English of this sutta'}. ${hasEnglish(s) ? 'The site’s own English is shown. ' : ''}` : '';
  say(instead + (changed(s) ? 'The Pāli has changed since this English was made. Look it over.'
    : gone && inPart(s) ? 'In English so far: only the passages written out for …pe…, and their originals.'
    : gone ? `${gone} ${gone === 1 ? 'line has' : 'lines have'} no English yet.` : some && !hasEnglish(s) ? `${nameOf.site()} has no English of this sutta yet.` : ''));
  document.title = `${s.ref} · Pali Piṭaka Press`;
}
function route() {
  const [id, line, words] = decodeURIComponent(location.hash.slice(1)).split('/'), s = S.all.find(x => x.id === id) ?? null;
  if (s === now && s && !line) return;
  now = s; sel = from = null;
  spot = s && /^\d+$/.test(line ?? '') ? { s, i: +line, words: (words ?? '').split('~').filter(Boolean) } : null;
  S.spot = spot; seek = !!spot;
  if (s && isOpen()) reveal();
  marks();
  show(true);
  if (document.activeElement !== $('find')) T.focus({ preventScroll: true });
}

// ---- choosing lines: two clicks on the numbers, or marking the text with the mouse
function paint() {
  for (const r of T.querySelectorAll('.r')) r.classList.toggle('on', !!sel && +r.dataset.i >= sel[0] && +r.dataset.i <= sel[1]);
  $('none').hidden = !sel;
  if (!now) return;
  const s = sel && section(now, ...sel), up = [];
  for (let b = now.up; b; b = b.up) up.push(b);
  what = [...(s && s.a !== undefined ? [s] : []), now, ...up];
  $('what').replaceChildren(...what.map(x => el('option', { textContent: x.c ? `All of ${x.name} (${x.all.length})` : x.a === undefined ? `The whole of ${x.ref}` : x.ref })));
}
T.onclick = e => {
  const no = e.target.closest('.no');
  if (!no) return;
  const i = +no.parentElement.dataset.i;
  if (from === null) { from = i; sel = [i, i]; } else { sel = [Math.min(from, i), Math.max(from, i)]; from = null; }
  getSelection().removeAllRanges();
  paint();
};
document.addEventListener('selectionchange', () => {
  const g = getSelection();
  if (g.isCollapsed || !g.toString().trim()) return;
  const at = n => (n.nodeType === 1 ? n : n.parentElement)?.closest('#text .r')?.dataset.i, a = at(g.anchorNode), b = at(g.focusNode);
  if (a === undefined || b === undefined) return;
  sel = [Math.min(a, b), Math.max(a, b)]; from = null;
  paint();
});
function clear() { sel = from = null; getSelection().removeAllRanges(); paint(); }
$('none').onclick = clear;
for (const [id, list] of [['add', 'chosen'], ['add-ai', 'ai']]) $(id).onclick = () => {
  const x = what[$('what').selectedIndex];
  if (x.a !== undefined && !lineIds(x).slice(x.a, x.b + 1).some(Boolean)) return say('Those lines have no Pāli.', true);
  const told = add(list, x);
  marks(); counts();
  if (sel) clear();
  say(told);
};

// ---- the bar
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('side-on').onclick = () => document.querySelector('main').classList.toggle('wide');
$('view').onchange = () => { spot = null; look = $('view').value; put('view', look); show(); };
$('letters').value = letters();
$('letters').onchange = () => { put('letters', $('letters').value); drawList(); show(); };
$('source').onchange = () => { S.source = $('source').value; put('english-choice', S.source); english(); };
$('eng-off').onclick = () => { S.source = 'site'; put('english-choice', 'site'); english(); };
for (const [id, k] of [['pe-p', 'p'], ['pe-e', 'e']]) $(id).onchange = () => { S.pe[k] = $(id).checked; put('peyyala', S.pe); S.spot = null; setAll(now, k); show(); };      // for all places, also those set one by one in this sutta
$('tools').addEventListener('click', e => { if (e.detail && e.target.closest('button')) T.focus({ preventScroll: true }); });      // so that the keys go on working

// ---- keys
const open = () => document.querySelector('main').classList.remove('wide');
const KEYS = {
  s: () => { open(); $('find').focus(); $('find').select(); },
  n: () => { open(); if ($('find').value) { $('find').value = ''; drawList(); } ((now && reveal())?.querySelector('button') ?? side.querySelector('summary'))?.focus(); },
  N: () => step(1), P: () => step(-1),
};
let leader = null;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  if (e.key === 'Shift') return;
  if (e.key === ' ' && !e.shiftKey && !e.target.closest('button, summary, input, a')) {      // Space alone still turns the page, a moment later
    e.preventDefault();
    clearTimeout(leader);
    leader = setTimeout(() => { leader = null; T.scrollTop += T.clientHeight * .85; }, 450);
    return;
  }
  if (leader) { clearTimeout(leader); leader = null; }
  if (e.key === 'Escape' && sel) return clear();
  if (KEYS[e.key]) { e.preventDefault(); KEYS[e.key](); }
});

// ---- the English: the site's own, or a full version that the reader loads here; it stays in this browser
function english() {
  $('eng-state').textContent = S.full ? `${S.source === 'full' ? 'Your own English is in use' : 'Your own English, not in use'}: ${nameOf.full()}${S.full.date ? ` (${S.full.date})` : ''}` : '';
  $('eng-off').hidden = S.source !== 'full';
  $('eng-add').textContent = S.full ? 'Load another' : 'Load a full version';
  $('eng-remove').hidden = !S.full;
  if (!S.full) S.source = 'site';
  $('source').replaceChildren(...['site', ...(S.full ? ['full'] : [])].map(k => el('option', { value: k, textContent: nameOf[k](), selected: k === S.source })));
  drawList();
  show();
}
$('eng-add').onclick = () => $('eng-file').click();
$('eng-file').onchange = async () => {
  const f = $('eng-file').files[0];
  $('eng-file').value = '';
  if (!f) return;
  const text = await f.text(), name = f.name.replace(/\.[^.]*$/, '');
  let d, told = '';
  try { d = JSON.parse(text); } catch { /* read line by line below */ }
  if (d?.['pali-press'] === 'english' && d.suttas) S.full = { name, ...d };      // PaliTexts' own file
  else {
    const { got, source, strange } = takeIn([text]);
    if (!got.size) return say(NOTHING, true);
    S.full = { name, source, date: new Date().toLocaleDateString('sv'), suttas: Object.fromEntries([...got].map(([s, lines]) => [s.id, { ...FIELDS(s), lines }])) };
    told = `Loaded: English of ${got.size} ${got.size === 1 ? 'sutta' : 'suttas'}.` + (strange ? ` ${strange} lines have numbers that no sutta here has: left out.` : '');
  }
  S.source = 'full'; put('english-choice', 'full');
  english();
  try { await db(s => s.put(S.full, 'english')); } catch { told = 'Loaded, but this browser cannot remember it for next time.'; }
  if (told) say(told);
};
$('eng-remove').onclick = async () => { S.full = null; put('english-choice', 'site'); english(); try { await db(s => s.delete('english')); } catch { /* private window: nothing was kept */ } };

// ---- start
try {
  await load();
  english(); route(); book();
  addEventListener('hashchange', route);
} catch (e) { say('The suttas could not be loaded: ' + e.message, true); }
addEventListener('pageshow', async e => { if (e.persisted) { loadChosen(); marks(); counts(); await loadEnglish(); english(); } });
addEventListener('storage', e => { if (['chosen', 'for-ai'].includes(e.key)) { loadChosen(); marks(); counts(); } });
