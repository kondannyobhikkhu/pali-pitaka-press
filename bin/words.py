#!/usr/bin/env python3
"""pali-words/words.json (private, made by its build.py) -> words.json here (public): how each translator renders single words, and up to three
example lines with their published English (the user's decision, 2026-12-25: fair use). kondannyo-pali.json: the user's own list, the one everybody starts with; khantiko-pali.json: Khantiko's. Run again after the list changes.
r: in how many passages each translator renders the word how, {translator: [passages, [[rendering, passages], ...]]}, counted by the translate session
(~/PaliTexts/translate/renderings/results/words.json; the README.md there says how). bb, sc, ag: other words they use, without counts."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SAID = json.loads((Path.home() / 'PaliTexts/translate/renderings/results/words.json').read_text())
# the forms of each rendering, as used for that count: first those made for Bodhi and Walshe, whose English the examples have
FORMS = [json.loads(f.read_text()) for f in (Path.home() / 'PaliTexts/align/align_out/renderings/words_all.json', Path.home() / 'PaliTexts/translate/renderings/words_all.json') if f.exists()]


def phrase(t):
    return r'\W+'.join(re.escape(x) + r"[\w’']*" for x in re.findall(r'\w+', t))


def bold(w, ref, pali, en):
    """[[start, end], ...]: where the rendering of the word stands in the English of an example; as many different renderings as the Pāli has the word, the translator's usual ones first"""
    said = SAID.get(w['p'], {}).get('Walshe' if ref.startswith('DN') else 'Bodhi', {'r': []})['r']
    usual = {r[0]: r[1] for r in said}
    tries = [d[w['p']] for d in FORMS if w['p'] in d]
    if w['bb']:
        tries.append({'en': {t: phrase(t) for t, *_ in w['bb']}})
    many = max(1, len(re.findall(tries[0]['pali'], pali.lower()))) if tries and 'pali' in tries[0] else 1
    for t in tries:
        s = [(m.start(), m.end(), label) for label, r in t['en'].items() for m in re.finditer(r'(?<!\w)(?:' + r + ')', en, re.I) if m.end() > m.start()]
        s = [x for x in s if not any(y[0] <= x[0] and x[1] <= y[1] and y[1] - y[0] > x[1] - x[0] for y in s)]  # not one inside a longer one
        s = [x for x in s if x[2][0] != '?'] or s
        best = sorted({x[2] for x in s}, key=lambda k: (-usual.get(k.lstrip('?'), 0), k))[:many]
        s = [x for x in s if x[2] in best]
        full = [m.span() for t in {*best, *(x[0] for x in w['bb'])} if len(re.findall(r'\w+', t)) > 1 for m in re.finditer(r'(?<!\w)' + phrase(t.lstrip('?')), en, re.I)]  # the whole phrase, where only a part was matched
        wide = [max((f for f in full if f[0] <= a and b <= f[1]), key=lambda f: f[1] - f[0], default=None) for a, b, _ in s]
        s = [x for x in wide if x] or [x[:2] for x in s]
        out = []
        for a, b in sorted(set(s), key=lambda x: (x[0], -x[1])):
            if not out or a >= out[-1][1]:
                out.append([a, b])
        if out:
            return out
    return []


KEEP = ('p', 'g', 'n', 'mixed', 'lit', 'dpd', 'bb', 'sc', 'ag')
rows = [{**{k: w[k] for k in KEEP}, 'dpd': [m for m in w['dpd'] if len(m) <= 100], 'bb': [t for t, *_ in w['bb']], 'sc': [t for t, *_ in w['sc']],
         'r': {who: [x['n'], [r[:2] for r in x['r']]] for who, x in SAID.get(w['p'], {}).items()}, 'ex': [[*e[:3], bold(w, *e[:3])] for e in w['ex']]} for w in json.loads((Path.home() / 'pali-words/words.json').read_text())]
(ROOT / 'words.json').write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
# the list everybody starts with: the user's own choices (user, 2026-12-26: "automatically include the current kondannyo-pali into the words page")
# and the others in the drop-down of the page (user, 2026-12-27); a new one: its name here and in LISTS of forai.js. All have the words of the first.
for name in ('khantiko-pali', 'kondannyo-pali'):
    mine = json.loads((Path.home() / f'pali-words/{name}.json').read_text())
    (ROOT / f'{name}.json').write_text(json.dumps({**mine, 'name': name}, ensure_ascii=False, separators=(',', ':')) + '\n')
print(len(mine['answers']), 'choices of the user;', len(rows), 'words,', sum(len(r['ex']) for r in rows), 'examples; no rendering found in:', *(f"{r['p']} {e[0]}," for r in rows for e in r['ex'] if not e[3]))
