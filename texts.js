// The texts, their English and what is chosen: used by the Reader (reader.js), Books (app.js) and the AI page (ai.js).
import { answer, numbers } from './forai.js';
import { toThai } from './thai.js';

export const $ = id => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '');

// index: the tree; all: every sutta in canon order; ids: ids.json; chosen: the list for the book; ai: the list for the AI;
// The English: site = this site's own, {source, suttas: {uid: {title, key, rkey?, lines: once its part is loaded}}}; full = a full version loaded in the Reader,
// {name, source?, suttas: {uid: {key, rkey?, lines}}}; own = translations loaded in Books, {uid: {name, source?, key, rkey?, lines}}. lines: by number, {"mn1:1.1": text};
// in the file of PaliTexts (english.json) a list facing the Pāli, with put, blocks, face, title, source. S.want(s): the one chosen, site | full | own | no; S.of(s): the one it has.
// The site's own, as last published, is what everybody gets; a person's own goes before it only where they chose that, and only where it fits the Pāli (user, 2026-12-29).
// source: the Reader's choice, site | full; pe: is the peyyāla written out, in the Pāli (p) and in the English (e);
// at: the places set one by one in the Reader, {uid: {key, p: {line: true | false}, e: {...}}}
export const S = { index: [], all: [], site: { suttas: {} }, full: null, own: {}, ids: {}, chosen: [], ai: [], source: 'site', want: () => S.source, of: s => best(s, S.want(s)), pe: { p: true, e: true }, at: {} };
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
export const recall = get;
/** The Pāli in the letters chosen in the Reader, roman or Thai; at first those of the pages' language. Only for show there: lists, books and files stay roman. */
export const letters = () => { const l = get('letters', null); return l === 'thai' || l === 'roman' ? l : globalThis.TH ? 'thai' : 'roman'; };
export const shown = t => letters() === 'thai' && !/[fwxqz]/i.test(t ?? '') ? toThai(t ?? '') : t;

// ---- kept in this browser only (IndexedDB), never sent anywhere
export const db = fn => new Promise((ok, no) => {
  const open = indexedDB.open('pali-press', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = () => no(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction('files', 'readwrite'), r = fn(tx.objectStore('files'));
    tx.oncomplete = () => { open.result.close(); ok(r.result); };
    tx.onerror = () => { open.result.close(); no(tx.error); };
  };
});

// ---- the tree. A branch: {name, c: children, all: its suttas, up}; a leaf: {id, ref, title, key, part, ok, open, n: its place, all: [itself], up}
function plant(b, up) {
  b.up = up;
  if (!b.c) { b.n = S.all.push(b) - 1; b.all = [b]; return b.all; }
  return b.all = b.c.flatMap(k => plant(k, b));
}
export async function load() {
  const json = f => fetch(f, { cache: 'no-cache' }).then(r => r.json());
  const [index, ids] = await Promise.all([json('suttas/index.json'), json('ids.json'), loadEnglish()]);
  Object.assign(S, { index, ids, pe: { ...S.pe, ...get('peyyala', {}) } });
  index.forEach(b => plant(b, null));
  loadChosen();
}
export async function loadEnglish() {
  let site, some, names_;
  [S.full, S.own, site, some, names_] = await Promise.all([db(s => s.get('english')).catch(() => null), db(s => s.get('own')).catch(() => null),
    ...['english/index', 'english-part/index', 'english-part/names'].map(f => fetch(`${f}.json`, { cache: 'no-cache' }).then(r => r.json()).catch(() => null))]);
  S.full ??= null; S.own ??= {}; S.source = S.full && get('english-choice', 'site') === 'full' ? 'full' : 'site';      // (`source`, the key before 2026-12-29, was set by loading a file and never looked at again: not read any more)
  S.names = names_ ?? {};
  if (site) S.site = { ...site, suttas: { ...Object.fromEntries(Object.entries(some?.suttas ?? {}).map(([u, x]) => [u, { ...x, some: true }])), ...site.suttas } };      // `some`: English of single passages only
}
const loaded = new Map();                         // the Pāli and the site's English, by part of the canon, fetched once
function part(p, folder = 'suttas') {
  p = `${folder}/${p}.json`;
  if (!loaded.has(p)) loaded.set(p, fetch(p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`could not load ${p}`); return r.json(); })
    .catch(e => { loaded.delete(p); throw e; }));
  return loaded.get(p);
}
/** The Pāli of a sutta; with it the site's English, where there is one. */
export async function pali(s) {
  const e = S.site.suttas[s.id], [all, eng] = await Promise.all([part(s.part), e && !e.lines ? part(s.part, e.some ? 'english-part' : 'english') : null]), p = all[s.id];
  if (eng) e.lines = eng[s.id];
  if (p?.key !== s.key || S.ids[s.id]?.[0] !== s.key || (p.rkey ?? null) !== (S.ids[s.id][2] ?? null)) throw new Error('the site has just been updated: reload the page');
  return p;
}

