#!/usr/bin/env node
// english/: the site's own English, from the user's translation (PaliTexts/translate/english). Only suttas that are named here, or that the site already has.
//   get_english.mjs mn119 an6.70   puts these in; all others already there are brought up to date        get_english.mjs --out mn119   takes it out
// A sutta goes in only when every line has its English, short and in full. PaliTexts itself is only read.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { S, forAI } from '../texts.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), FROM = join(homedir(), 'PaliTexts/translate/english'), OUT = join(ROOT, 'english');
const read = f => JSON.parse(readFileSync(f, 'utf8')), leaves = b => b.c ? b.c.flatMap(leaves) : [b];
S.ids = read(join(ROOT, 'ids.json'));
const all = new Map(leaves({ c: read(join(ROOT, 'suttas/index.json')) }).map(s => [s.id, s])), index = read(join(OUT, 'index.json'));
const args = process.argv.slice(2), out = args[0] === '--out', named = args.filter(a => !a.startsWith('--'));
const want = new Set([...Object.keys(index.suttas), ...(out ? [] : named)]), parts = {}, suttas = {};
if (out) named.forEach(u => want.delete(u));
let bad = 0;
for (const s of all.values()) if (want.delete(s.id)) {
  const f = join(FROM, `${s.id}.json`), e = existsSync(f) ? read(f) : {}, p = read(join(ROOT, `suttas/${s.part}.json`))[s.id], lines = {};
  const need = [`${s.id}:0.1`, ...forAI(s, p).map(r => r[0])], gone = need.filter(k => !e[k]?.trim());
  if (gone.length) { console.log(`${s.id}: not complete, ${gone.length} lines without English (${gone.slice(0, 3).join(', ')} ...)`); bad++; continue; }
  for (const k of need) lines[k] = e[k];
  (parts[s.part] ??= {})[s.id] = lines;
  suttas[s.id] = { title: e[`${s.id}:0.1`], key: s.key, ...(p.rkey ? { rkey: p.rkey } : {}) };
}
for (const u of want) { console.log(`no such sutta: ${u}`); bad++; }
if (bad) { console.log('nothing written'); process.exit(1); }
const write = (f, d) => writeFileSync(join(OUT, f), '{\n' + Object.entries(d).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
for (const f of readdirSync(OUT)) if (f !== 'index.json' && !parts[f.slice(0, -5)]) rmSync(join(OUT, f));
for (const [part, d] of Object.entries(parts)) write(`${part}.json`, d);
write('index.json', { source: index.source, suttas });
console.log(`${Object.keys(suttas).length} suttas in English: ${Object.keys(suttas).join(', ')}`);
