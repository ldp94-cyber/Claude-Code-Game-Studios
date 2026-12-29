#!/usr/bin/env python3
"""pack.py <game folder> : write assets/files.js, every picture and model the game uses in one file.

It reads game.js (and any other script of the game's own) to see what is used, takes that from the
kit's store (kho/) and everything from the game's own .src/, and records where each came from in
assets/provenance.yaml. Run it again after using something new. Needs only Python.
Output, TSV: use <name> <kB> | total <kB> | missing <name> (exit 1)
"""
import base64, datetime, json, pathlib, re, sys
if len(sys.argv) != 2 or sys.argv[1] in ('-h', '--help'): sys.exit(__doc__)
game, kho = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'kho'
if not (game / 'game.js').exists(): sys.exit(f'pack: no game.js in {game}')
idx = json.loads((kho / 'index.json').read_text()); at = {}
for part in ('textures', 'geo'):
    for k, v in idx[part].items(): at[part, k] = kho / v['file']
own = game / '.src' / 'index.json'; mine = json.loads(own.read_text()) if own.exists() else {}
for part in ('textures', 'geo', 'models', 'plants'):
    for k, v in mine.get(part, {}).items():
        idx[part][k] = v
        if 'file' in v: at[part, k] = game / '.src' / v['file']
KIT = {'kit.js', 'person.js', 'view.js', 'sound.js', 'shell.js', 'save.js', 'config.js', 'tune.js'}
code = '\n'.join(f.read_text(encoding='utf-8') for f in sorted(game.glob('*.js')) if f.name not in KIT)
code = re.sub(r'(?m)^\s*//.*$', '', code); words = set(re.findall(r'''['"`]([\w-]+)['"`]|\b(\w+)\s*:''', code)); words = {a or b for a, b in words}
tex, models, sets, person = set(mine.get('textures', {})), set(mine.get('models', {})), set(mine.get('plants', {})), 'People.' in code
models |= {m for m in idx['models'] if m in words}; sets |= {s for s in idx['plants'] if s in words}
sets |= {s for s, d in idx['plants'].items() if s not in sets and any(k in words for k in d)} if 'Kit.plants' in code else set()
if 'Kit.ground' in code: tex |= {'dirt', 'dirt_n', 'grass', 'rock'}
if 'Kit.roadMaterial' in code: tex |= {'road', 'road_n'}
if 'Kit.water' in code: tex.add('water_n')
if person: tex |= {'wrinkle_n', 'cloth_n'}
s = re.search(r"\bsky:\s*'([\w-]+)'", code); tex.add(s[1] if s else 'sky')
tex |= set(re.findall(r'(?:Kit\.)?tex\.(\w+)', code)) | {w for w in words if w in idx['textures']}
for s in sets: tex |= {s, s + '_sun'}
geo = {'person'} if person else set()
for m in models:
    for p in idx['models'][m]['parts'] + idx['models'][m].get('low', []):
        geo.add(p['geo']); tex |= {p[k] for k in ('map', 'normalMap', 'roughnessMap') if p.get(k)}
lost = [f'missing\t{k}' for part, S in (('textures', tex), ('geo', geo)) for k in sorted(S) if (part, k) not in at or not at[part, k].exists()]
if lost: print('\n'.join(lost)); sys.exit(1)
files, pack = {}, {'textures': {}, 'geo': {}, 'models': {m: idx['models'][m] for m in sorted(models)}, 'plants': {s: idx['plants'][s] for s in sorted(sets)}, 'person': idx['person'] if person else None}
def add(part, k):
    b = at[part, k].read_bytes(); n = at[part, k].name; files[n] = base64.b64encode(b).decode(); print(f'use\t{k}\t{len(b) // 1000}'); return n
for k in sorted(tex):
    d = {'file': add('textures', k)}
    if k == (s[1] if (s := re.search(r"\bsky:\s*'([\w-]+)'", code)) else 'sky') or k in sets or k.removesuffix('_sun') in sets: d['clamp'] = True
    if k.endswith(('_n', '_sun', '_r')) or k.startswith('sky') or idx['textures'][k].get('data'): d['data'] = True
    pack['textures'][k] = d
for k in sorted(geo): pack['geo'][k] = {**idx['geo'][k], 'file': add('geo', k)}
out = game / 'assets' / 'files.js'; out.parent.mkdir(exist_ok=True)
out.write_text('window.FILES=' + json.dumps(files) + ';\nwindow.PACK=' + json.dumps(pack) + ';\n', encoding='utf-8'); print(f'total\t{out.stat().st_size // 1000}')
# where it came from: one entry, rewritten each time between its two marker lines
src = {idx['textures'][k].get('source', 'unknown') for k in tex} | {idx['models'][m].get('source', 'unknown') for m in models} | ({idx['person']['source']} if person else set())
q = lambda t: json.dumps(t, ensure_ascii=False); A, B = '# pack.py: begin', '# pack.py: end'
lic = sorted({x.get('licence', 'CC0-1.0') for x in [idx['textures'][k] for k in tex] + [idx['models'][m] for m in models]})
entry = f'''{A} (written by the tool, do not edit)
- path: assets/files.js
  origin: {'cc0' if lic == ['CC0-1.0'] else 'licensed'}
  tool: "baked and packed by script, .claude/skills/lam-game/kit"
  source: {{vendor: "Poly Haven (https://polyhaven.com/license), MakeHuman community, and the entries named here", product: {q('; '.join(sorted(src)))}}}
  licence: {{id: {q(' AND '.join(lic))}}}
  date: {datetime.date.today().isoformat()}
  ships: true
{B}'''
p = game / 'assets' / 'provenance.yaml'; t = p.read_text(encoding='utf-8') if p.exists() else ''
t = re.sub(re.escape(A) + r'.*?' + re.escape(B), lambda _: entry, t, flags=re.S) if A in t else t.rstrip() + '\n' + entry + '\n'; p.write_text(t.lstrip(), encoding='utf-8')
