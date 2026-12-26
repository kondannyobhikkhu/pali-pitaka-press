// The AI page: the suttas sent here from the Reader and the word choices become one file for the person's own AI. Its answer is loaded on the Books page.
import { LIST, job, startList } from './forai.js';
import { $, S, el, forAI, keep, load, loadChosen, pali, put, recall, save, span, tally, units } from './texts.js';

const say = (t, bad) => { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); };
function draw() {
  S.ai.sort((a, b) => a.n - b.n || (a.a ?? 0) - (b.a ?? 0));
  const us = units(S.ai);
  $('count').textContent = S.ai.length ? `For the AI: ${tally('ai')}` : 'Suttas for the AI';
  $('empty').hidden = !!S.ai.length; $('save').disabled = !S.ai.length;
  $('clear').hidden = !S.ai.length;
  $('order').replaceChildren(...us.map((u, i) => {
    const text = u.c ? `${u.name}, ${span(u.all)}` : `${u.ref}  ${u.title}`;
    return el('li', {}, u.c ? el('span', { textContent: text }) : el('a', { href: `reader.html#${u.id}`, textContent: text, title: 'Read it' }),
      el('button', { type: 'button', textContent: '×', ariaLabel: `Take out: ${text}`, title: 'Take out', onclick: () => { S.ai = us.toSpliced(i, 1).flatMap(x => x.all); say(''); draw(); } }));
  }));
  keep('ai');
}
$('clear').onclick = () => { S.ai = []; say(''); draw(); };

function list() {                                 // the one list of the Words page, or none
  const l = recall(LIST, null), none = $('words').value === 'none';
  $('words').replaceChildren(...(l ? [el('option', { value: 'list', textContent: `${l.name} (${Object.keys(l.answers).length} of ${l.words.length} decided)` })] : []),
    el('option', { value: 'none', textContent: 'None: the AI chooses its own words', selected: none }));
  return $('words').value === 'list' ? l : { name: 'none', words: [], answers: {} };
}
$('name').value = recall('translation-name', '');
$('name').onchange = () => put('translation-name', $('name').value.trim());

$('save').onclick = async () => {
  const words = list(), source = $('name').value.replace(/["\\]/g, '').replace(/\s+/g, ' ').trim() || $('name').placeholder;
  try {
    const texts = await Promise.all(S.ai.map(async s => ({ uid: s.id, title: s.title, rows: forAI(s, await pali(s)) })));
    const n = new Set(texts.flatMap(x => x.rows.map(r => r[0]))).size;
    save(job(words, texts, source), `${units(S.ai).map(u => span(u.all).replace(/\s/g, '')).join('-').replace(/:/g, '.').slice(0, 60).toLowerCase()}-for-ai.md`, 'text/markdown');
    say(`Saved: ${n.toLocaleString('en')} lines.` + (n > 800 ? ' That is long for one go: most AIs do better with a few suttas at a time.' : ''));
  } catch (e) { say('It did not work: ' + e.message, true); }
};

// ---- start
try { put(LIST, await startList(recall(LIST, null))); } catch { /* no list: the AI chooses */ }
try { await load(); list(); draw(); } catch (e) { say('The suttas could not be loaded: ' + e.message, true); }
addEventListener('pageshow', e => { if (e.persisted) { loadChosen(); draw(); } list(); });
addEventListener('storage', e => { if (e.key === LIST) list(); if (e.key === 'for-ai') { loadChosen(); draw(); } });
