// Pāli in Thai letters, as the Thai Tipiṭaka spells it: buddhaṁ = พุทฺธํ. Only for show: the texts stay as they are in suttas/.
// The same as to_thai() in PaliTexts/bin/thai.py, where the rules are explained; change it there first. Checked against all its lines: node bin/check_thai.mjs
const C = Object.fromEntries('k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v s h ḷ'.split(' ').map((x, i) => [x, 'กขคฆงจฉชฌญฏฐฑฒณตถทธนปผพภมยรลวสหฬ'[i]]));
const V = { a: '', 'ā': 'า', i: 'ิ', 'ī': 'ี', u: 'ุ', 'ū': 'ู' }, E = { e: 'เ', o: 'โ' }, DOT = 'ฺ', M = 'ํ';
const CONS = '[kgcjṭḍtdpb]h?|[ṅñṇnmyrlvshḷ]', SYL = new RegExp(`((?:${CONS})*)([aāiīuūeo])(ṁ?)|((?:${CONS})+)|(ṁ)`, 'g'), ONE = new RegExp(CONS, 'g');
const opens = (a, b) => a !== b && ('yrlv'.includes(b) || (a === 's' && 'nm'.includes(b)));      // two consonants that can begin a word
export function toThai(text) {
  const s = text.normalize('NFC').toLowerCase().replace(/[ṃŋ]/g, 'ṁ').replaceAll('…pe…', '\0');
  return s.replace(SYL, (_, cl, v, nig, bare, lone, at) => {
    if (lone) return M;
    const c = (cl || bare || '').match(ONE) ?? [];
    if (bare) return c.map(x => C[x] + DOT).join('');
    const inside = at > 0 && /\p{L}/u.test(s[at - 1]), n = c.length;
    const k = n > 1 && ((c[n - 2] === 'ḷ' && c[n - 1] === 'h') || (opens(c[n - 2], c[n - 1]) && (!inside || n > 2))) ? n - 2 : n - 1;      // e and o stand before consonant k
    const t = [...c.slice(0, -1).map(x => C[x] + DOT), n ? C[c[n - 1]] : 'อ'];
    if (E[v]) { t.splice(Math.max(k, 0), 0, E[v]); return t.join('') + (nig ? M : ''); }
    return t.join('') + (v === 'i' && nig ? 'ึ' : V[v] + (nig ? M : ''));
  }).replaceAll('\0', 'ฯเปฯ');
}
