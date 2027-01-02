#!/usr/bin/env python3
"""Publish what ../PaliTexts has, so that one fault never holds up the rest (user, 2027-01-02: nothing may stop publishing).
A sutta or page that fails a check stays as last published and is named in one line (HELD ...); everything else goes live. The checks stay whole and the hook is not skipped:
only what fails is taken back before the commit. Nobody is asked.
  publish.py "MESSAGE" [sn48.41 sn48.42 ...]   the suttas that are new in English; all others there are brought up to date
  publish.py --try ...                         everything but commit and push
  publish.py --keep FILE ...                   this file stays as published, for one still at work in PaliTexts (may stand more than once)
Order: the Pāli, if it changed; the pages under Development; the English; both checks; commit; push; the live site compared. The last line begins with PUBLISHED, NOTHING NEW or STOPPED."""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEXTS = ROOT.parent / 'PaliTexts'
SITE = 'https://kondannyobhikkhu.github.io/pali-pitaka-press/'
PAGES = [f'{p}{e}' for p in ('progress', 'pali-issues', 'technical') for e in ('.html', '.js', '-data.js')] + ['translation-dictionary-data.js', 'stock-phrases-data.js', 'gloss.js', 'gloss']
MINE = ['suttas', 'ids.json', 'english', 'english-part', *PAGES]      # only these are committed: nothing else that may lie here
held = {}


def run(*cmd, limit=900):
    try:
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=limit, env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
        return r.returncode, (r.stdout + r.stderr).strip()
    except subprocess.TimeoutExpired:
        return 1, f'no answer in {limit} seconds: {" ".join(cmd)[:80]}'


def hold(what, why):
    if what not in held:
        held[what] = why
        print(f'HELD {what}: {why}', flush=True)


def back(*paths):
    """these files as last published; what was never published goes"""
    for p in paths:
        run('git', 'reset', '-q', 'HEAD', '--', p)
        if run('git', 'cat-file', '-e', f'HEAD:{p}')[0] == 0:
            run('git', 'checkout', 'HEAD', '--', p)
        elif (ROOT / p).is_file():
            (ROOT / p).unlink()


def step(what, *cmd, files=()):
    code, out = run(*cmd)
    for line in out.split('\n'):
        if m := re.match(r'HELD (.+?): (.*)', line):
            hold(m[1], m[2])
    if code:
        hold(what, out.split('\n')[-1][:300])
        back(*files)
    return not code


def published(name):
    code, out = run('git', 'show', f'HEAD:{name}')
    return json.loads(out) if code == 0 else {}


def write(name, d):
    """as the scripts that make these files write them, so that only what changed is changed"""
    text = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    lines = isinstance(d, dict) and not name.startswith('english-part/')
    mid = ':' if name.startswith('suttas/') else ': '
    (ROOT / name).write_text('{\n' + ',\n'.join(f'{text(k)}{mid}{text(v)}' for k, v in d.items()) + '\n}\n' if lines else text(d) + '\n')


def old(name, uid):
    """one sutta in a file of suttas as last published, or out if it never was"""
    d, was = json.loads((ROOT / name).read_text()), published(name)
    at = d['suttas'] if 'suttas' in d else d
    before = was.get('suttas', was)
    if uid in before:
        at[uid] = before[uid]
    else:
        at.pop(uid, None)
    write(name, d)


def leaves(x):
    return [x] if 'id' in x else [y for c in x['c'] for y in leaves(c)]


def old_pali(uids):
    index, before = json.loads((ROOT / 'suttas/index.json').read_text()), {x['id']: x for x in leaves({'c': published('suttas/index.json')})}
    for x in leaves({'c': index}):
        if x['id'] in uids and x['id'] in before:
            old(f"suttas/{x['part']}.json", x['id'])
            old('ids.json', x['id'])
            new = before[x['id']]
            x.clear()
            x.update(new)
    write('suttas/index.json', index)


def pali():
    """(is the Pāli in order?, the last line of the comparison). A sutta that differs from its text file stays as published"""
    fidelity = TEXTS / 'bin/website_fidelity.py'
    for turn in range(3):
        code, out = run('python3', str(fidelity), 'suttas')
        if not code:
            return True, out.split('\n')[-1]
        bad = {m[1]: m[2][:200] for line in out.split('\n') if (m := re.match(r'(\S+) [0-9a-f]{12}  # (.*)', line))}
        for u, why in bad.items():
            hold(u, f'the Pāli is not that of its text file: {why}')
        if turn == 0 and bad:
            old_pali(set(bad))
        elif turn < 2:
            back('suttas', 'ids.json')
    if run('python3', 'bin/same_pali.py')[0] == 0:               # as published: the hook lets the English and the pages through (user, 2027-01-02)
        hold('all changes of the Pāli', 'a text file in PaliTexts is not as exported')
        return True, out.split('\n')[-1]
    return False, out.split('\n')[-1][:300]


