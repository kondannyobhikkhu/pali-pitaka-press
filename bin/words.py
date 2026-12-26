#!/usr/bin/env python3
"""pali-words/words.json (private, made by its build.py) -> words.json here (public): how each translator renders single words, and
up to three
example lines with their published English (the user's decision, 2026-12-25: fair use). The user's own answers are never read. Run again after the list changes."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEEP = ('p', 'g', 'n', 'mixed', 'lit', 'dpd', 'bb', 'sc', 'ag')
rows = [{**{k: w[k] for k in KEEP}, 'dpd': [m for m in w['dpd'] if len(m) <= 100], 'ex': [e[:3] for e in w['ex']]} for w in json.loads((Path.home() / 'pali-words/words.json').read_text())]
(ROOT / 'words.json').write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
print(len(rows), 'words,', sum(len(r['ex']) for r in rows), 'examples')
