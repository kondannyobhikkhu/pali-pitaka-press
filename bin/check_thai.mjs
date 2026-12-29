// thai.js against PaliTexts/json/pali_thai, every line. usage: node bin/check_thai.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { toThai } from '../thai.js';
const at = new URL('../../PaliTexts/json/', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, at)));
let n = 0; const bad = [];
const same = (a, b, w) => { n++; if (toThai(a) !== b) bad.push(`${w}: ${a} | ${toThai(a)} | ${b}`); };
for (const f of readdirSync(new URL('pali/', at)).filter(f => f.endsWith('.json') && f !== 'index.json')) {
  const p = read('pali/' + f), t = read('pali_thai/' + f);
  for (const [u, x] of Object.entries(p)) {
    same(x.title ?? '', t[u].title ?? '', u);
    x.lines.forEach((l, i) => same(l, t[u].lines[i], u));
    for (const k of ['put', 'blocks']) for (const [i, rows] of Object.entries(x[k] ?? {})) rows.forEach((r, j) => typeof r === 'string' && same(r, t[u][k][i][j], u));
  }
}
console.log(`${n} lines, ${bad.length} different`, ...bad.slice(0, 5));
process.exit(bad.length ? 1 : 0);
