#!/usr/bin/env python3
"""ids.json: SuttaCentral's segment number for every Pāli line of the page (numbers only, no SC text). Run by get_suttas.py.
The lines were broken to face SC's segments. Lines of the same wording are paired first, what lies between them in order; a line that SC
does not have gets the number before it and a letter (12.3a). {uid: [key, "1.1~7 2.1 _ 2.2"]}: 1.1~7 = 1.1 to 1.7, _ = a line without Pāli; a number stands
with its own sutta (an1.1:1.1) where that is not the uid. Where the sutta has peyyāla written out, three more: rkey; the rows of each such line,
{"112": [0, 1, 2]} = its written line in full, block R1, block R2 (-1 at the end: nothing of it is printed); and the number of lines in each block,
{"1": 1, "2": 1}; and, if there are any, the lines that stay as printed until opened (`short`). From these the page makes the names 5.1F1 and R4.2 (texts.js). Reads PaliTexts/bilara-data, writes only ids.json."""
import json
import re
import sys
from difflib import SequenceMatcher
from multiprocessing import Pool
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SC = Path.home() / 'PaliTexts/bilara-data/root/pli/ms'      # sutta/ and vinaya/
norm = lambda s: re.sub(r'[^a-zāīūñḷṭḍṇṅṃ]', '', s.lower().replace('ṁ', 'ṃ'))


def like(a, b):
    return SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else 0


def between(a, b):
    """Pairs (i, j) in order, for two stretches without equal lines."""
    if len(a) == len(b):
        return [(i, i) for i in range(len(a))]
    if not a or not b:
        return []
    score = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    r = [[like(x, y) for y in b] for x in a]
    for i in range(len(a) - 1, -1, -1):
        for j in range(len(b) - 1, -1, -1):
            score[i][j] = max(score[i + 1][j], score[i][j + 1], score[i + 1][j + 1] + r[i][j] if r[i][j] > .3 else 0)
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if r[i][j] > .3 and score[i][j] == score[i + 1][j + 1] + r[i][j]:
            out.append((i, j)); i += 1; j += 1
        elif score[i][j] == score[i + 1][j]:
            i += 1
        else:
            j += 1
    return out


def whole(a, b):
    """Pairs for a whole sutta by likeness, near the same place: where a restored line no longer has the words of SC's abbreviated one."""
    wide = abs(len(a) - len(b)) + 12
    r = [{j: like(x, b[j]) + .1 for j in range(max(0, i - wide), min(len(b), i + wide + 1))} for i, x in enumerate(a)]
    score = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) - 1, -1, -1):
        for j in range(len(b) - 1, -1, -1):
            score[i][j] = max(score[i + 1][j], score[i][j + 1], score[i + 1][j + 1] + r[i].get(j, -9))
    out, i, j = {}, 0, 0
    while i < len(a) and j < len(b):
        if score[i][j] == score[i + 1][j + 1] + r[i].get(j, -9):
            out[i] = j; i += 1; j += 1
        elif score[i][j] == score[i + 1][j]:
            i += 1
        else:
            j += 1
    return out


def number(job):
    uid, s, path = job
    lines, put = s['lines'], s.get('put', {})
    seg = [(i, norm(t)) for i, t in json.loads(Path(path).read_text()).items() if not i.split(':')[1].startswith('0') and norm(t)]
    lines = [x if x.strip('¶¦ ') or str(n) not in put else put[str(n)][0] for n, x in enumerate(lines)]
    rows = [(n, norm(x)) for n, x in enumerate(lines) if x.strip('¶¦ ')]
    a, b, got = [x for _, x in rows], [x for _, x in seg], {}
    i = j = 0
    for m in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        got.update({i + x: j + y for x, y in between(a[i:m.a], b[j:m.b])})
        got.update({m.a + k: m.b + k for k in range(m.size)})
        i, j = m.a + m.size, m.b + m.size
    if put and len(got) < min(len(a), len(b)):
        other = whole(a, b)
        got = other if len(other) > len(got) else got
    ids, last, extra = [None] * len(lines), f'{uid}:1.0', 0
    for k, (n, _) in enumerate(rows):
        if k in got:
            last, extra = seg[got[k]][0], 0
            ids[n] = last
        else:
            extra += 1
            ids[n] = last + (chr(96 + extra) if extra <= 26 else 'z' + chr(96 + extra - 26))
    assert len({x for x in ids if x}) == len(rows), uid
    out = []
    for x in ids:
        t = '_' if x is None else x.removeprefix(uid + ':')
        m, p = re.fullmatch(r'(.*?)(\d+)', t), re.fullmatch(r'(.*?)(\d+)(?:~(\d+))?', out[-1]) if out else None
        if m and p and p[1] == m[1] and int(p[3] or p[2]) + 1 == int(m[2]) and (m[1] == '' or m[1][-1] in '.:'):
            out[-1] = f'{p[1]}{p[2]}~{m[2]}'
        else:
            out.append(t)
    x = [s['key'], ' '.join(out)]
    if put:
        x += [s['rkey'], {i: [0 if isinstance(t, str) else int(t['b'][1:]) for t in r] + ([] if s['lines'][int(i)] else [-1]) for i, r in put.items()},
              {b[1:]: len(t) for b, t in s.get('blocks', {}).items()}] + ([s['short']] if s.get('short') else [])
    return uid, x, len(rows), len(rows) - len(got)


def main():
    files = {p.name.split('_')[0]: str(p) for d in ('sutta', 'vinaya') for p in (SC / d).rglob('*_root-pli-ms.json')}
    jobs = [(u, v, files[u]) for f in sorted((ROOT / 'suttas').glob('*.json')) if f.name != 'index.json'
            for u, v in json.loads(f.read_text()).items() if u in files or sys.exit(f'no SC file for {u}')]
    with Pool() as pool:
        done = pool.map(number, jobs, chunksize=8)
    (ROOT / 'ids.json').write_text('{\n' + ',\n'.join(f'{json.dumps(u)}: {json.dumps(x, separators=(",", ":"))}' for u, x, _, _ in done) + '\n}\n')
    print(len(done), 'suttas,', sum(n for *_, n, _ in done), 'lines,', sum(x for *_, x in done), 'without an SC number of their own')


if __name__ == '__main__':
    main()
