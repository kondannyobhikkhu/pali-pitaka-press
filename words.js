import { LIST, startList } from './forai.js';
// The word page: ONE list at a time, {name, words: [{p, g, r?: own renderings}], answers: {p: {choice, from, context, note, also, date}}, at: p,
// before?: the answers before "Set all to Pāli", unsaved?}. It lives in localStorage; what the translators say about a word is in words.json.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const FILE = 'pali-press', FIRST = 'Teaching words';
const norm = s => s.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/ṁ/g, 'ṃ');
const today = () => new Date().toLocaleDateString('sv');
let known, one, trail = [];
const L = () => one, W = () => L().words, at = () => Math.max(0, W().findIndex(w => w.p === L().at));
const blank = () => Object.create(null);

function say(text, bad) { $('said').textContent = text; $('said').classList.toggle('bad', !!bad); }
function keep() {
  try { localStorage.setItem(LIST, JSON.stringify(one)); return true; }
  catch { say('This browser cannot remember your choices. Save them to a file before you leave.', true); return false; }
}
function recall() {
  one = null;
  try {
    const old = JSON.parse(localStorage.getItem('word-lists'));      // until 2026-12-25 there could be several: the one in use is taken over
    one = JSON.parse(localStorage.getItem(LIST)) ?? old?.lists[old.cur];
    one.answers = Object.assign(blank(), one.answers);
  } catch { one = null; }
}
const fresh = name => ({ name, words: [...known.values()].map(({ p, g }) => ({ p, g })), answers: blank() });
function changed() { one.unsaved = true; keep(); }
const leave = () => !one.unsaved || !Object.keys(one.before ?? one.answers).length || confirm('Your choices are not saved to a file. Replace them?');
async function start() {                         // the site's list, if there is none here yet
  recall();
  try { one = await startList(one); one.answers = Object.assign(blank(), one.answers); } catch { one ??= fresh(FIRST); }
}
function enter(list) { one = list; trail = []; keep(); draw(); }

