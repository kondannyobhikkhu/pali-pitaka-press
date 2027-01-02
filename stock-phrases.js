// The page Stock Phrases: the phrases that return, one for all its variations, each to be approved, changed or given a note.
// The list: stock-phrases-data.js, made in the PaliTexts repository (bin/teaching_words.py), which also takes the saved review: {"s:<phrase>": {choice, ok, note, date}}
{
const D = window.STOCK_PHRASES, TABLE = D.groups.flatMap(g => g.items), KEY = 'stock-phrases-review';
try {                                                                                         // answers given while these lines were in the Simple Guide Table come along, once
  const read = k => JSON.parse(localStorage.getItem(k)) ?? {}, old = read('teaching-words-review'), mine = read(KEY); let n = 0;
  for (const { k } of TABLE) { const m = old['t' + k.slice(1)]; if (m && !mine[k]) { mine[k] = m; n++; } }
  if (n) localStorage.setItem(KEY, JSON.stringify(mine));
} catch { /* nothing kept */ }
const A = ANSWERS({ KEY, made: D.made, pub: D.review, again: D.again, TABLE, approve: true, keys: TABLE.map(x => x.k) });
A.load(); A.build(D.groups);
}
