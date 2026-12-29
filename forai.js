// What an AI gets: the word choices with the rules for using them, the form of its answer, and the Pāli. Used by words.js and app.js.
const TH = !!globalThis.TH;                      // the pages are in Thai (lang.js): a Thai word list of its own, and a file that asks for Thai
const today = () => new Date().toLocaleDateString('sv');
/** The list everybody starts with: the user's own, by bin/words.py. It is put in place of nothing, or of a list nobody has touched. */
export const LISTS = ['kondannyo-pali', 'khantiko-pali'];      // to choose from on the word page; each a file of that name (bin/words.py)
export async function getList(name) {
  const { words, answers } = await fetch(`${name}.json`, { cache: 'no-cache' }).then(r => r.json());
  return { name, words, answers };
}
export async function startList(now) {
  if (TH) return now ?? { name: 'thai-words', lang: 'th', words: (await fetch('words.json', { cache: 'no-cache' }).then(r => r.json())).map(({ p, g }) => ({ p, g })), answers: {} };
  if (now && (now.cleared || now.unsaved || Object.keys(now.before ?? now.answers ?? {}).length || now.words?.some(w => w.r))) return now;
  return getList(LISTS[0]);
}
export const LIST = TH ? 'word-list-th' : 'word-list';                  // localStorage: the one list of the word page

// Pāli in Thai letters, as Thai editions print it: dukkha = ทุกฺข, kiṃ = กึ
const CON = { kh: 'ข', gh: 'ฆ', ch: 'ฉ', jh: 'ฌ', 'ṭh': 'ฐ', 'ḍh': 'ฒ', th: 'ถ', dh: 'ธ', ph: 'ผ', bh: 'ภ', k: 'ก', g: 'ค', 'ṅ': 'ง', c: 'จ', j: 'ช', 'ñ': 'ญ', 'ṭ': 'ฏ', 'ḍ': 'ฑ', 'ṇ': 'ณ', t: 'ต', d: 'ท', n: 'น', p: 'ป', b: 'พ', m: 'ม', y: 'ย', r: 'ร', l: 'ล', v: 'ว', s: 'ส', h: 'ห', 'ḷ': 'ฬ' };
const VOW = { a: ['', ''], 'ā': ['', 'า'], i: ['', 'ิ'], 'ī': ['', 'ี'], u: ['', 'ุ'], 'ū': ['', 'ู'], e: ['เ', ''], o: ['โ', ''] };
export const thaiPali = s => s.normalize('NFC').toLowerCase().replace(/ṁ/g, 'ṃ').replace(/([kgcjṭḍtdpb]h|[kgṅcjñṭḍṇtdnpbmyrlvshḷ])?([aāiīuūeo])(ṃ)?|([kgcjṭḍtdpb]h|[kgṅcjñṭḍṇtdnpbmyrlvshḷ])/g,
  (_, c, v, m, alone) => alone ? CON[alone] + 'ฺ' : VOW[v][0] + (c ? CON[c] : 'อ') + (m && v === 'i' ? 'ึ' : VOW[v][1] + (m ? 'ํ' : '')));

const FORMAT = source => ['## The form of your answer', '',
  'The Pāli comes as JSON: each line has its SuttaCentral number, for example `"mn1:1.1": "evaṁ me sutaṁ -"`. Answer with the same JSON, the same numbers in the same order, and your English in place of the Pāli:', '',
  '```json', '{', `"source": ${JSON.stringify(source)},`, '"mn1:0.1": "The English title",', '"mn1:1.1": "The English of that one line,",', '"mn1:1.2": "and of the next."', '}', '```', '',
  `- The first entry is "source", exactly as above: ${JSON.stringify(source)}. It says whose translation this is.`,
  '- One number, one line: put under each number the English of that Pāli line only. Do not join, split, skip, reorder or renumber lines. Where a sentence runs over several lines, divide the English so that each part faces its own Pāli.',
  '- Every number gets English, also where two lines are alike. Where the Pāli itself abbreviates (…pe…), write “…” there.',
  '- A number with an F, for example `"mn1:5.1F1"`, is the line `mn1:5.1` again with its …pe… written out in full. Translate both: the short line short, with “…”, and the F line in full, in the same words as far as they go.',
  '- `:0.1` is the title of the sutta.',
  '- Numbers with an R, for example `"mn1:R4.2"` (passage 4, line 2), are passages that the printed Pāli abbreviates, written out here. Such a passage is given once, at the first place where it stands; where it returns it is left out here, and the page puts your English there too. So translate it to fit every return, and keep the R numbers as they are.',
  '- One line of the file for each number. Use curly quotation marks “ ” ‘ ’ in the English, never the straight ", which would break the JSON. No notes, brackets of explanation or formatting inside the lines.',
  '- Give the whole answer as ONE .json file with every number in it. If it is long, write the file in several steps, adding to it until the last number is there, and then check that no number is missing. Only if you cannot make files: one code block, and if it is cut off, go on from the next number when asked.',
  '- Put your report after or apart from the JSON, never inside it.', ''];

