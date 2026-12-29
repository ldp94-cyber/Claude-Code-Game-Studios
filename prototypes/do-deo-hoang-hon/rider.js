// PROTOTYPE - NOT FOR PRODUCTION
// Question: Cảm giác lao dốc và ôm cua sát đường có mượt và đã không?
// Date: 2026-12-29
'use strict';
// rider.js: the rider and the board. No canned clips: each stance is a set of targets (hips,
// chest, hands, look) that springs move between, and the arms and legs reach for them, so any
// stance flows into any other.
window.Riders = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
  const DECK = 0.135; // the top of the board, m
  // Targets in the board's frame: f forward, u up, r to the right (the way the chest faces).
  // hip place; T: hips to neck; C: which way the chest faces; hands: front (l) and back (r).
  const POSE = {
    stand: { hip: [-0.02, 0.93, -0.06], T: [0.05, 1, 0.04], C: [0.55, 0, 0.85], hl: [0.42, 0.98, 0.16], hr: [-0.42, 0.92, -0.02], look: [1, 0.0, 0.05] },
    ride: { hip: [-0.06, 0.74, -0.16], T: [0.36, 0.90, 0.24], C: [0.72, -0.25, 0.66], hl: [0.50, 0.80, 0.26], hr: [-0.42, 0.88, -0.10], look: [1, -0.04, 0.0] },
    tuck: { hip: [-0.17, 0.66, -0.10], T: [0.93, 0.36, 0.10], C: [0.36, -0.90, 0.24], hl: [-0.10, 0.83, -0.20], hr: [-0.16, 0.83, 0.10], look: [1, 0.02, 0.0] },
    heel: { hip: [-0.04, 0.46, -0.40], T: [0.32, 0.86, -0.10], C: [0.86, -0.18, 0.46], hl: [0.52, 0.80, -0.02], hr: [-0.30, 0.03, -0.86], look: [0.92, -0.05, -0.35] },
    toe: { hip: [-0.02, 0.50, 0.10], T: [0.30, 0.66, 0.66], C: [0.62, -0.62, 0.48], hl: [0.26, 0.03, 0.98], hr: [-0.62, 0.92, 0.06], look: [0.92, -0.05, 0.38] },
    fall: { hip: [0.05, 0.17, 0.0], T: [-0.93, 0.18, 0.1], C: [0.1, 0.95, 0.3], hl: [-0.35, 0.62, 0.52], hr: [-0.55, 0.45, -0.55], look: [0.4, 0.9, 0.2] },
    cheer: { hip: [-0.02, 0.92, -0.05], T: [-0.04, 1, 0.0], C: [0.62, 0.06, 0.78], hl: [0.44, 1.84, 0.12], hr: [-0.42, 1.80, 0.05], look: [0.9, 0.12, 0.3] },
  };
  const KEYS = ['hip', 'T', 'C', 'hl', 'hr', 'look'];
  let made = null;
  function parts() { // geometry shared by every rider
    if (made) return made;
    const M = window.PACK.rider, a = M.a, A = World.arr, P = A(a.P), full = {};
    const attr = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(A(a.N), 4, true), uv: new THREE.BufferAttribute(A(a.U), 2), skinIndex: new THREE.BufferAttribute(A(a.SI), 4), skinWeight: new THREE.BufferAttribute(A(a.SW), 4, true) }, ix = A(a.IX);
    for (const p of M.parts) { const g = new THREE.BufferGeometry(); for (const k in attr) g.setAttribute(k, attr[k]); g.setIndex(new THREE.BufferAttribute(ix.subarray(p.i0, p.i0 + p.in), 1)); g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2.2); full[p.name] = g; }
    // lighter copies: one for the rival, one whole body for shadows
    const join = (cell, names) => { const L = []; for (const k of names) for (const v of World.coarse(full[k], cell)) L.push(v); const g = new THREE.BufferGeometry(); for (const k in attr) g.setAttribute(k, attr[k]); g.setIndex(L); g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2.2); return g; };
    const lite = {}; for (const k in full) lite[k] = join(k === 'gloves' ? 0.012 : k === 'helmet' ? 0.024 : 0.021, [k]); full.gloves = join(0.006, ['gloves']); const shade = join(0.034, Object.keys(full).filter(k => k));
    return made = { M, full, lite, shade };
  }
  const print = (bg, ink, hot) => World.canvasTex(1024, 1024, (c, w, h) => { // the shirt; its back is the mirrored lower-u half
    c.fillStyle = bg; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, 430); c.scale(-1.15, 1.0); // mirrored: read from behind
    c.fillStyle = hot; c.beginPath(); c.arc(0, -40, 104, Math.PI, 0); c.fill();
    c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = 17; c.beginPath(); c.moveTo(-122, -34); c.lineTo(122, -34); c.stroke();
    c.lineWidth = 20; c.beginPath(); c.moveTo(-14, -34); c.bezierCurveTo(100, -8, 40, 24, -20, 30); c.bezierCurveTo(-120, 44, -90, 84, 0, 88); c.bezierCurveTo(130, 96, 96, 134, 10, 146); c.stroke();
    c.fillStyle = ink; c.font = '800 62px sans-serif'; c.textAlign = 'center'; c.fillText('ĐỔ ĐÈO', 0, 226); c.restore();
  });
  function wear(o) {
    const std = p => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...p }), wr = World.tex.wrinkle_n, cl = World.tex.cloth_n, tile = World.tile;
    const shirt = std({ map: print(o.shirt, o.ink, o.hot), normalMap: tile(wr, 1.5, 2.0), roughness: 0.86 }); shirt.normalScale.set(0.55, 0.55);
    const jeans = std({ color: o.jeans, normalMap: tile(wr, 0.8, 1.3), roughness: 0.9 }); jeans.normalScale.set(0.35, 0.35);
    jeans.onBeforeCompile = sh => { sh.uniforms.weave = { value: cl }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D weave;').replace('#include <color_fragment>', '#include <color_fragment>\n vec2 wu=vNormalMapUv; float fade=texture2D(weave,wu*1.1).x*0.5+texture2D(weave,wu*7.0).y*0.6; float crease=texture2D(normalMap,wu).y; diffuseColor.rgb*=0.62+0.60*fade; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+0.015,smoothstep(0.52,0.85,crease)*0.35);'); };
    return { skin: std({ color: o.skin, roughness: 0.62 }), gloves: std({ color: 0x15161a, roughness: 0.7, normalMap: tile(cl, 3, 3) }), shirt, jeans, shoes: std({ color: o.shoes, roughness: 0.75, normalMap: tile(cl, 3, 3) }), soles: std({ color: 0xcfc6b4, roughness: 0.8 }), helmet: std({ map: helmet(o.helmet, o.stripe), roughness: 0.24 }) };
  }
  const helmet = (a, b) => { const t = World.canvasTex(64, 8, (c) => { c.fillStyle = a; c.fillRect(0, 0, 64, 8); c.fillStyle = b; c.fillRect(0, 0, 7, 8); c.fillRect(57, 0, 7, 8); c.fillRect(25, 0, 14, 8); }); t.wrapS = THREE.RepeatWrapping; t.offset.x = 0; t.repeat.x = 1; return t; };

  function boardMesh(o) { // front is +Z here
    const g = new THREE.Group(), std = p => new THREE.MeshStandardMaterial(p), S = [], n = 26, m = 10;
    const P = [], U = [], I = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const z = (i / n - 0.5) * 1.02, q = Math.abs(z) / 0.51, w = 0.118 * Math.sqrt(Math.max(0, 1 - Math.pow(q, 5.5))) * (1 - 0.13 * Math.exp(-(((q - 0.74) / 0.16) ** 2))), x = (j / m * 2 - 1) * w;
      const y = DECK - 0.012 + 0.010 * (x / 0.118) ** 2 + 0.05 * World.smooth(0.72, 1, q) - (k ? 0.013 : 0); P.push(x, y, z); U.push(x * 4 + 0.5, z + 0.5);
    }
    const row = m + 1, off = (n + 1) * row; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * row + j; I.push(a, a + row, a + 1, a + 1, a + row, a + row + 1); const b = a + off; I.push(b, b + 1, b + row, b + 1, b + row + 1, b + row); }
    for (let i = 0; i < n; i++) for (const j of [0, m]) { const a = i * row + j, b = a + off; j ? I.push(a, a + row, b, b, a + row, b + row) : I.push(a, b, a + row, b, b + row, a + row); }
    const top = n * m * 6, d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); d.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); d.setIndex(I); d.computeVertexNormals(); d.addGroup(0, I.length, 0);
    g.add(new THREE.Mesh(d, std({ color: 0x1a1a1c, roughness: 0.92, side: THREE.DoubleSide, normalMap: World.tex.cloth_n })));
    const under = new THREE.Mesh(d, std({ color: o.wood, roughness: 0.4, side: THREE.DoubleSide })); under.scale.set(0.985, 1, 0.985); under.position.y = -0.006; g.add(under);
    const metal = std({ color: 0x9a9ea3, roughness: 0.32, metalness: 0.9 }), pu = std({ color: o.wheels, roughness: 0.38 }), wg = new THREE.CylinderGeometry(0.036, 0.036, 0.05, 20), core = new THREE.CylinderGeometry(0.017, 0.017, 0.053, 12); wg.rotateZ(Math.PI / 2); core.rotateZ(Math.PI / 2);
    const bag = { metal: [], pu: [] }, put = (k, q, x, y, z) => bag[k].push(q.clone().translate(x, y, z)), ax = new THREE.BoxGeometry(0.17, 0.022, 0.03), base = new THREE.BoxGeometry(0.055, 0.045, 0.085);
    for (const z of [0.36, -0.36]) { put('metal', ax, 0, 0.05, z); put('metal', base, 0, 0.083, z); for (const x of [-0.108, 0.108]) { put('pu', wg, x, 0.038, z); put('metal', core, x, 0.038, z); } }
    for (const [k, mat] of [['metal', metal], ['pu', pu]]) { const P = [], Nn = [], I = []; for (const q of bag[k]) { const o3 = P.length / 3; P.push(...q.attributes.position.array); Nn.push(...q.attributes.normal.array); for (const v of q.index.array) I.push(v + o3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); q.setIndex(I); g.add(new THREE.Mesh(q, mat)); }
    g.children.forEach((o2, i) => { o2.castShadow = i === 0 || i === 3; o2.receiveShadow = true; }); return g;
  }

  class Rider {
    constructor(look) {
      const { M, full, lite, shade } = parts(), body = look.lite ? lite : full; this.M = M; this.look = look; this.root = new THREE.Group(); this.body = new THREE.Group(); this.board = boardMesh(look); this.deck = new THREE.Group(); this.deck.add(this.board); this.root.add(this.deck, this.body); this.loose = null;
      this.bones = M.names.map(() => new THREE.Bone()); this.ix = Object.fromEntries(M.names.map((n, i) => [n, i])); this.H = M.heads.map(h => V(...h));
      M.parent.forEach((p, i) => { this.bones[i].position.copy(this.H[i]); if (p >= 0) { this.bones[i].position.sub(this.H[p]); this.bones[p].add(this.bones[i]); } else this.body.add(this.bones[i]); });
      const sk = new THREE.Skeleton(this.bones, this.H.map(h => new THREE.Matrix4().makeTranslation(-h.x, -h.y, -h.z))), mats = wear(look); this.flap = { value: 0 };
      for (const k in body) { const s = new THREE.SkinnedMesh(body[k], mats[k]); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.receiveShadow = true; this.body.add(s); }
      { const s = new THREE.SkinnedMesh(shade, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = true; this.body.add(s); }
      const flap = this.flap; for (const [m, amp, top] of [[mats.shirt, 0.016, 1.42], [mats.jeans, 0.008, 0.75]]) { const old = m.onBeforeCompile; m.onBeforeCompile = sh => { old(sh); sh.uniforms.time = World.shared.time; sh.uniforms.flap = flap; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float time, flap;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float lo=smoothstep(${top.toFixed(2)},${(top - 0.45).toFixed(2)},position.y); transformed+=objectNormal*lo*flap*${amp}*(sin(time*31.0+position.y*34.0+position.x*13.0)+0.7*sin(time*47.0-position.y*21.0+position.z*29.0)+0.6); }`); }; }
      this.p = {}; this.v = {}; for (const k of KEYS) { this.p[k] = V(...POSE.stand[k]); this.v[k] = V(0, 0, 0); }
      this.w = {}; for (const k in POSE) this.w[k] = 0; this.w.stand = 1; this.lean = 0; this.yaw = 0; this.t = Math.abs(look.phase || 0); this.quats = M.names.map(Q); this.pos = this.H.map(h => h.clone()); this.spin = 0;
    }
    // want: weights by stance; lean: radians, right positive; yaw: the board across the road, radians
    update(dt, { want, lean = 0, yaw = 0, speed = 0, rough = 0 }) {
      this.t += dt; const t = this.t, goal = V(0, 0, 0), sp = World.clamp(speed / 32, 0, 1); this.speed = speed;
      this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 11)); this.yaw += (yaw - this.yaw) * (1 - Math.exp(-dt * 10)); this.flap.value = sp;
      let sum = 0; for (const k in POSE) sum += want[k] || 0; sum = sum || 1;
      for (const k of KEYS) {
        goal.set(0, 0, 0); for (const n in POSE) if (want[n]) goal.addScaledVector(V(...POSE[n][k]), want[n] / sum);
        const w = k === 'hip' ? 9 : k === 'look' ? 13 : k[0] === 'h' ? 10.5 : 9.5, v = this.v[k], p = this.p[k]; // critically damped
        const a = goal.sub(p).multiplyScalar(w * w).addScaledVector(v, -2 * w); v.addScaledVector(a, dt); p.addScaledVector(v, dt);
      }
      this.rough = rough;
    }
    // a fall: the board is on its own, with weight, spin and a bounce, until the rider is up again
    kick(speed, side) { this.loose = { p: V(0, 0.05, 0), v: V(side * (1.1 + speed * 0.05), 1.7 + speed * 0.05, -2.2 - speed * 0.10), q: Q(), w: V(3 + speed * 0.12, side * 7, side * (5 + speed * 0.2)), t: 0 }; }
    fly(dt) {
      const o = this.loose; if (!o) return; o.t += dt; o.v.y -= 9.81 * dt; o.p.addScaledVector(o.v, dt);
      const a = o.w.length(); if (a > 1e-3) o.q.premultiply(Q().setFromAxisAngle(o.w.clone().divideScalar(a), a * dt));
      let low = 9, at = null; for (const [x, y, z] of [[0.11, 0, 0.5], [-0.11, 0, 0.5], [0.11, 0, -0.5], [-0.11, 0, -0.5], [0.11, 0.13, 0.4], [-0.11, 0.13, 0.4], [0.11, 0.13, -0.4], [-0.11, 0.13, -0.4]]) { const c = V(x, y - 0.06, z).applyQuaternion(o.q); if (o.p.y + 0.06 + c.y < low) { low = o.p.y + 0.06 + c.y; at = c; } }
      if (low < 0) { o.p.y -= low; if (o.v.y < 0) { const hit = -o.v.y; o.v.y = hit * 0.42; o.v.x *= 0.82; o.v.z *= 0.86; o.w.add(at.cross(V(-o.v.x * 0.6, hit * 2.6, -o.v.z * 0.6)).multiplyScalar(6)).multiplyScalar(0.72); if (hit < 0.6) o.w.multiplyScalar(0.8); } }
    }
    pose() { // place the bones for the frame about to be drawn
      const p = this.p, ix = this.ix, H = this.H, B = this.quats, X = this.pos, t = this.t, sp = World.clamp(this.speed / 32, 0, 1);
      // board frame -> body frame: chest faces +Z(r), left hand side is forward: x = f, y = u, z = r
      const lean = this.lean, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), rot = v => { const y = v.y * Math.cos(lean) - v.z * Math.sin(lean) * 1, z = v.z * Math.cos(lean) + v.y * Math.sin(lean); return v.set(v.x, y, z); };
      const j = (k, a, f) => a * (Math.sin(t * f + k * 1.7) + 0.6 * Math.sin(t * f * 1.73 + k * 4.1)), shake = 0.004 + 0.007 * sp + 0.03 * (this.rough || 0);
      const on = (f, r) => rot(V(f * cy - r * sy, DECK, f * sy + r * cy)); // a spot on the deck, turned with the board
      const hip = p.hip.clone(); hip.y += j(1, shake * 0.6, 13) + 0.006 * Math.sin(t * 2.1); hip.z += j(2, shake * 0.4, 9); rot(hip);
      const basis = (T, C) => { const y = T.clone().normalize(), z = C.clone().addScaledVector(y, -C.dot(y)).normalize(), x = y.clone().cross(z); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
      const T = rot(p.T.clone().normalize()), C = rot(p.C.clone().normalize()); T.x += j(3, shake * 0.8, 7); T.z += j(4, shake * 0.8, 6);
      const chest = basis(T, C), pel = basis(rot(V(p.T.x * 0.45, Math.max(p.T.y, 0.25) + 0.25 * (p.T.y > 0.2 ? 1 : 0), p.T.z * 0.5)), rot(V(p.C.x * 0.45, p.C.y * 0.3, Math.max(p.C.z, 0.2) + 0.35)));
      const set = (n, q) => { B[ix[n]].copy(q); }, place = n => { const i = ix[n], par = this.M.parent[i]; X[i].copy(H[i]).sub(H[par]).applyQuaternion(B[par]).add(X[par]); return X[i]; };
      X[0].copy(hip); set('pelvis', pel); const mid = u => pel.clone().slerp(chest, u);
      place('spine_01'); set('spine_01', mid(0.34)); place('spine_02'); set('spine_02', mid(0.7)); place('spine_03'); set('spine_03', chest);
      // the head looks down the road whatever the chest does
      const L = rot(p.look.clone().normalize()), up = V(0, 1, 0).lerp(V(0, Math.cos(lean), Math.sin(lean)), 0.35).addScaledVector(T, 0.25).normalize(), hx = up.clone().cross(L).normalize(), hy = L.clone().cross(hx), hq = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, L));
      hq.multiply(Q().setFromAxisAngle(V(1, 0, 0), 0.05 + j(5, shake * 0.8, 8))); place('neck_01'); set('neck_01', chest.clone().slerp(hq, 0.5)); place('head'); set('head', hq);
      const aim = (rest, pole0, dir, pole) => { // turns a limb's rest direction, and its hinge side, to a new one
        const fr = (y, k) => { const a = y.clone().normalize(), c = k.clone().addScaledVector(a, -k.dot(a)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, c, a.clone().cross(c))); }; return fr(dir, pole).multiply(fr(rest, pole0).invert()); };
      const limb = (a, b, c, target, pole, rest) => { // two bones and a hinge
        const A = place(a), l1 = H[ix[b]].distanceTo(H[ix[a]]), l2 = H[ix[c]].distanceTo(H[ix[b]]), d = target.clone().sub(A); let D = d.length(); const mx = (l1 + l2) * 0.997; if (D > mx) { d.multiplyScalar(mx / D); D = mx; } if (D < 0.14) { D = 0.14; d.setLength(D); }
        const u = d.clone().normalize(), k = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), ca = World.clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca), mid2 = A.clone().addScaledVector(u, l1 * ca).addScaledVector(k, l1 * sa), end = A.clone().add(d);
        set(a, aim(H[ix[b]].clone().sub(H[ix[a]]), rest, mid2.clone().sub(A), k)); X[ix[b]].copy(mid2); set(b, aim(H[ix[c]].clone().sub(H[ix[b]]), rest, end.clone().sub(mid2), k)); X[ix[c]].copy(end); return end;
      };
      const fallen = World.clamp(1 - (p.hip.y - 0.17) / 0.25, 0, 1);
      for (const [s, f, r, turn] of [['l', 0.27, -0.005, 0.72], ['r', -0.25, -0.01, 0.10]]) { // feet stay planted on the deck
        const hipJ = place('thigh_' + s), foot = on(f, r), a = this.yaw * -1 + turn, face = rot(V(Math.sin(turn) * cy - Math.cos(turn) * sy, 0, Math.sin(turn) * sy + Math.cos(turn) * cy)), un = rot(V(0, 1, 0));
        const fq = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(un.clone().cross(face).normalize(), un, face));
        const ank = V(0, H[ix['foot_' + s]].y + 0.012, H[ix['foot_' + s]].z - 0.05).applyQuaternion(fq).add(foot); if (fallen > 0) ank.lerp(V(0.75, 0.22, s === 'l' ? 0.18 : -0.2), fallen);
        const pole = face.clone().multiplyScalar(0.9).add(V(s === 'l' ? 0.75 : -0.12, 0.25, 0.2)); if (fallen > 0) pole.lerp(V(0.1, 1, 0), fallen); limb('thigh_' + s, 'calf_' + s, 'foot_' + s, ank, pole, V(s === 'l' ? 0.15 : -0.15, 0, 1)); set('foot_' + s, fq); place('ball_' + s); set('ball_' + s, fq);
      }
      for (const s of ['l', 'r']) {
        const tg = rot(p['h' + s].clone()); tg.x += j(s === 'l' ? 6 : 7, shake, 6.5); tg.y += j(s === 'l' ? 8 : 9, shake, 8); tg.y = Math.max(tg.y, 0.035);
        place('clavicle_' + s); const sg = s === 'l' ? 1 : -1, reach = tg.clone().sub(X[ix['clavicle_' + s]]).normalize(), rest = V(sg, 0, 0).applyQuaternion(chest); set('clavicle_' + s, Q().setFromUnitVectors(rest, rest.clone().lerp(reach, 0.28).normalize()).multiply(chest));
        const back = V(0.25 * sg, -0.55, -0.9).applyQuaternion(chest).addScaledVector(V(0, -1, 0), 0.3), end = limb('upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, tg, back, V(0.35 * sg, 0.25, -1)); void end;
        const low = World.clamp(1 - (tg.y - 0.03) / 0.22, 0, 1), hq2 = B[ix['lowerarm_' + s]].clone(); // a palm laid flat on the road
        if (low > 0) { const rd = H[ix['hand_' + s]].clone(), tip = V(...this.M.tips['hand_' + s]).sub(rd), flat = aim(tip, V(-sg, 0.2, 0.3), V(0.7, 0.05, sg * 0.35), V(0, 1, 0)); hq2.slerp(flat, low * 0.8); } set('hand_' + s, hq2);
      }
      this.M.parent.forEach((q, i) => { const b = this.bones[i]; if (q >= 0) { b.quaternion.copy(B[q]).invert().multiply(B[i]); b.position.copy(H[i]).sub(H[q]); } else { b.quaternion.copy(B[i]); b.position.copy(X[i]); } });
      // the board: tips with the lean, turns with the slide
      this.body.rotation.y = Math.PI / 2; this.board.rotation.set(0, 0, 0); this.board.rotation.order = 'YXZ'; this.board.rotation.y = Math.PI - this.yaw; this.board.rotation.z = lean * 0.72 * Math.cos(this.yaw);
      const o = this.loose; this.deck.position.set(0, 0, 0); this.deck.quaternion.identity(); if (o) { const back = World.smooth(o.end - 0.35, o.end, o.t); this.deck.quaternion.copy(o.q).slerp(Q(), back); this.deck.position.copy(o.p).add(V(0, 0.06, 0)).sub(V(0, 0.06, 0).applyQuaternion(this.deck.quaternion)).multiplyScalar(1 - back); }
    }
  }
  return { Rider, POSE };
})();