// "mn 22", "sn12.1" (also inside a range such as SN 12.72-81), "sn 12", "thag 1.1", "mil 3.1.16", "bu pj 1", "pli-tv-kd1", else any part of the names
const SAME = { khp: 'kp', j: 'ja' };              // other short names in use
let places_ = null;                               // book -> [[sutta, its numbers, last of a range]], by the letters of its number here (Tha Ap 12) and of its id (pli-tv-bu-vb-pj1)
function byNumber() {
  if (places_) return places_;
  places_ = new Map();
  for (const s of S.all) {
    const r = /^([a-z-]+?)(\d+(?:\.\d+)*)(?:-(\d+))?$/.exec(s.id), short = /^[A-Za-z ]+?(?=\s*\d)/.exec(s.ref)?.[0];
    if (r) for (const book of new Set([r[1].replaceAll('-', ''), fold(short ?? '')])) {
      if (!places_.has(book)) places_.set(book, []);
      places_.get(book).push([s, r[2].split('.').map(Number), +(r[3] ?? 0)]);
    }
  }
  return places_;
}
export function search(q) {
  const m = /^([a-z-]+?)(\d+(?:\.\d+)*)$/.exec(q), book = m?.[1].replaceAll('-', ''), there = m && byNumber().get(SAME[book] ?? book);
  if (!there && /[\u0e01-\u0e5b]/.test(q)) return S.all.filter(s => fold(toThai(s.title ?? '')).includes(q));      // typed in Thai letters
  if (!there) return S.all.filter(s => s.id === q || fold(s.ref + ' ' + s.title + ' ' + (englishName(s) ?? '')).includes(q));
  const want = m[2].split('.').map(Number);
  return there.filter(([, has, last]) => want.length <= has.length && want.every((n, i) => n === has[i] || (i === has.length - 1 && n > has[i] && n <= last))).map(x => x[0]);
}

// ---- lines and their numbers. A line = one line of the user's files, as printed. Written out, it may become several rows
const known = new Map();
export function lineIds(s) {                      // SC's number of each line, null where there is no Pāli
  if (!known.has(s.id)) known.set(s.id, numbers(s.id, S.ids[s.id][1]));
  return known.get(s.id);
}
export const shape = s => S.ids[s.id]?.[3];
// ---- peyyāla written out or as printed, for each place: as set there, else as the switch for all; the file's `short` lines (long, tiresome repeats) only when opened
const places = (s, k) => k === 'e' && facing(s) ? (fits(entry(s), s) ? entry(s).put : undefined) : shape(s);
export const canSet = (s, i, k) => !!places(s, k)?.[i];
export const setHere = (s, k) => S.at[s.id]?.key === s.key ? S.at[s.id][k] : {};
export const isOn = (s, i, k) => (k === 'p' && S.spot?.s === s && S.spot.i === i) || (setHere(s, k)[i] ?? (S.pe[k] && !(k === 'e' && facing(s) ? entry(s).short : S.ids[s.id]?.[5])?.includes(i)));      // S.spot: the place a link names is written out, but not remembered so
export const isSet = s => ['p', 'e'].flatMap(k => Object.keys(setHere(s, k)).filter(i => (S.of(s) !== 'no' || k === 'p') && (s.a === undefined || (+i >= s.a && +i <= s.b)))).length;
export function setAt(s, i, k, on) {
  const x = S.at[s.id]?.key === s.key ? S.at[s.id] : { key: s.key, p: {}, e: {} };
  S.at[s.id] = x;
  delete x[k][i];
  if (isOn(s, i, k) !== on) x[k][i] = on;
  tidy(s);
}
export function setAll(s, k) { if (S.at[s.id]) { S.at[s.id][k] = {}; tidy(s); } }
function tidy(s) { const x = S.at[s.id]; if (![x.p, x.e].some(y => Object.keys(y).length)) delete S.at[s.id]; put('peyyala-at', S.at); }

