// The page progress.html: how much of the Pāli has English, whole and book by book. Data: progress_data.js (bin/data_report.py), only what is published.
(() => {
const D = DATA, $ = id => document.getElementById(id), fmt = n => n.toLocaleString('en'), sum = (L, i) => L.reduce((a, b) => a + b[i], 0);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const pct = (a, b) => `${(100 * a / b).toFixed(1)}%`;
// a bar of stretches, each between "none" and "full"; a little English must be seen, so the scale is not straight
function bar(cells, label, width) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), set = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); return e; };
  set(s, { class: 'b', viewBox: `0 0 ${cells.length} 1`, preserveAspectRatio: 'none', role: 'img', 'aria-label': label, 'shape-rendering': 'crispEdges' });
  if (width) s.style.width = width;
  for (let i = 0; i < cells.length;) {                              // stretches alike and side by side are one piece
    let j = i; while (j < cells.length && cells[j] === cells[i]) j++;
    const r = set(document.createElementNS('http://www.w3.org/2000/svg', 'rect'), { x: i, y: 0, width: j - i, height: 1 });
    r.style.fill = `color-mix(in oklab, var(--full) ${Math.round(100 * (cells[i] / 100) ** .7)}%, var(--none))`;
    s.append(r); i = j;
  }
  return s;
}
const words = sum(D.books, 3), said = sum(D.books, 4), big = Math.max(...D.books.map(b => b[3]));
$('total').append(el('b', { textContent: pct(said, words) }), el('span', { textContent: `${fmt(said)} of ${fmt(words)} words of Pāli` }));
$('all').append(bar(D.all, `Everything: ${pct(said, words)}`));
$('left').textContent = `Still to translate: ${fmt(D.left)} words. That is less than the grey in the bar, because a line that returns is translated once.`;
for (const [name, a, b] of D.checked ?? []) {      // what a person has approved: [name, approved, of how many] (bin/checked.py)
  $('checked').hidden = false;
  $('rows').append(el('div', { className: 'bk' }, el('span', { textContent: name }), bar([...Array(100).keys()].map(i => i < Math.round(100 * a / b) ? 100 : 0), `${name}: ${pct(a, b)}`, '100%'), el('span', { textContent: pct(a, b) }), el('span', { textContent: `${fmt(a)} of ${fmt(b)}` })));
}
const sets = [];
for (const b of D.books) { if (b[0]) sets.push([b[0], []]); sets.at(-1)[1].push(b); }
for (const [name, L] of sets) {
  $('books').append(el('div', { className: 'set' }, el('h3', { textContent: name }), el('small', { textContent: `${pct(sum(L, 4), sum(L, 3))} of ${fmt(sum(L, 3))} words` })));
  for (const [, title, , w, d, on, cells] of L)
    $('books').append(el('div', { className: 'bk' }, el('span', { textContent: title + (on ? '' : ' *') }), bar(cells, `${title}: ${pct(d, w)}`, `${Math.max(.5, 100 * w / big)}%`), el('span', { textContent: pct(d, w) }), el('span', { textContent: `${fmt(d)} of ${fmt(w)}` })));
}
const day = new Date(D.made + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
$('note').textContent = `* Not in the Reader yet. The few translated lines there are lines that also stand in the Nikāyas. Words are counted with the repeated passages (…pe…) written out, but in the books marked * they are not written out yet. State of ${day}.`;
})();
