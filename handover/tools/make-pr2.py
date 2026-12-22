#!/usr/bin/env python3
"""Builds the text of the game areas' pull request from the builders' reports.
usage: make-pr2.py RESULTS.md > pr2.md   (RESULTS.md: the checks section, written by hand)"""
import json, sys
S = '/tmp/claude-0/s/332371888917/scratchpad'
areas = [
  ('skills', 'Market, pizzeria, rover programming, Hebrew Morse, touch typing'),
  ('research', 'The question games, the clock dial and the units workshop'),
  ('five', '"הדרך ל־5 יחידות": the labs, the road, the stories and the workshop'),
  ('science', 'Physics and astronomy stations, journey maps, notebook, target game'),
  ('body', 'The human body room and the oxygen game'),
  ('languages', 'Speaking comics in English and Italian, the comic post office, the vocabulary city'),
  ('stories', 'House of curiosity, "מחליפות עדשה", "מה קרה אחר כך?", the Hebrew comics library'),
  ('play', 'Arcade (sky, cat, reef) and the puzzle club'),
]
out = []
for key, title in areas:
    d = json.load(open(f'{S}/wf/builder-build-{key}.json'))
    out.append(f'### {title}\n')
    out += ['- ' + c['what'].strip() for c in d['changes']]
    out.append('')
print(open(sys.argv[1], encoding='utf8').read().replace('{{AREAS}}', '\n'.join(out)))