/** The numbers of the rows of line i: [mn1:5.1], or written out [mn1:5.1F1, mn1:R1.1, mn1:R2.1]. For the AI's file only, never shown to a reader. */
function names(s, i, on) {
  const base = lineIds(s)[i], rows = shape(s)?.[i];
  if (!rows || !base) return [base];
  if (!on) return [rows.at(-1) === -1 ? null : base];
  let f = 0;
  return rows.filter(b => b >= 0).flatMap(b => b ? Array.from({ length: S.ids[s.id][4][b] }, (_, k) => `${s.id}:R${b}.${k + 1}`) : [`${base}F${++f}`]);
}
const lines = s => { const a = s.a ?? 0, b = s.b ?? lineIds(s).length - 1; return Array.from({ length: b - a + 1 }, (_, k) => a + k); };
export const shortId = (s, id) => id?.startsWith(s.id + ':') ? id.slice(s.id.length + 1) : (id ?? '').replace(/^pli-tv-b[iu]-vb-/, '');      // several rules in one text (Bu As 1-7): as1:1.1

// ---- a section: a sutta from line a to line b
export function section(s, a, b) {
  const n = lineIds(s);
  s = S.all[s.n];
  if (a <= 0 && b >= n.length - 1) return s;
  const x = n.slice(a, b + 1).filter(Boolean), one = shortId(s, x[0]), two = shortId(s, x.at(-1)), it = Object.create(s);
  Object.assign(it, { a, b, all: [it], ref: `${s.ref}:${one}${two === one ? '' : '–' + two}` });
  return it;
}
export const same = (x, y) => x.id === y.id && x.a === y.a && x.b === y.b;
// ---- the two lists, for the book and for the AI, each kept in this browser
const KEY = { chosen: 'chosen', ai: 'for-ai' };
export function keep(list) {
  put(KEY[list], S[list].map(s => s.a === undefined ? s.id : { id: s.id, a: s.a, b: s.b, key: s.key, from: lineIds(s)[s.a], to: lineIds(s)[s.b] }));
}
export function loadChosen() {
  S.at = get('peyyala-at', {});
  for (const l in KEY) S[l] = read(KEY[l]);
}
function read(name) {
  const by = new Map(S.all.map(s => [s.id, s]));
  return get(name, []).flatMap(x => {
    const s = by.get(x.id ?? x);
    if (!s) return [];
    if (!x.id) return [s];
    const n = lineIds(s), [a, b] = x.key === s.key ? [x.a, x.b] : [n.indexOf(x.from), n.indexOf(x.to)];      // the text has changed: found again by its numbers
    return a < 0 || b < a ? [] : [section(s, a, b)];
  });
}

/** Put suttas or a section into a list. Says what came of it. */
export function add(list, x) {
  const l = S[list], where = list === 'ai' ? 'in the list for the AI' : 'in the book', name = x.c ? `${x.name}, ${span(x.all)},` : x.ref;
  if (x.a !== undefined ? l.some(y => same(x, y)) : x.all.every(s => l.includes(s))) return `${name} is already ${where}.`;
  if (x.a !== undefined) l.push(x);
  else { const these = new Set(x.all.map(s => s.id)); S[list] = [...l.filter(s => !these.has(s.id)), ...x.all]; }      // a whole sutta takes the place of its sections
  keep(list);
  return `${name} is ${where}.` + (x.a !== undefined && l.includes(S.all[x.n]) ? ` The whole of ${S.all[x.n].ref} is there too.` : '');
}
export function tally(list) {
  const n = S[list].filter(s => s.a === undefined).length, k = S[list].length - n, some = (x, w) => x ? [`${x} ${w}${x === 1 ? '' : 's'}`] : [];
  return [...some(n, 'sutta'), ...some(k, 'section')].join(' and ');
}

