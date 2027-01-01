#!/usr/bin/env python3
"""This repo is PUBLIC: refuse any English translation but the site's own (english/, put there by bin/get_english.mjs). Run by bin/hooks/pre-commit (git config core.hooksPath bin/hooks).
Checks every tracked or staged file; exit 1 and the reasons if something is wrong."""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGLISH = re.compile(r'\b(the|and|this|that|with|they|when|from|his|bhikkhus|monks|blessed|thus|which|one)\b', re.I)


def words(rows):
    """The word page's one data file: renderings of single words (short), and up to three example lines with their English (the user's decision)."""
    bad, allowed = [], {'p', 'g', 'n', 'mixed', 'lit', 'dpd', 'bb', 'sc', 'ag', 'r', 'ex'}
    who = {'Thanissaro', 'Bodhi', 'Sujato', 'Walshe', 'Horner', 'Woodward', 'Hare', 'Mrs. Rhys Davids', 'Rhys Davids'}
    for w in rows:
        name = f"words.json, {w.get('p')}"
        if set(w) != allowed:
            bad.append(f'{name}: fields {sorted(set(w) ^ allowed)}')
            continue
        said = [w['p'], w['g'], w['lit'], *w['dpd'], *w['ag'], *w['bb'], *w['sc'], *(r[0] for x in w['r'].values() for r in x[1])]
        if set(w['r']) - who or any(len(x) != 2 or sum(r[1] for r in x[1]) != x[0] for x in w['r'].values()):
            bad.append(f'{name}: the counts of the translators are not in order')
        bad += [f'{name}: too long for a rendering: {s[:80]}' for s in said if len(s) > 100]
        for e in w['ex']:
            if len(e) != 4 or any(not 0 <= a < b <= len(e[2]) for a, b in e[3]):
                bad.append(f'{name}: an example is [reference, Pāli, English, places to make bold] only')
                continue
            bad += [f'{name}: English? {s[:80]}' for s in e[:2] if ENGLISH.search(s)]
            if len(e[2]) > 1300:
                bad.append(f'{name}: too long for an example: {e[2][:80]}')
        if len(w['ex']) > 3:
            bad.append(f'{name}: more than three examples')
    return bad


# idamavoca bhagavā …pe…; etaṁ mama, esohamasmi, eso me attā: there is hardly another way to say them
STOCK = {'This is what the Blessed One said …', '‘This is mine, this I am, this is my self’?”',
         '‘As before, so after; as after, so before;', 'as below, so above; as above, so below;',      # yathā pure tathā pacchā, yathā adho tathā uddhaṁ
         '“And what, bhikkhus, is the origin of the world?', 'This, bhikkhus, is the origin of the world.', '“And what, bhikkhus, is the passing away of the world?', 'This, bhikkhus, is the passing away of the world.', 'This, bhikkhus, is the passing away of the world.”'}      # SN 12.44: ayaṁ kho, bhikkhave, lokassa samudayo; atthaṅgamo


def english(name, d):
    """english/: only what the user's own translation has (PaliTexts/translate/english), line for line; and none of the lines of the file with Bodhi's and Walshe's."""
    home, bad = Path.home() / 'PaliTexts', []
    part = name.startswith('english-part/')
    if name == 'english-part/names.json':
        f = home / 'translate/titles.json'
        ok = all(isinstance(v, str) and len(v) < 100 for v in d.values()) and (not home.exists() or (f.exists() and json.loads(f.read_text()) == d))
        return [] if ok else [f'{name}: not the names in the user\'s own translation']
    if name == 'english-part/index.json':
        return [] if set(d) == {'suttas'} and all(set(x) <= {'key', 'rkey'} for x in d['suttas'].values()) else [f'{name}: unknown fields']
    if name == 'english/index.json':
        ok = set(d) == {'source', 'suttas'} and all(set(x) <= {'title', 'key', 'rkey'} for x in d['suttas'].values())
        return [] if ok else [f'{name}: unknown fields']
    other = json.loads((home / 'json/english.json').read_text())['suttas'] if (home / 'json/english.json').exists() else {}
    for uid, lines in d.items():
        if not all(re.fullmatch(re.escape(uid) + r':(R\d+\.\d+|[\d.\-]+[a-z]{0,2}(F\d+)?)|[a-z]{2,3}[\d.\-]+:[\d.\-]+[a-z]{0,2}(F\d+)?', k) and isinstance(v, str) for k, v in lines.items()):
            bad.append(f'{name}, {uid}: not numbered lines')
        if home.exists():
            f = home / f"translate/{'passages' if part else 'english'}/{uid}.json"
            mine = json.loads(f.read_text()) if f.exists() else {}
            bad += [f'{name}, {uid}: not in the user\'s own translation: {k} {v[:60]}' for k, v in lines.items() if mine.get(k) != v][:3]
        theirs = {x for x in other.get(uid, {}).get('lines', []) if len(x.split()) > 7} - STOCK
        long = [v for v in lines.values() if len(v.split()) > 7]
        if long and sum(v in theirs for v in long) > len(long) / 5:
            bad.append(f'{name}, {uid}: much of it is the same as the file that must not be published')
    return bad