def public():
    """bin/check_public.py; what it names is taken back"""
    for _ in range(6):
        run('git', 'add', '-A', '--', *MINE)
        code, out = run('python3', 'bin/check_public.py')
        if not code:
            return True
        for line in out.split('\n')[1:]:
            m = re.match(r'  (?:(english(?:-part)?/[\w]+\.json), ([^\s:]+): |([^\s,:]+)[,:] )(.*)', line)
            if m and m[1] and m[2] != 'index':
                hold(m[2], m[4][:200])
                for f in (m[1], m[1].split('/')[0] + '/index.json'):
                    old(f, m[2])
            elif m:
                hold(m[3], m[4][:200])
                back(m[3])
    hold('the check of the English', out.split('\n')[-1][:300])
    back('english', 'english-part')
    run('git', 'add', '-A', '--', *MINE)
    return run('python3', 'bin/check_public.py')[0] == 0


def live(files):
    """wait until the site has these files; then the Pāli there against the text files"""
    left = set(files)
    for _ in range(60):
        for f in list(left):
            try:
                with urllib.request.urlopen(f'{SITE}{f}?{time.time()}', timeout=30) as r:
                    if r.read() == (ROOT / f).read_bytes():
                        left.discard(f)
            except OSError:
                pass
        if not left:
            break
        time.sleep(10)
    print(f'live: {len(files) - len(left)} of {len(files)} changed files' + (f'; not yet: {", ".join(sorted(left)[:5])}' if left else ''))
    print(run('python3', str(TEXTS / 'bin/website_fidelity.py'))[1].split('\n')[-1])


def main():
    args, keep = [a for a in sys.argv[1:] if a != '--try'], []
    while '--keep' in args:
        i = args.index('--keep')
        keep.append(args[i + 1])
        del args[i:i + 2]
    if not args:
        sys.exit(__doc__)
    message, new = args[0], args[1:]
    run('git', 'pull', '-q', '--ff-only')
    same = lambda f: (ROOT / 'suttas' / f.name).exists() and f.read_bytes() == (ROOT / 'suttas' / f.name).read_bytes()
    if any(not same(f) for f in (TEXTS / 'json/pali').glob('*.json') if f.name != 'index.json'):
        step('the Pāli', 'python3', 'bin/get_suttas.py', files=('suttas', 'ids.json'))
    step('the pages under Development', 'python3', 'bin/get_report.py', files=PAGES)
    ok, said = pali()
    print(said)
    if not ok:
        print('STOPPED: the Pāli here is neither that of the text files in PaliTexts nor as last published, so the hook lets nothing through')
        return 1
    step('English of single passages', 'node', 'bin/get_english.mjs', '--part', files=('english-part',))
    step('the English', 'node', 'bin/get_english.mjs', *new, files=('english',))
    back(*keep)
    if not public():
        print('STOPPED: bin/check_public.py refuses something that is no part of this publishing; see its list')
        return 1
    files = [f for f in run('git', 'diff', '--cached', '--name-only', '--diff-filter=d', '--', *MINE)[1].split('\n') if f]
    nothing = run('git', 'diff', '--cached', '--quiet')[0] == 0
    if nothing and not run('git', 'log', '--format=%h', '@{u}..')[1]:      # a commit that an earlier run could not push goes now
        print('NOTHING NEW')
        return 0
    if '--try' in sys.argv:
        print(f'would be committed: {", ".join(files)}')
        return 0
    code, out = (0, '') if nothing else run('git', 'commit', '-q', '-m', message, '--', *MINE)
    if code:
        print(f'STOPPED: the commit was refused: {out[-400:]}')
        return 1
    for turn in range(5):
        code, out = run('git', 'push', '-q', limit=120)
        if not code:
            break
        run('git', 'pull', '-q', '--rebase')
        time.sleep(30 * turn)
    if code:
        print(f'STOPPED: committed, but not pushed: {out[-300:]}. The next run pushes it too')
        return 1
    if 'NO_LIVE' not in os.environ:
        live(files)
    print(f"PUBLISHED {run('git', 'log', '-1', '--format=%h')[1]}: {len(files)} files" + (f'; held back: {", ".join(held)}' if held else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