// ---- the names of what is chosen: a complete group that stands together is one unit
export const span = u => u.length === 1 ? u[0].ref : `${u[0].ref} to ${u.at(-1).ref}`;
export function units(c = S.chosen) {
  const out = [];
  for (let i = 0; i < c.length;) {
    let u = c[i];
    if (u.a === undefined) for (let b = u.up; b; b = b.up) if (b.all[0] === c[i] && b.all.every((s, k) => c[i + k] === s)) u = b;
    out.push(u);
    i += u.all.length;
  }
  return out;
}

// ---- the English
const fits = (e, s) => !!e && e.key === s.key && (e.rkey ?? null) === (S.ids[s.id]?.[2] ?? null);
export const FROM = { site: s => S.site.suttas[s.id], full: s => S.full?.suttas[s.id], own: s => S.own[s.id] };
// a file that faces the Pāli line by line fits only the Pāli it was made for; one that goes by numbers also a changed one, as long as no number is wanting
const whole = new WeakMap();
function complete(s, e) {
  const k = `${s.a}-${s.b}`, got = whole.get(e) ?? new Map();
  if (!got.has(k)) got.set(k, lines(s).every(i => (shape(s)?.[i] ? [false, true] : [false]).every(on => names(s, i, on).every(x => !x || e.lines[x]))));
  whole.set(e, got);
  return got.get(k);
}
export const usable = (s, k) => { const e = FROM[k]?.(s); return !!e && (k === 'site' || fits(e, s) || (!Array.isArray(e.lines) && complete(s, e))); };
const best = (s, k) => k === 'no' ? 'no' : k !== 'site' && usable(s, k) ? k : FROM.site(s) ? 'site' : 'no';
const entry = s => FROM[S.of(s)]?.(s);
const facing = s => Array.isArray(entry(s)?.lines);      // PaliTexts' own file: line for line, not by number
export const hasEnglish = s => !!entry(s);
export const inPart = s => !!entry(s)?.some;      // the site has English only of the passages written out, and of their originals
export const outdated = s => { const k = S.want(s); return k !== 'site' && k !== 'no' && !!FROM[k](s) && !usable(s, k); };      // the person's own was chosen, but no longer fits: the site's is used
export const changed = s => hasEnglish(s) && !facing(s) && !fits(entry(s), s);
export const englishName = s => titleOf(s) ?? S.names?.[s.id];      // for finding one's way: also of suttas not yet in English
export const titleOf = s => entry(s)?.title ?? entry(s)?.lines?.[`${s.id}:0.1`];
export const nameOf = { site: () => 'Pali Piṭaka Press', full: () => S.full?.source || S.full?.name || 'My full version', own: s => S.own[s.id]?.source || S.own[s.id]?.name || 'My translation' };
/** The numbers for which the English is wanting, as the peyyāla now stands. Null: no English, or none that goes by numbers. */
export function missing(s) {
  const e = entry(s);
  if (!e || facing(s)) return null;
  return e.lines ? [...new Set(lines(s).flatMap(i => names(s, i, isOn(s, i, 'e'))))].filter(i => i && !e.lines[i]) : [];      // the site's is only put there complete
}
/** Read files of numbered English, as an AI gives them: {got: Map(sutta -> {number: text}), source, strange: how many numbers no sutta has} */
export function takeIn(texts) {
  const at = allNames(), got = new Map();
  let strange = 0, source = '';
  for (const t of texts) {
    const a = answer(t);
    source ||= a.source;
    for (const [i, v] of a.lines) {
      const s = at.get(i);
      if (!s) { strange++; continue; }
      if (!v) continue;
      if (!got.has(s)) got.set(s, {});
      got.get(s)[i] = v;
    }
  }
  return { got, source, strange };
}
export const NOTHING = 'No English was found there. Each line must begin with its number, like "mn1:1.1": "Thus have I heard."';
/** Every number an answer may use, over all suttas: Map(number -> sutta) */
export function allNames() {
  const at = new Map();
  for (const s of S.all) for (const i of lines(s)) for (const on of shape(s)?.[i] ? [false, true] : [false]) for (const x of names(s, i, on)) if (x) at.set(x, s);
  for (const s of S.all) at.set(`${s.id}:0.1`, s);
  return at;
}
export const FIELDS = s => ({ key: s.key, ...(S.ids[s.id][2] ? { rkey: S.ids[s.id][2] } : {}) });

