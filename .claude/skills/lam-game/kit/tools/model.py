#!/usr/bin/env python3
"""model.py <game folder> <name> <file.glb|.gltf> [--tris 4000] [--low 500] [--height M] [--turn DEG]
         [--size 1024] [--source TEXT] [--licence ID]

Slim a still model down for a phone and add it to the game's .src/, for Kit.model and Kit.scatter.
One part per material, each with its colour, normal and roughness pictures. --height scales it to
metres; --turn turns it so its front faces -z. The bottom middle becomes its origin. A figure with
bones and clips is not for this tool: load it as /lam-game-3d says. Needs bpy (setup.sh).
"""
import argparse, json, math, pathlib
import bpy, numpy as np
from PIL import Image
a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('game'); a.add_argument('name'); a.add_argument('file')
a.add_argument('--tris', type=int, default=4000); a.add_argument('--low', type=int, default=500); a.add_argument('--height', type=float); a.add_argument('--turn', type=float, default=0); a.add_argument('--size', type=int, default=1024); a.add_argument('--source', default='unknown'); a.add_argument('--licence', default='CC0-1.0'); a = a.parse_args()
src = pathlib.Path(a.game) / '.src'; src.mkdir(exist_ok=True); ip = src / 'index.json'; idx = json.loads(ip.read_text()) if ip.exists() else {}
for k in ('textures', 'geo', 'models'): idx.setdefault(k, {})
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(pathlib.Path(a.file).resolve())); sc = bpy.context.scene
obs = [o for o in sc.objects if o.type == 'MESH']
if not obs: raise SystemExit('model: no mesh in ' + a.file)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.make_single_user(object=True, obdata=True)
if len(obs) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
def linked(n, name): # the picture behind an input, through a normal map or a split
    s = n.inputs.get(name); seen = 0
    while s and s.links and seen < 6:
        m = s.links[0].from_node; seen += 1
        if m.type == 'TEX_IMAGE': return m.image
        s = m.inputs.get('Color') or m.inputs.get('Image') or next((i for i in m.inputs if i.links), None)
def picture(img, key, part, q, ch=None):
    w, h = img.size; p = np.empty(w * h * 4, 'f4'); img.pixels.foreach_get(p); p = p.reshape(h, w, 4)[::-1]; p = np.repeat(p[..., ch:ch + 1], 3, 2) if ch is not None else p[..., :3]
    im = Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype('u1')); im.thumbnail((a.size, a.size), Image.LANCZOS); im.save(src / f'{key}.webp', quality=q, method=5); idx['textures'][key] = {'file': f'{key}.webp', 'source': a.source, 'licence': a.licence, **({'data': True} if part else {})}; return key
looks = []
for i, m in enumerate([s.material for s in o.material_slots] or [None]):
    d = {'name': m.name if m else 'all'}; n = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None; key = f'{a.name}_{i}' if len(o.material_slots) > 1 else a.name
    if n:
        lin = lambda x: 12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055
        d.update(color='#' + ''.join(f'{round(min(1, max(0, lin(c))) * 255):02x}' for c in n.inputs['Base Color'].default_value[:3]), roughness=round(n.inputs['Roughness'].default_value, 3), metalness=round(n.inputs['Metallic'].default_value, 3))
        c, nm, r = linked(n, 'Base Color'), linked(n, 'Normal'), linked(n, 'Roughness')
        if c: d['map'] = picture(c, key, 0, 84); d['color'] = '#ffffff'
        if nm: d['normalMap'] = picture(nm, key + '_n', 1, 88)
        if r: d['roughnessMap'] = picture(r, key + '_r', 1, 80, 1)
        if linked(n, 'Metallic'): d['metalness'] = 0
        e = n.inputs.get('Emission Strength'); ec = n.inputs.get('Emission Color')
        if e and ec and e.default_value > 0 and max(ec.default_value[:3]) > .01: d['emissive'] = '#' + ''.join(f'{round(min(1, lin(c)) * 255):02x}' for c in ec.default_value[:3]); d['emissiveIntensity'] = round(e.default_value, 2)
    looks.append(d)
base = o.data.copy(); V = np.empty(len(base.vertices) * 3, 'f4'); base.vertices.foreach_get('co', V); V = V.reshape(-1, 3); lo, hi = V.min(0), V.max(0); k = a.height / float(hi[2] - lo[2]) if a.height else 1; mid = np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]); t = math.radians(a.turn)
R = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
def slim(want, tag):
    o.data = base.copy(); me = o.data; me.calc_loop_triangles(); full = len(me.loop_triangles); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4 * float(max(hi - lo)); bpy.ops.object.modifier_apply(modifier='w')
    if want < full: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = want / full; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.active; parts = []; total = 0; cn = me.corner_normals
    for i, d in enumerate(looks):
        S, P, N, U, I = {}, [], [], [], []
        for tr in me.loop_triangles:
            if tr.material_index != i: continue
            for l, v in zip(tr.loops, tr.vertices):
                q = uv.data[l].uv if uv else (0, 0); n = cn[l].vector; key = (v, round(q[0], 4), round(q[1], 4), round(n[0], 1), round(n[1], 1), round(n[2], 1))
                if key not in S:
                    S[key] = len(P); p = R @ ((np.array(me.vertices[v].co) - mid) * k); w = R @ np.array(n); P.append((p[0], p[2], -p[1])); N.append((w[0], w[2], -w[1])); U.append((q[0], 1 - q[1]))
                I.append(S[key])
        if not I: continue
        total += len(I) // 3; n8 = np.concatenate([(np.clip(np.array(N), -1, 1) * 127).round().astype('i1'), np.zeros((len(N), 1), 'i1')], 1); g = f'{a.name}{tag}_{i}'; b = bytearray(); e = {'file': g + '.bin'}
        for c, z in (('P', np.array(P, 'f4')), ('N', n8), ('U', np.array(U, 'f4')), ('I', np.array(I, 'u4' if len(P) > 65535 else 'u2'))):
            while len(b) % 4: b.append(0)
            e[c] = [z.dtype.str[1:], len(b), int(z.size)]; b.extend(z.tobytes())
        (src / e['file']).write_bytes(b); idx['geo'][g] = e; parts.append({**d, 'geo': g})
    print(f'triangles\t{a.name}{tag}\t{total}'); return parts
idx['models'][a.name] = {'parts': slim(a.tris, ''), 'low': slim(a.low, '_low'), 'size': [round(float(x) * k, 2) for x in ((hi - lo)[[0, 2, 1]])], 'source': a.source, 'licence': a.licence}
ip.write_text(json.dumps(idx, indent=1, ensure_ascii=False)); print('model', a.name, 'size x,y,z m', idx['models'][a.name]['size'], 'parts', [p['name'] for p in looks], sep='\t')
