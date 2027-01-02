#!/usr/bin/env python3
"""Exit 0 if suttas/, here and staged, is the Pāli as last committed. In the list (index.json) only the mark `open`, not yet checked by hand, may differ. Used by the hook and publish.py."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIST = 'suttas/index.json'


def plain(x):
    return [plain(y) for y in x] if isinstance(x, list) else {k: plain(v) for k, v in x.items() if k != 'open'} if isinstance(x, dict) else x


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True)


def same():
    others = ['--', 'suttas', f':!{LIST}']
    if git('diff', '--quiet', *others).returncode or git('diff', '--cached', '--quiet', *others).returncode or git('ls-files', '--others', '--exclude-standard', 'suttas').stdout:
        return False
    was = plain(json.loads(git('show', f'HEAD:{LIST}').stdout))
    return was == plain(json.loads(git('show', f':{LIST}').stdout)) == plain(json.loads((ROOT / LIST).read_text()))


if __name__ == '__main__':
    sys.exit(not same())
