#!/usr/bin/env python3
"""What the reviewers have approved (user, 2026-12-27: no review by hand of every place any more, "just go with these approvals as they are made").
reviews/<name>-<date>.json = the file "Save my review" gives, as it was sent, in order of date; a later mark goes before an earlier one. An entry PaliTexts has
settled as he proposed (`done` in the list) counts as approved too, also when his mark was "change" (user, 2026-12-29). From them:
  pali-issues-data.js   DATA.approved = the approved entries, which the page folds away at its foot (written by get_report.py)
  suttas/index.json     `open` ("not yet checked by hand") goes from every sutta whose entries are all approved, and from those no entry names
get_suttas.py and get_report.py run this. Nothing in PaliTexts is changed. usage: approvals.py"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIST, INDEX, SRC = ROOT / 'pali-issues-data.js', ROOT / 'suttas/index.json', ROOT.parent / 'PaliTexts/json/pali/index.json'
MARK = '\nDATA.approved = '


def entries(d):
    """{number: (what the saved file calls it, the suttas it names, settled or not)}, with the names pali-issues.js gives them"""
    r, out = d['review'], {}
    for x in r['questions'] + r['decisions'] + r['variations'] + r['items'] + [x for g in r['forms'] for x in g['xs']]:
        what = x.get('t') or ''.join(x['new'])
        if 'g' in x:
            what = f"{x.get('old') or r['groups'][x['g']]['heads'][x['col']][0]} → {what}"
        out[str(x.get('id', x.get('n')))] = what, {p.split('/')[0] for p in x['at']}, bool(x.get('done'))
    return out


def main():
    text = LIST.read_text().split(MARK)[0].rstrip('\n')
    data = json.loads(text[text.index('{'):].rstrip(';'))
    all_, marks, gone = entries(data), {}, {str(n) for n in data['review'].get('retired', [])}      # retired: decided and taken off the list; numbers are never used again
    for f in sorted((ROOT / 'reviews').glob('*.json'), key=lambda f: (json.loads(f.read_text())['date'], f.name)):
        for a in json.loads(f.read_text())['answers']:
            no = str(a['no'])
            if no in gone:
                continue
            if all_.get(no, [None])[0] != a['what']:
                sys.exit(f"{f.name}: no. {no} is “{a['what']}”, but in the list {all_.get(no, ['nothing'])[0]}")
            if a['mark'] != 'note only':
                marks[no] = a['mark']
    yes = [no for no, x in all_.items() if x[2] or marks.get(no) in ('right', 'leave')]
    waiting = {u for no, (_, suttas, _) in all_.items() if no not in yes for u in suttas}
    LIST.write_text(f'{text}{MARK}{json.dumps(yes, ensure_ascii=False)};\n')

    index, was, now = json.loads(SRC.read_text()), 0, 0
    plain = lambda x: [plain(y) for y in x] if isinstance(x, list) else {k: plain(v) for k, v in x.items() if k != 'open'} if isinstance(x, dict) else x
    if plain(index) != plain(json.loads(INDEX.read_text())):
        sys.exit('suttas/ is not the same as in PaliTexts: run bin/get_suttas.py first')
    todo = list(index)
    while todo:
        x = todo.pop()
        todo += x.get('c', [])
        if x.get('open'):
            was += 1
            if x['id'] in waiting:
                now += 1
            else:
                del x['open']
    INDEX.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{len(yes)} of {len(all_)} entries approved; {now} suttas wait, {was - now} count as checked that PaliTexts still has open')


if __name__ == '__main__':
    main()
