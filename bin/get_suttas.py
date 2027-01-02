#!/usr/bin/env python3
"""suttas/: this site's own copy of the Pāli in ../PaliTexts/json/pali (made there by bin/export_json.py), then ids.json for it.
Only the Pāli; the English stays in ../PaliTexts/json/english.json and never comes here. usage: get_suttas.py"""
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import approvals  # noqa: E402
import ids  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / 'PaliTexts' / 'json' / 'pali'

if __name__ == '__main__':
    names = {p.name for p in SRC.glob('*.json')} or sys.exit(f'nothing in {SRC}: run ../PaliTexts/bin/export_json.py first')
    for n in sorted(names):
        shutil.copyfile(SRC / n, ROOT / 'suttas' / n)
    for p in (ROOT / 'suttas').glob('*.json'):
        if p.name not in names:
            print('no longer in PaliTexts, delete by hand if unwanted:', p.name)
    ids.main()
    try:
        approvals.main()
    except SystemExit as e:                  # a review that does not fit the list: nothing of the Pāli; get_report.py tries again with the new list
        print(f'not yet: {e}')
