// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
// Scanned models and materials (CC0, assets/provenance.yaml), and the baker that joins hundreds of small shapes into a
// few drawn meshes, so a phone can hold the room. Without the packed files the game still draws, in plain shapes.
(function (root) {
'use strict';
const T = root.THREE;
const A = { on: false, surf: {}, model: {}, shared: new Set() };
const SURF = ['wood', 'planks', 'parquet', 'tiles', 'stone', 'velvet', 'plaster', 'leather', 'carpet'], MODEL = ['armchair', 'table', 'plant', 'frame', 'books'];
const CLASS = { // which scan covers which kind of surface; avg: its mean colour (linear) and roughness, divided out of the tint
  wood: { of: 'wood', avg: [0.25, 0.146, 0.083, 0.58], size: 1.3, bump: 1 }, stone: { of: 'stone', avg: [0.44, 0.34, 0.19, 0.5], size: 2.4, bump: 1.3 },
  cloth: { of: 'velvet', avg: [0.14, 0.14, 0.14, 0.72], size: 0.8, bump: 1 }, plain: { of: 'leather', bumpOnly: true, size: 0.55, bump: 0.35 }, smooth: {},
};
A.load = async function (q, step) {
  const all = [...SURF, ...MODEL]; let n = 0;
  await Promise.all(all.map(async name => {
    let g; try { g = await q.model(name + '.glb'); } catch (e) { throw new Error(name + '.glb'); }
    if (SURF.includes(name)) { g.scene.traverse(m => { if (m.isMesh) A.surf[name] = m.material; }); for (const k of ['map', 'normalMap', 'roughnessMap']) { const t = A.surf[name][k]; if (t) t.anisotropy = 4; } } else A.model[name] = parts(g.scene);
    step(++n / all.length);
  }));
  A.on = true;
};
function parts(scene) { // one float geometry per material
  scene.updateMatrixWorld(true); const by = new Map(), v = new T.Vector3(), nm = new T.Matrix3();
  scene.traverse(m => {
    if (!m.isMesh || m.material.transparent) return; if (!by.has(m.material)) by.set(m.material, { p: [], n: [], u: [] });
    const o = by.get(m.material), g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, c = I ? I.count : P.count; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < c; i++) { const k = I ? I.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(m.matrixWorld); o.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); if (U) { o.u.push(U.getX(k), U.getY(k)); } else o.u.push(0, 0); }
  });
  return [...by].map(([mat, o]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); A.shared.add(mat); return { geo: g, mat }; });
}
const tinted = {};
A.tint = (mat, color) => { const k = mat.uuid + color; if (!tinted[k]) { tinted[k] = mat.clone(); tinted[k].color.set(color); A.shared.add(tinted[k]); } return tinted[k]; };
// Draws every placing of a model at once. at: matrices, in the parent's space.
A.place = function (name, at, parent, { color, only } = {}) {
  if (!at.length) return;
  A.model[name].forEach((p, i) => { if (only != null && i !== only) return; const m = new T.InstancedMesh(p.geo, color ? A.tint(p.mat, color) : p.mat, at.length); at.forEach((x, k) => m.setMatrixAt(k, x)); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; m.frustumCulled = false; m.userData.art = true; parent.add(m); });
};
const baked = {};
function classMat(c, lit) {
  const k = c + (lit ? '!' : ''); if (baked[k] && baked[k].userData.on === A.on) return baked[k];
  const d = CLASS[c], s = A.on && d.of ? A.surf[d.of] : null, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  if (s) { m.normalMap = s.normalMap; m.normalScale.setScalar(d.bump); if (!d.bumpOnly) { m.map = s.map; m.roughnessMap = s.roughnessMap; } }
  if (lit) { m.color.set(lit); m.emissive.set(lit); m.emissiveIntensity = 0.75; }
  m.onBeforeCompile = h => { // each vertex carries its own roughness, metal and glow
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rme; varying vec3 vRme;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRme = rme;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRme;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * vRme.x, 0.04, 1.0);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vRme.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vRme.z;');
  };
  m.customProgramCacheKey = () => 'rme'; m.userData.on = A.on; A.shared.add(m); return (baked[k] = m);
}
// Trim lies last in the shape: it is drawn, but casts no shadow and the pointer looks past it.
function solidOnly(m, n) {
  const g = m.geometry, all = g.attributes.position.count; if (n === all) return;
  m.raycast = (ray, hits) => { if (!n) return; g.setDrawRange(0, n); T.Mesh.prototype.raycast.call(m, ray, hits); g.setDrawRange(0, Infinity); };
  if (!n) m.castShadow = false; m.onBeforeShadow = () => g.setDrawRange(0, n); m.onAfterShadow = () => g.setDrawRange(0, Infinity);
}
A.lit = c => classMat('plain', c);
// Joins the plain shapes under each root into one mesh a surface, put in `into`. Groups marked live, and things that can
// be picked, keep to themselves: a live group is joined within itself.
A.bake = function (roots, into, { plain = false, cast = true } = {}) {
  into.updateWorldMatrix(true, true); const inv = into.matrixWorld.clone().invert(), M = new T.Matrix4(), N = new T.Matrix3(), v = new T.Vector3(), n = new T.Vector3(), sc = new T.Vector3(), sz = new T.Vector3(), out = {}, gone = [], late = []; let seed = 0;
  const take = m => {
    const c = plain ? 'plain' : m.material.userData.surf, o = out[c] || (out[c] = { p: [], n: [], u: [], c: [], r: [] }), g = m.geometry, d = CLASS[c], P = g.attributes.position, Q = g.attributes.normal, I = g.index, count = I ? I.count : P.count;
    M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M); m.getWorldScale(sc); if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getSize(sz).multiply(sc);
    const col = m.material.color, a = A.on && d.avg, tint = a ? [col.r, col.g, col.b].map((x, i) => Math.min(2.5, (x * 0.75 + (col.r + col.g + col.b) / 12) * 1.7 / a[i])) : [col.r, col.g, col.b], rough = m.material.roughness / (a ? a[3] : 1), metal = m.material.metalness, glow = m.material.emissiveIntensity, shift = (seed++ * 0.37) % 1, S = 1 / (d.size || 1);
    for (let i = 0; i < count; i++) {
      const k = I ? I.getX(i) : i; v.fromBufferAttribute(P, k); n.fromBufferAttribute(Q, k); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z), ax = x > y && x > z ? 0 : y > z ? 1 : 2, e = [0, 1, 2].filter(j => j !== ax), w = [v.x * sc.x, v.y * sc.y, v.z * sc.z], s = [sz.x, sz.y, sz.z], long = s[e[0]] > s[e[1]] ? 0 : 1;
      o.u.push(w[e[1 - long]] * S + shift, w[e[long]] * S + shift * 1.7); v.applyMatrix4(M); o.p.push(v.x, v.y, v.z); n.applyMatrix3(N).normalize(); o.n.push(n.x, n.y, n.z); o.c.push(...tint); o.r.push(rough, metal, glow);
    }
  };
  const walk = (o, top) => {
    if (!top && o.userData.pick) return; if (!top && o.userData.live) { A.bake([o], o, { plain, cast }); return; }
    if (o.isMesh) { if (o.material.userData.surf && !o.userData.baked) (o.userData.trim ? late : gone).push(o); return; } o.children.slice().forEach(c => walk(c, false));
  };
  roots.forEach(r => walk(r, true)); gone.forEach(take); for (const k in out) out[k].solid = out[k].p.length / 3; late.forEach(take); [...gone, ...late].forEach(m => m.removeFromParent());
  return Object.entries(out).map(([c, o]) => { const g = new T.BufferGeometry(); for (const [k, a, z] of [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2], ['color', o.c, 3], ['rme', o.r, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, z)); const m = new T.Mesh(g, classMat(c)); m.castShadow = cast; m.receiveShadow = true; m.userData.baked = true; if (late.length) solidOnly(m, o.solid || 0); into.add(m); return m; });
};
root.ART = A;
})(window);