export function instructions(list, source = 'My translation, with an AI') {
  const cell = s => s.replace(/\s+/g, ' ').replace(/\|/g, '/'), A = list.answers, done = list.words.filter(w => A[w.p]), open = list.words.filter(w => !A[w.p]);
  const thai = t => TH ? t.replaceAll('English', 'Thai') : t, keep = p => TH ? thaiPali(p) : p;
  const out = [`# Word choices for translating Pāli suttas into ${TH ? 'Thai' : 'English'}: ${cell(list.name)}`, '',
    `Made on ${today()} with Pali Piṭaka Press. ${done.length} words decided${open.length ? `, ${open.length} not yet` : ''}.`, '',
    '## How to use these choices', '',
    '1. Translate from the Pāli itself. These are the translator’s own choices; use them in place of the words you would pick or remember from published translations.',
    TH ? '2. A choice sets the direction; it is a guide, not a hard rule. Fit it to the sentence with the usual Thai auxiliaries and prefixes (การ, ความ, ผู้, ย่อม and the like). Write natural, clear Thai, with the register used for the Buddha and for monastics. Follow the Pāli, not the readings of the commentaries.'
      : '2. A choice sets the direction; it is a guide, not a hard rule. Its grammatical form follows the sentence: “develop” may become “developing”, “developed” or “development”.',
    TH ? '3. Where the Thai column has the Pāli word itself, marked “(Pāli)”, write that Pāli word in Thai letters as given in the list, and do not translate it. No Thai in brackets after it. Compounds of such words keep them too.'
      : '3. Where the English column has the Pāli word itself, marked “(Pāli)”, write that Pāli word in the English sentence and do not translate it: “This is the origin of dukkha”, not “of suffering”. Use the form given in the list, with its diacritics, whatever the case or number in the Pāli line; add an English plural or article where the sentence needs it. No English in brackets after it. Compounds of such words keep them too.',
    '4. “Also fine” words may be used where they fit the sentence better. “Pāli” there means the Pāli word may stay.',
    '5. “By context: yes” means the sense changes from passage to passage. Follow the note, and decide from the passage.',
    '6. The list has single words. Build compounds from their parts (sammādiṭṭhi from sammā and diṭṭhi). Opposites, verbs, adjectives and forms with sa- or a- follow their main word (savitakka and avitakka follow vitakka). A compound that has its own row uses that row.',
    '7. If the same Pāli word clearly has another, everyday sense in a passage, translate that sense.',
    '8. Where a passage gives a clear reason to differ from a choice, differ, and report it.',
    '9. Repeated passages: once a passage is translated, the same Pāli gets the same English every time, word for word.',
    '10. After the translation, give a short report, apart from the text: each place where you differed from a choice, with the reason, and each teaching word you had to decide yourself, with the English you used.', '',
    '## The choices', ''];
  let g;
  for (const w of done) {
    const a = A[w.p];
    if (w.g !== g) out.push(...(g === undefined ? [] : ['']), `### ${cell(g = w.g)}`, '', thai('| Pāli | English | Also fine | By context | Note |'), '|---|---|---|---|---|');
    out.push(`| ${[w.p, a.from === 'keep' ? `${keep(w.p)} (Pāli)` : a.choice, a.also.join(', '), a.context ? 'yes' : '', a.note].map(cell).join(' | ')} |`);
  }
  if (open.length) out.push('', '## Not decided yet', '', thai('Choose a fitting English word for each of these, use it consistently, and put it in your report:'), '', open.map(w => w.p).join(', '));
  out.push('', ...FORMAT(source).map(thai));
  return (TH ? out.join('\n').replace('with the English you used', 'with the Thai you used').replace('gets the same English', 'gets the same Thai') : out.join('\n')) + '\n';
}

// texts: [{uid, title, rows: [[number, Pāli]]}]
export function job(list, texts, source) {
  const seen = new Set(), rows = texts.flatMap(t => [...(t.title ? [[`${t.uid}:0.1`, t.title]] : []), ...t.rows.map(([k, x]) => [k, x.replace(/[¶¦]/g, '').trim()])])
    .filter(([k]) => !seen.has(k) && seen.add(k));        // a repeated passage once
  return [instructions(list, source).trimEnd(), '', `## The Pāli to translate: ${rows.length} lines`, '', '```json', '{',
    rows.map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n'), '}', '```', ''].join('\n');
}

// "1.1~7 2.1 _" -> ["mn1:1.1", ..., "mn1:2.1", null]
export function numbers(uid, s) {
  return s.split(' ').flatMap(t => {
    if (t === '_') return [null];
    const full = t.includes(':') ? t : `${uid}:${t}`, m = /^(.*?)(\d+)~(\d+)$/.exec(full);
    return m ? Array.from({ length: m[3] - m[2] + 1 }, (_, i) => m[1] + (+m[2] + i)) : [full];
  });
}

// The AI's answer as {source, lines: [[number, text]]}, forgiving: whole JSON; else line by line (chat text around it, several blocks, a cut-off end, a stray quotation mark)
const name = s => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
export function answer(text) {
  try {
    const d = JSON.parse(text);
    if (d && typeof d === 'object' && !Array.isArray(d)) return { source: name(d.source), lines: Object.entries(d).filter(([k, v]) => k.includes(':') && typeof v === 'string').map(([k, v]) => [k, v.trim()]) };
  } catch { /* below */ }
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^[-\s>*`{"'“]*([a-z]{2,3}\d[\d.\-]*:(?:R\d+\.\d+|\d[\d.\-]*[a-z]{0,2}(?:F\d+)?))[\s*`"'”]*[:|\t]\s*(.*?)[\s}]*$/.exec(line);
    if (!m) continue;
    let v = m[2];
    if (v.startsWith('"')) { v = v.replace(/"?,?$/, '').slice(1); try { v = JSON.parse(`"${v}"`); } catch { v = v.replace(/\\"/g, '"'); } }
    out.push([m[1], v.trim()]);
  }
  return { source: name(/"source"\s*:\s*"([^"\n]*)"/.exec(text)?.[1]), lines: out };
}
