#!/usr/bin/env python3
"""Copy the working tree's changes into a clean checkout, leaving out the areas that ship later.
usage: assemble.py DEST [--dry]"""
import os, re, shutil, subprocess, sys
src = '/home/user/astromatika'; dest = sys.argv[1]; dry = '--dry' in sys.argv
later = re.compile(r'^(?:math[-.]|times[-.]|tests/(?:math|times)-'            # maths, taken over
                   r'|accounts?[-.]|api/|tests/accounts?[-.]|secret-progress\.js'  # accounts
                   r'|daily-trail\.js|trail-store\.js|game-map\.|tests/daily-trail|tests/trail-'
                   r'|progress-merge\.js|game-search\.js|flight-library\.|game-directory\.js'
                   r'|tests/game-search|tests/game-directory|tests/search-)')
keep = {'tests/account-games.mjs'}
out = subprocess.run(['git', 'status', '--short', '--untracked-files=all', '-z'], capture_output=True, text=True, cwd=src).stdout
copied, removed, held = [], [], []
for entry in out.split('\0'):
    if not entry: continue
    state, path = entry[:2], entry[3:]
    if later.match(path) and path not in keep: held.append(path); continue
    if 'D' in state:
        removed.append(path)
        if not dry and os.path.lexists(os.path.join(dest, path)): os.remove(os.path.join(dest, path))
    else:
        copied.append(path)
        if not dry:
            os.makedirs(os.path.dirname(os.path.join(dest, path)) or dest, exist_ok=True)
            shutil.copy2(os.path.join(src, path), os.path.join(dest, path))
print('copied', len(copied), 'removed', len(removed), 'held for later', len(held))
print('held:', ' '.join(sorted(held)))