// ---- the renderings: grammatical forms of one English word (realize, realizing, with realization) make one row
const LEAD = /^(with|by|of|the|a|an|to|in|being|having|who|which|is|are)\s+/, END = /(ations?|itions?|ings?|ions?|ments?|ness|ity|fully|ful|ed|ly|es|s|e|y)$/;
function family(t) {
  let k = t.toLowerCase().replace(/[’']/g, '').replace(/-/g, ' '), b;
  do { b = k; k = k.replace(LEAD, ''); } while (k !== b);
  return k.split(/\s+/).map(x => { const y = /^(destiny|namely|intention)$/.test(x) ? x : x.replace(END, ''); return y.length >= 4 ? y : x; }).join(' ');
}
function renderings(w) {
  const m = new Map(), i = known.get(w.p);
  const put = (t, who, n) => {
    const k = family(t);
    if (!m.has(k)) m.set(k, { t, from: new Map(), forms: [] });
    const o = m.get(k);
    if (!o.forms.some(x => x.toLowerCase() === t.toLowerCase())) o.forms.push(t);
    if (!o.from.has(who)) o.from.set(who, n ? `${who} ×${n}` : who);
  };
  w.r?.forEach(t => put(t, 'this list'));
  if (i) { i.bb.forEach(([t, n]) => put(t, 'Bodhi', n)); i.sc.forEach(([t, n]) => put(t, 'SC', n)); i.ag.forEach(t => put(t, 'Aj. Geoff')); i.dpd.forEach(t => put(t, 'DPD')); }
  return [...m.values()];
}

// ---- one word
function row(value, text, from, forms = []) {
  const r = el('input', { type: 'radio', name: 'c', value }), t = el('span', { textContent: text });
  r.from = from;
  const others = forms.filter(x => x !== text);
  if (others.length) t.append(el('i', { textContent: '  also as: ' + others.join(', ') }));
  const c = el('input', { type: 'checkbox', name: 'also', value: value === 'KEEP' ? 'Pāli' : value });
  c.forms = forms;
  return el('div', { className: 'opt' }, el('label', {}, r, t, el('small', { textContent: from === 'keep' ? '' : from })), el('label', { className: 'also' }, c, 'also fine'));
}
function draw() {
  $('name').textContent = L().name;
  $('all-pali').textContent = L().before ? 'Bring back my choices' : 'Set all to Pāli';
  const w = W()[at()], done = W().filter(x => L().answers[x.p]).length;
  $('form').hidden = !w;
  $('count').textContent = !w ? 'No words yet: add one below.' : done === W().length ? `All ${done} done` : `${done} of ${W().length} done`;
  $('bar').max = W().length || 1; $('bar').value = done;
  let g; const out = [];
  W().forEach(x => {
    if (x.g !== g) out.push(el('h3', { textContent: g = x.g }));
    const a = L().answers[x.p], b = el('button', { type: 'button', textContent: x.p, onclick: () => go(x.p) });
    if (a) b.append(el('span', { textContent: '✓ ' + a.choice }));
    if (x === w) b.setAttribute('aria-current', 'true');
    out.push(b);
  });
  $('words').replaceChildren(...out);
  const now = $('words').querySelector('[aria-current]');
  if (now) { const box = $('words'), y = now.offsetTop - box.offsetTop; if (y < box.scrollTop || y > box.scrollTop + box.clientHeight - 40) box.scrollTop = y - box.clientHeight / 3; }
  if (w) drawWord(w);
}
function drawWord(w) {
  const a = L().answers[w.p], i = known.get(w.p), own = el('input', { id: 'own', placeholder: 'Your own word', ariaLabel: 'Your own word', autocomplete: 'off' });
  $('word').textContent = w.p;
  $('info').textContent = [w.g, i && `in ${i.n.toLocaleString('en')} lines${i.mixed ? ' (the same form is often another word or sense)' : ''}`, i?.lit && `literally “${i.lit}”`].filter(Boolean).join(' · ');
  const mine = el('input', { type: 'radio', name: 'c', value: 'OWN' });
  own.oninput = own.onfocus = () => { mine.checked = true; };
  $('opts').replaceChildren(row('KEEP', `Keep as Pāli: ${w.p}`, 'keep'),
    ...renderings(w).map(o => { const t = o.forms.find(v => v === a?.choice) ?? o.t; return row(t, t, [...o.from.values()].join(', '), o.forms); }), el('label', {}, mine, own));
  if (a) {
    const hit = [...document.getElementsByName('c')].find(r => r !== mine && (a.from === 'keep' ? r.value === 'KEEP' : r.value === a.choice && r.value !== 'KEEP'));
    (hit ?? mine).checked = true;
    if (!hit) own.value = a.choice;
  }
  for (const c of document.getElementsByName('also')) c.checked = !!a?.also.some(x => x === c.value || c.forms.includes(x));
  $('context').checked = !!a?.context; $('note').value = a?.note ?? ''; $('msg').textContent = '';
  $('examples').replaceChildren(...(i?.ex.length ? [el('h2', { textContent: 'In the texts' })] : []), ...(i?.ex ?? []).map(([ref, p, e]) => el('p', { textContent: `${p}  (${ref})` }, el('span', { textContent: e }))));
  $('back').disabled = !trail.length;
}
function go(p, back) { if (!back && W().length) trail.push(W()[at()].p); L().at = p; keep(); draw(); }
function next() {
  const ws = W(), i = at();
  for (let k = 1; k <= ws.length; k++) { const w = ws[(i + k) % ws.length]; if (!L().answers[w.p] && k < ws.length) return go(w.p); }
  draw();
  $('msg').textContent = ws.every(w => L().answers[w.p]) ? 'Every word is done. The AI page puts them to use.' : 'This is the only word left.';
}
$('form').onsubmit = e => {
  e.preventDefault();
  const r = document.querySelector('[name=c]:checked'), own = $('own').value.trim(), w = W()[at()];
  if (!r) { $('msg').textContent = 'Choose one first.'; return; }
  if (r.value === 'OWN' && !own) { $('msg').textContent = 'Write your word first.'; return; }
  const kept = r.value === 'KEEP', choice = kept ? w.p : r.value === 'OWN' ? own : r.value;
  L().answers[w.p] = { choice, from: kept ? 'keep' : r.value === 'OWN' ? 'own' : r.from, context: $('context').checked, note: $('note').value.trim(),
    also: [...document.querySelectorAll('[name=also]:checked')].map(c => c.value).filter(v => v !== choice && !(kept && v === 'Pāli')), date: today() };
  changed(); next();
};
$('skip').onclick = next;
$('back').onclick = () => { const p = trail.pop(); if (W().some(w => w.p === p)) go(p, true); else draw(); };
$('off').onclick = () => {
  const i = at(), w = W()[i];
  if (!confirm(`Take ${w.p} off this list${L().answers[w.p] ? ', with your choice for it' : ''}?`)) return;
  W().splice(i, 1); delete L().answers[w.p]; trail = trail.filter(p => p !== w.p);
  L().at = (W()[i] ?? W()[0])?.p; changed(); draw();
};
$('add').onsubmit = e => {
  e.preventDefault();
  const p = norm($('add-word').value), ws = W();
  if (!p) return;
  $('add-word').value = '';
  if (!ws.some(w => w.p === p)) {
    const g = known.get(p)?.g ?? 'Added', last = ws.findLastIndex(w => w.g === g);
    ws.splice(last < 0 ? ws.length : last + 1, 0, { p, g });
    changed();
  }
  go(p);
};

// ---- the list and files
$('reset').onclick = () => { if (leave()) { enter({ ...fresh(FIRST), cleared: true }); say('All the words, no choices made.'); } };
$('site-list').onclick = async () => {
  if (!leave()) return;
  try { const l = await startList(null, true); enter({ ...l, answers: Object.assign(blank(), l.answers), at: l.words[0].p }); say(`Loaded: ${l.name}, ${Object.keys(l.answers).length} choices.`); } catch (e) { say('The list could not be loaded: ' + e.message, true); }
};
$('all-pali').onclick = () => {                  // this list; the choices before it are kept with it, for the way back
  const l = L();
  if (l.before) { l.answers = Object.assign(blank(), l.before); delete l.before; say('Your choices are back.'); }
  else {
    l.before = l.answers;
    l.answers = Object.assign(blank(), Object.fromEntries(l.words.map(w => [w.p, { choice: w.p, from: 'keep', context: false, note: '', also: [], date: today() }])));
    say('Every word is set to its Pāli. The same button brings your choices back.');
  }
  keep(); draw();
};
function download(text, ending, type) {
  const url = URL.createObjectURL(new Blob([text], { type })), name = L().name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'words';
  el('a', { href: url, download: `${name}${ending}` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const file = answers => JSON.stringify({ [FILE]: 'words', name: L().name, date: today(), words: W(), ...(answers && { answers }) }, null, 1);
$('save').onclick = () => { download(file(L().answers), '.json', 'application/json'); if (!one.before) { delete one.unsaved; keep(); } };
$('save-words').onclick = () => download(file(), '-words-only.json', 'application/json');
const text = x => typeof x === 'string' ? x.trim().slice(0, 500) : '';
function readAnswers(d, words) {
  const out = blank(); let left = 0;
  for (const [k, a] of Object.entries(d ?? {})) {
    const p = norm(k), choice = text(a?.choice);
    if (!choice) continue;
    if (!words.has(p)) { left++; continue; }
    out[p] = { choice, from: text(a.from) || 'own', context: !!a.context, note: text(a.note), also: Array.isArray(a.also) ? a.also.map(text).filter(Boolean) : [], date: text(a.date) };
  }
  return [out, left];
}
// A file saved here; or the answers alone ({"<pāli>": {"choice": ...}}); or plain text: a word on each line, "## Group", "word | rendering / rendering"
function parse(s, name) {
  let d;
  try { d = JSON.parse(s); } catch { /* plain text */ }
  const words = new Map(), put = (p, g, r) => { p = norm(p); if (p && p.length <= 80 && !words.has(p)) words.set(p, { p, g: g || known.get(p)?.g || 'Words', ...(r?.length && { r }) }); };
  if (d === undefined) {
    if (/[<{\0]/.test(s)) return null;
    let g = '';
    for (const line of s.split(/\r?\n/)) {
      if (line.startsWith('## ')) g = line.slice(3).trim();
      else if (!line.startsWith('#')) { const [p, ...r] = line.split('|'); put(p, g, [...new Set(r.flatMap(x => x.split(' / ')).map(text).filter(Boolean))]); }
    }
    return words.size ? [{ name, words: [...words.values()], answers: blank() }, 0] : null;
  }
  if (d?.[FILE] === 'words' && Array.isArray(d.words)) {
    for (const w of d.words) if (typeof w?.p === 'string') put(w.p, text(w.g), Array.isArray(w.r) ? w.r.map(text).filter(Boolean) : []);
    const [answers, left] = readAnswers(d.answers, words);
    return words.size ? [{ name, words: [...words.values()], answers }, left] : null;
  }
  if (!d || typeof d !== 'object' || Array.isArray(d) || d[FILE]) return null;
  const list = fresh(name), [answers, left] = readAnswers(d, new Set(list.words.map(w => w.p)));
  return Object.keys(answers).length ? [{ ...list, answers }, left] : null;
}
$('load').onclick = () => { if (leave()) $('file').click(); };
$('file').onchange = async () => {
  const f = $('file').files[0];
  $('file').value = '';
  if (!f) return;
  const got = parse(await f.text(), f.name.replace(/\.[^.]*$/, ''));
  if (!got) return say('That is not a word list: it must be a file saved here, or plain text with one Pāli word on each line.', true);
  const [list, left] = got, n = Object.keys(list.answers).length;
  say(`Loaded: ${list.words.length} ${list.words.length === 1 ? 'word' : 'words'}, ${n} ${n === 1 ? 'choice' : 'choices'}.` + (left ? ` ${left} more in the file are for words not on the list, so they were left out.` : ''));
  list.at = list.words.find(w => !list.answers[w.p])?.p;
  enter(list);
};

// ---- start
known = new Map((await fetch('words.json', { cache: 'no-cache' }).then(r => r.json())).map(w => [w.p, w]));
await start();
if (!W().some(w => w.p === L().at)) L().at = W().find(w => !L().answers[w.p])?.p;
draw();
addEventListener('storage', e => { if (e.key === LIST && e.newValue) { recall(); trail = []; draw(); } });    // changed in another tab
