#!/usr/bin/env python3
"""surface.py <game folder> <name> <picture> [--normal P] [--rough P] [--size 1024] [--source TEXT] [--licence ID]
surface.py <game folder> <name> <sky.hdr> --sky [--size 4096] [--source TEXT]

Add a picture, a surface or a sky to the game's own .src/, ready for pack.py. A surface becomes
<name>, <name>_n and <name>_r. A sky is turned so its sun is in the middle; the row it prints gives
the sun's height, for Kit.sky's sun. Needs numpy and pillow (setup.sh).
"""
import argparse, json, math, pathlib, re
import numpy as np
from PIL import Image
a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('game'); a.add_argument('name'); a.add_argument('file')
for o in ('--normal', '--rough'): a.add_argument(o)
a.add_argument('--size', type=int); a.add_argument('--sky', action='store_true'); a.add_argument('--source', default='unknown'); a.add_argument('--licence', default='CC0-1.0'); a = a.parse_args()
src = pathlib.Path(a.game) / '.src'; src.mkdir(exist_ok=True); ip = src / 'index.json'; idx = json.loads(ip.read_text()) if ip.exists() else {}; T = idx.setdefault('textures', {})
def hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); h, w = map(int, re.findall(rb'\d+', b[i:j])); q = j + 1; out = np.zeros((h, w, 4), 'u1')
    for y in range(h): # new-style run lengths, one colour at a time
        if b[q] != 2 or b[q + 1] != 2: raise SystemExit('surface: this .hdr is packed in an old way; save it again as Radiance HDR')
        q += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[q]; q += 1
                if n > 128: out[y, x:x + n - 128, c] = b[q]; q += 1; x += n - 128
                else: out[y, x:x + n, c] = np.frombuffer(b, 'u1', n, q); q += n; x += n
    return out[..., :3].astype('f4') * np.ldexp(np.float32(1), out[..., 3].astype(int) - 136)[..., None]
if a.sky:
    A = hdr(a.file); h, w, _ = A.shape; A = A[:h // 2]; L = A.sum(2); y, x = np.unravel_index(L.argmax(), L.shape); up = 90 - 180 * y / h
    A = np.roll(A, w // 2 - x, 1); A = A / max(np.median(A[int(h * .15):int(h * .44)].mean(2)), 1e-6) * .42; im = Image.fromarray((np.sqrt(np.clip(A / 6, 0, 1)) * 255 + .5).astype('u1')); W = a.size or 4096
    if W < w: im = im.resize((W, W // 4), Image.LANCZOS)
    im.save(src / f'{a.name}.jpg', quality=90); T[a.name] = {'file': f'{a.name}.jpg', 'data': True, 'source': a.source, 'licence': a.licence}
    print(f"sky\t{a.name}\tthe sun is {up:.0f} degrees up: sun: [0, {math.tan(math.radians(up)):.2f}, -1], sky: '{a.name}', skyStretch: 0")
else:
    for f, s, q in ((a.file, '', 84), (a.normal, '_n', 88), (a.rough, '_r', 80)):
        if not f: continue
        z = a.size or 1024; im = Image.open(f).convert('RGB'); im.thumbnail((z, z), Image.LANCZOS); im.save(src / f'{a.name}{s}.webp', quality=q, method=5); T[a.name + s] = {'file': f'{a.name}{s}.webp', 'source': a.source, 'licence': a.licence, **({'data': True} if s else {})}; print(f'surface\t{a.name}{s}\t{im.size[0]}x{im.size[1]}')
ip.write_text(json.dumps(idx, indent=1, ensure_ascii=False))