def main():
    if (ROOT / '.git').exists():
        names = subprocess.run(['git', 'ls-files', '-z', '--cached'], cwd=ROOT, capture_output=True, text=True).stdout.split('\0')
    else:
        names = [p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file()]
    bad = []
    for n in filter(None, names):
        p = ROOT / n
        if not p.exists():
            continue
        if n.lower().endswith(('.pdf', '.tex', '.txt')) and not n.split('/')[-1].startswith('LICENSE'):
            bad.append(f'{n}: this kind of file does not belong here')
        if n.endswith('.md') and n not in ('CLAUDE.md', 'PEYYALA.md', 'README.md', 'STYLE.md') and not n.startswith(('vendor/', 'fonts/')):
            bad.append(f'{n}: a saved file, not part of the site')
        if 'english' in n.lower() and not re.fullmatch(r'english(-part)?/[a-z0-9]+\.json|bin/get_english\.mjs', n):
            bad.append(f'{n}: an English file')
        if not n.endswith('.json'):
            continue
        if n == 'ids.json':
            one = r'(([a-z]{2,3}[\d.-]*:)?\d[\d.~-]*[a-z]{0,2}|_)'
            bad += [f'ids.json, {u}: not only numbers' for u, x in json.loads(p.read_text()).items()
                    if len(x) not in (2, 5, 6) or re.search('[A-Za-z]{3}', json.dumps(x[3:])) or not re.fullmatch(r'[0-9a-f]{12}', x[0]) or not re.fullmatch(f'{one}( {one})*', x[1])]
            continue
        if n.startswith(('english/', 'english-part/')):
            bad += english(n, json.loads(p.read_text()))
            continue
        if n == 'words.json':
            bad += words(json.loads(p.read_text()))
            continue
        if n == 'words-th.json':                         # the Thai words to choose from: Pāli word -> Thai, a * = the usual one
            d = json.loads(p.read_text())
            bad += [f'{n}: {k}: not a list of short Thai words' for k, v in d.items() if not isinstance(v, list) or any(not isinstance(t, str) or len(t) > 60 or re.search('[A-Za-z]', t) for t in v)]
            continue
        if n.startswith('reviews/'):                     # a reviewer's answers to Pali Issues, as saved there
            d = json.loads(p.read_text())
            if set(d) != {'report', 'date', 'list', 'answers'} or any(set(a) - {'no', 'what', 'places', 'mark', 'note', 'together', 'date'} for a in d['answers']):
                bad.append(f'{n}: unknown fields')
            continue
        if re.fullmatch(r'[a-z]+-pali\.json', n):
            d, f = json.loads(p.read_text()), Path.home() / 'pali-words' / n
            if set(d) != {'pali-press', 'name', 'date', 'words', 'answers'} or any(set(w) - {'p', 'g', 'r'} for w in d['words']) or any(set(a) - {'choice', 'from', 'context', 'note', 'also', 'date'} for a in d['answers'].values()):
                bad.append(f'{n}: unknown fields')
            elif f.exists() and any(json.loads(f.read_text())[k] != d[k] for k in ('words', 'answers')):
                bad.append(f'{n}: not the same as {f.name} in pali-words; run bin/words.py')
            continue
        if not n.startswith('suttas/'):
            bad.append(f'{n}: a data file outside suttas/')
            continue
        d = json.loads(p.read_text())
        if n == 'suttas/index.json':
            todo, entries = list(d), []
            allowed = {'id', 'ref', 'title', 'key', 'part', 'ok', 'open', 'name', 'own', 'c'}
            while todo:
                x = todo.pop()
                entries.append(x)
                todo += x.get('c', [])
        else:
            entries, allowed = d.values(), {'ref', 'title', 'key', 'lines', 'put', 'blocks', 'rkey', 'short'}
        for x in entries:
            if set(x) - allowed:
                bad.append(f'{n}: unknown fields {sorted(set(x) - allowed)}')
            put = [t for r in x.get('put', {}).values() for t in r]
            bad += [f'{n}: not a block: {t}' for t in put if isinstance(t, dict) and not re.fullmatch(r'R\d+', t.get('b', ''))]
            for line in [x.get('title', ''), x.get('name', ''), *x.get('lines', []), *(t for t in put if isinstance(t, str)), *(t for b in x.get('blocks', {}).values() for t in b)]:
                if ENGLISH.search(line):
                    bad.append(f'{n}: English? {line[:80]}')
    if bad:
        print('NOT for a public repo:', *bad, sep='\n  ')
        sys.exit(1)
    print('public check: no English but the site\'s own')


if __name__ == '__main__':
    main()
