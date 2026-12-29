#!/usr/bin/env python3
"""begin.py <game folder> --title TEXT --question TEXT : copy the kit's game files into a one-shot.

Run it once, right after one-shot-new.sh made the folder. It replaces that starter's index.html and
config.js, and refuses a folder that already holds the kit (shell.js), so work is never lost.
"""
import argparse, datetime, html, pathlib, sys
a = argparse.ArgumentParser(description=__doc__); a.add_argument('game'); a.add_argument('--title', required=True); a.add_argument('--question', required=True); a = a.parse_args()
game, kit = pathlib.Path(a.game).resolve(), pathlib.Path(__file__).resolve().parent.parent / 'game'
if not (game / 'config.js').exists(): sys.exit(f'begin: {a.game} has no config.js; run one-shot-new.sh first')
if (game / 'shell.js').exists(): sys.exit(f'begin: {a.game} already holds the kit; nothing changed')
one = lambda s: ' '.join(s.split())
for f in sorted(kit.iterdir()):
    esc = html.escape if f.suffix == '.html' else (lambda s: s)
    t = f.read_text(encoding='utf-8')
    for k, v in (('@TITLE@', one(a.title)), ('@QUESTION@', one(a.question).replace('--', '-')), ('@DATE@', datetime.date.today().isoformat()), ('@NAME@', game.name)): t = t.replace(k, esc(v))
    (game / f.name).write_text(t, encoding='utf-8'); print(f'file\t{f.name}')
