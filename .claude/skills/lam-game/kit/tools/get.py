#!/usr/bin/env python3
"""get.py <out folder> <kind:name[:size]> ... : fetch free (CC0) things from Poly Haven.

kind  t  a surface: colour, normal and roughness pictures      t:cobblestone_floor_08
      m  a model with its pictures, as glTF                     m:wooden_barrels_01
      h  a sky, .hdr                                            h:qwantani_sunset_puresky:4k
      ?  search: names holding the word, with their kind        ?:barrel
size  1k (usual), 2k, 4k. Files already there are kept. Needs only Python.
Hosts: api.polyhaven.com and dl.polyhaven.org. Output, TSV: ok | fail | found.
"""
import concurrent.futures as cf, json, os, sys, urllib.request
if len(sys.argv) < 3: sys.exit(__doc__)
out = sys.argv[1]
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'game-asset-fetch'}), timeout=120).read()
        except Exception as e: err = e
    raise err
def save(u, p):
    root = os.path.realpath(out); p = os.path.realpath(p)
    if not p.startswith(root + os.sep): raise ValueError('path outside the folder: ' + p)
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); b = get(u); open(p + '.part', 'wb').write(b); os.replace(p + '.part', p)
def one(a):
    kind, name, *r = a.split(':'); res = r[0] if r else '1k'; d = f'{out}/{name}'
    if kind == '?':
        A = json.loads(get('https://api.polyhaven.com/assets')); w = name.lower()
        return '\n'.join(f"found\t{'htm'[v['type']]}:{k}\t{v['name']}" for k, v in sorted(A.items()) if w in k.lower() or w in ' '.join(v.get('tags', []) + v.get('categories', [])).lower())
    f = json.loads(get('https://api.polyhaven.com/files/' + name))
    if kind == 'h': save(f['hdri'][res]['hdr']['url'], f'{d}/{name}.hdr')
    elif kind == 'm':
        g = f['gltf'][res]['gltf']; save(g['url'], f'{d}/{name}.gltf')
        for p, v in g['include'].items(): save(v['url'], f'{d}/{p}')
        for k, v in f.items(): # the leaves' cut-out comes apart from the model
            if isinstance(v, dict) and 'lpha' in k and '1k' in v: e = 'png' if 'png' in v['1k'] else 'jpg'; save(v['1k'][e]['url'], f'{d}/{k.lower()}.{e}')
    elif kind == 't':
        for m, n in (('Diffuse', 'color'), ('nor_gl', 'normal'), ('Rough', 'rough')):
            if m in f and res in f[m] and 'jpg' in f[m][res]: save(f[m][res]['jpg']['url'], f'{d}/{n}.jpg')
    else: raise ValueError('kind is t, m, h or ?')
    return f'ok\t{a}\t{d}'
bad = 0
with cf.ThreadPoolExecutor(6) as ex:
    F = {ex.submit(one, a): a for a in sys.argv[2:]}
    for x in cf.as_completed(F):
        try: print(x.result())
        except Exception as e: bad = 1; print(f'fail\t{F[x]}\t{e!r}')
sys.exit(bad)