const rows = (x, i, on) => on && x.put?.[i] ? x.put[i].flatMap(r => typeof r === 'string' ? [r] : x.blocks[r.b]) : [x.lines[i]];

/** The short text of a place whose missing words nothing marks (VRI often leaves words out without its …pe…): with “…” where they are missing. Only for show; the stored text stays. */
export function marked(short, full, where) {
  if (/…|\.\.\.|(^|\s)pe\./.test(short)) return short;
  const sign = short.match(/^[¶¦]*/)[0], a = short.slice(sign.length).split(/\s+/).filter(Boolean), b = full.split(/\s+/).filter(Boolean);
  if (b.length <= a.length) return short;
  const same = (x, y) => { const f = t => t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, ''); return f(x) === f(y); };
  let k = 0, z = 0;
  while (z < a.length && same(a.at(-1 - z), b.at(-1 - z))) z++;
  while (k < a.length - z && same(a[k], b[k])) k++;
  const at = k + z === a.length ? k : (where ?? (k > z ? 1 : 0)) ? a.length : 0;            // reworded: at the end where more of the beginning is the same, else at the start
  return sign + [...a.slice(0, at), '…', ...a.slice(at)].join(' ');
}
/** The rows of a sutta or section as they are to be read or printed: {title, source, eng: is there English, rows: [{i: line, id: number at its first row, p, e}]}
 *  partial: English by numbers also where lines are still wanting (the Reader); else a sutta that is not complete has none */
export function build(s, p, partial) {
  const f = entry(s), l = f?.lines;
  let e = null;
  if (facing(s)) { if (fits(f, s)) e = { title: f.title, source: f.source, face: f.face, at: (i, on) => rows(f, i, on) }; }
  else if (l && (partial || !missing(s).length)) {
    const source = { site: () => S.site.source, full: () => S.full.source, own: () => f.source }[S.of(s)]();
    e = { title: titleOf(s) ?? '', source: source ? `English: ${source.replace(/^English: /, '')}` : 'English: made with an AI from the reader’s own word choices.', at: (i, on) => names(s, i, on).map(x => l[x] ?? '') };
  }
  const out = [];
  for (const i of lines(s)) {
    const on = isOn(s, i, 'p'), P = rows(p, i, on), E = e ? e.at(i, isOn(s, i, 'e')) : [], face = on && isOn(s, i, 'e') && e?.face?.[i];
    if (!on && canSet(s, i, 'p')) P[0] = marked(P[0] ?? '', rows(p, i, true).join(' '));
    if (e && !isOn(s, i, 'e') && canSet(s, i, 'e') && (E[0] || !p.lines[i])) E[0] = marked(E[0] ?? '', e.at(i, true).join(' '), P[0]?.startsWith('…') || P[0]?.startsWith('¶…') ? 0 : undefined);
    const got = P.map(x => ({ i, p: x, e: '' }));
    E.forEach((x, k) => {
      const at = face ? face[k] : k;
      if (!got[at]) got[at] = { i, p: '', e: x }; else got[at].e += (got[at].e && x ? ' ' : '') + x;
    });
    const seen = got.filter(r => r.p || r.e);
    if (seen.length) seen[0].id = lineIds(s)[i];
    out.push(...seen);
  }
  return { title: e?.title ?? '', source: e?.source ?? '', eng: !!e, rows: out };
}
/** What the AI is given of a sutta or section: [[number, Pāli]]. A line with peyyāla comes twice, short (as printed) and in full, so that its English serves both. */
export function forAI(s, p) {
  return lines(s).flatMap(i => {
    const short = names(s, i, false)[0], all = shape(s)?.[i] ? names(s, i, true).map((x, k) => [x, rows(p, i, true)[k]]) : [];
    return [...(short ? [[short, p.lines[i]]] : []), ...all];
  });
}
export function save(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
