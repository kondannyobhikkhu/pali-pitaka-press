// Review, only at reader.html?review: beside each place where the Pāli is written out, a mark (right, wrong) and a note. Nothing here changes any Pāli: the notes
// stay in this browser (localStorage `review`) until they are saved as one file, to be sent by hand. To take this out: delete this file and its two lines in reader.js.
import { $, S, el, lineIds, pali, put, recall, save, shape, shortId } from './texts.js';

const ON = new URLSearchParams(location.search).has('review');
let all = recall('review', {});                   // {uid: {line: {ok: true | false | null, note}}}
const words = (p, i) => p.put[i].flatMap(r => typeof r === 'string' ? [r] : p.blocks[r.b]).join(' / ').replace(/[¶¦]/g, '');
const count = s => Object.keys(all[s.id] ?? {}).length;

let bar;
function draw(s) {
  bar.replaceChildren(el('b', { textContent: 'Review' }), el('span', { textContent: `${s.ref}: ${count(s)} of ${Object.keys(shape(s) ?? {}).length} places marked` }),
    el('button', { type: 'button', textContent: 'Save my review', disabled: !Object.keys(all).length, onclick: file }));
}
export function review(s, p, box) {
  if (!ON) return;
  if (!bar) { bar = el('div', { id: 'review' }); $('status').before(bar); }
  draw(s);
  for (const i of Object.keys(p.put ?? {})) {
    const last = [...box.querySelectorAll(`.r[data-i="${i}"]`)].at(-1);
    if (!last) continue;
    const mine = () => all[s.id]?.[i], note = el('input', { placeholder: 'Note', ariaLabel: 'Note', value: mine()?.note ?? '' });
    const set = x => {
      const of = all[s.id] ??= {};
      if (x.ok !== null || x.note) of[i] = x; else delete of[i];
      if (!Object.keys(of).length) delete all[s.id];
      put('review', all); paint(); draw(s);
    };
    const mark = (ok, text) => el('button', { type: 'button', textContent: text, onclick: () => set({ ok: mine()?.ok === ok ? null : ok, note: note.value.trim() }) });
    const yes = mark(true, 'Right'), no = mark(false, 'Wrong');
    const paint = () => { yes.ariaPressed = String(mine()?.ok === true); no.ariaPressed = String(mine()?.ok === false); };
    note.oninput = () => set({ ok: mine()?.ok ?? null, note: note.value.trim() });
    paint();
    last.after(el('div', { className: 'mark' }, yes, no, note));
  }
}
async function file() {
  const out = [];
  for (const [uid, marks] of Object.entries(all)) {
    const s = S.all.find(x => x.id === uid), p = s && await pali(s), ids = s && lineIds(s);
    for (const [i, { ok, note }] of Object.entries(marks)) if (p?.put?.[i]) out.push({ place: `${s.ref}:${ids[i] ? shortId(s, ids[i]) : '?'}`, line: +i + 1, mark: ok === null ? 'note only' : ok ? 'right' : 'wrong', note, printed: p.lines[i].replace(/[¶¦]/g, ''), written: words(p, i) });
  }
  save(JSON.stringify({ 'pali-press': 'review', date: new Date().toLocaleDateString('sv'), places: out }, null, 1) + '\n', 'my-review.json', 'application/json');
}
