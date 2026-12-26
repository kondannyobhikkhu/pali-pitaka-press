// The cover (Books page): boxes of text, each {t: text of one or more lines, size: large | medium | small, style: normal | bold | italic | both}.
// Filled in from the book, and following it, until something is changed by hand; "Auto" fills them in again. Kept in localStorage `cover`; null = automatic.
import { $, el, put, recall, span, titleOf, units } from './texts.js';

const SIZES = { large: 'Large', medium: 'Medium', small: 'Small' }, STYLES = { normal: 'Normal', bold: 'Bold', italic: 'Italic', both: 'Bold italic' };
const line = (t, size, style = 'normal') => ({ t, size, style });
let mine = null, both = true;
const good = r => Array.isArray(r) && r.every(x => typeof x?.t === 'string' && SIZES[x.size] && STYLES[x.style]);

function auto() {
  const us = units(), name = u => u.c ? u.name : u.title, ref = u => span(u.all);
  if (!us.length) return [];
  if (us.length === 1) {
    const u = us[0], e = both && !u.c ? titleOf(u) : '';
    return [line(name(u) || ref(u), 'large', 'bold'), ...(e ? [line(e, 'medium', 'italic')] : []), ...(name(u) ? [line(ref(u), 'small')] : [])];
  }
  if (us.length <= 6) return us.flatMap(u => name(u) ? [line(name(u), 'medium', 'bold'), line(ref(u), 'small')] : [line(ref(u), 'medium', 'bold')]);
  return [line('Suttas', 'large', 'bold'), line(us.length <= 20 ? us.map(u => [name(u), ref(u)].filter(Boolean).join(', ')).join('\n') : us.map(ref).join(', '), 'small')];
}
export const cover = () => (mine ?? auto()).filter(r => r.t.trim());
/** The first line, if the cover was written by hand: a name for the file. */
export const coverName = () => mine ? cover()[0]?.t.trim().split('\n')[0] ?? '' : '';

function keep() { put('cover', mine); state(); }
function state() {                                // the cover as plain text; its boxes are under "Change the cover"
  const rows = cover();
  $('cover-text').replaceChildren(...rows.map(r => el('p', { className: `${r.size} ${r.style}`, textContent: r.t.trim() })));
  $('cover-edit').hidden = !rows.length && !mine && !units().length;
  $('cover-auto').disabled = !mine; $('cover-state').textContent = mine ? 'Changed by hand, so it no longer follows the book. “Auto” fills it in again from the book.' : '';
}
export function drawCover(withEnglish = both) {
  both = withEnglish;
  const rows = mine ?? auto(), own = () => { mine ??= rows; };         // the first change makes it one's own
  const change = f => () => { own(); f(); keep(); drawCover(); };
  $('cover').replaceChildren(...rows.map((r, i) => {
    const box = el('textarea', { value: r.t, rows: r.t.split('\n').length, className: `${r.size} ${r.style}`, ariaLabel: `Cover, box ${i + 1}` });
    box.oninput = () => { own(); r.t = box.value; box.rows = r.t.split('\n').length; keep(); };
    const pick = (k, all, label) => {
      const s = el('select', { ariaLabel: `${label} of box ${i + 1}` }, ...Object.entries(all).map(([v, t]) => el('option', { value: v, textContent: t, selected: r[k] === v })));
      s.onchange = () => { own(); r[k] = s.value; box.className = `${r.size} ${r.style}`; keep(); };
      return s;
    };
    const button = (sign, label, off, f) => el('button', { type: 'button', textContent: sign, title: label, ariaLabel: `${label}: box ${i + 1}`, disabled: off, onclick: change(f) });
    const move = d => () => { [rows[i], rows[i + d]] = [rows[i + d], rows[i]]; };
    return el('div', { className: 'line' }, box, el('div', {}, pick('size', SIZES, 'Size'), pick('style', STYLES, 'Style'),
      button('↑', 'Up', !i, move(-1)), button('↓', 'Down', i === rows.length - 1, move(1)), button('×', 'Take out', false, () => rows.splice(i, 1))));
  }));
  state();
}
$('cover-add').onclick = () => { mine ??= auto(); mine.push(line('', 'small')); keep(); drawCover(); $('cover').querySelector('.line:last-child textarea').focus(); };
$('cover-auto').onclick = () => { mine = null; keep(); drawCover(); };
const old = recall('cover', null);
if (good(old)) mine = old;
