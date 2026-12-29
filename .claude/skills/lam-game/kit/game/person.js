// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
'use strict';
// person.js: a person who walks, runs, jumps and takes any stance. No canned clips: a stance is a
// set of targets (hips, chest, hands, feet, look) that springs move between, the walk and the run
// are worked out from the speed so the feet do not slide, and arms and legs reach for the targets.
// So anything flows into anything. Call update() every step and pose() before drawing.
window.People = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { clamp, mix, smooth } = Kit;
  // In metres, x to the person's left, y up, z the way they face. hip: its place; T: hips to neck;
  // C: which way the chest faces; hl, hr: hands; fl, fr: feet, on the ground at y 0; look: the eyes.
  const POSE = {
    stand: { hip: [0, 0.94, 0], T: [0, 1, 0.03], C: [0, 0, 1], hl: [0.27, 0.80, 0.08], hr: [-0.27, 0.80, 0.08], fl: [0.12, 0, 0.02], fr: [-0.12, 0, -0.03], look: [0, 0, 1] },
    ready: { hip: [0, 0.80, -0.06], T: [0, 0.93, 0.38], C: [0, -0.2, 1], hl: [0.36, 1.00, 0.30], hr: [-0.36, 1.00, 0.30], fl: [0.20, 0, 0.12], fr: [-0.20, 0, -0.14], look: [0, 0, 1] },
    crouch: { hip: [0, 0.48, -0.14], T: [0, 0.80, 0.62], C: [0, -0.5, 1], hl: [0.24, 0.52, 0.42], hr: [-0.24, 0.52, 0.42], fl: [0.14, 0, 0.14], fr: [-0.14, 0, -0.18], look: [0, 0.05, 1] },
    slide: { hip: [0, 0.24, -0.05], T: [0, 0.72, -0.70], C: [0, 0.5, 1], hl: [0.45, 0.32, -0.62], hr: [-0.42, 0.85, 0.02], fl: [0.10, 0.08, 0.86], fr: [-0.14, 0.10, 0.38], look: [0, 0.02, 1] },
    jump: { hip: [0, 0.96, 0], T: [0, 0.97, 0.24], C: [0, 0, 1], hl: [0.44, 1.42, 0.22], hr: [-0.42, 1.12, 0.10], fl: [0.11, 0.46, 0.34], fr: [-0.12, 0.22, -0.42], look: [0, -0.05, 1] },
    land: { hip: [0, 0.68, -0.08], T: [0, 0.88, 0.48], C: [0, -0.3, 1], hl: [0.50, 0.95, 0.10], hr: [-0.50, 0.95, 0.10], fl: [0.15, 0, 0.16], fr: [-0.15, 0, -0.10], look: [0, -0.02, 1] },
    fall: { hip: [0, 0.20, 0], T: [0.12, 0.22, -0.95], C: [0.1, 0.95, 0.2], hl: [0.55, 0.42, -0.40], hr: [-0.55, 0.50, -0.30], fl: [0.24, 0.10, 0.78], fr: [-0.20, 0.30, 0.66], look: [0, 0.9, 0.4] },
    cheer: { hip: [0, 0.94, 0], T: [0, 1, -0.04], C: [0, 0.06, 1], hl: [0.46, 1.86, 0.10], hr: [-0.46, 1.82, 0.08], fl: [0.17, 0, 0.02], fr: [-0.17, 0, -0.03], look: [0, 0.14, 1] },
    reach: { hip: [0, 0.94, 0.02], T: [0, 1, 0.10], C: [-0.15, 0, 1], hl: [0.27, 0.82, 0.06], hr: [-0.16, 1.36, 0.56], fl: [0.12, 0, 0.12], fr: [-0.12, 0, -0.10], look: [0, 0, 1] },
  };
  const KEYS = ['hip', 'T', 'C', 'hl', 'hr', 'fl', 'fr', 'look'];
  let made = null;
  function parts() { // shapes shared by everyone
    if (made) return made; const M = window.PACK.person, a = window.PACK.geo[M.geo], A = k => Kit.arr(a.file, a[k]), full = {};
    const at = { position: new THREE.BufferAttribute(A('P'), 3), normal: new THREE.BufferAttribute(A('N'), 4, true), uv: new THREE.BufferAttribute(A('U'), 2), skinIndex: new THREE.BufferAttribute(A('SI'), 4), skinWeight: new THREE.BufferAttribute(A('SW'), 4, true) }, ix = A('IX');
    const shape = I => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2.2); return g; };
    for (const p of M.parts) full[p.name] = shape(new THREE.BufferAttribute(ix.subarray(p.i0, p.i0 + p.in), 1));
    const join = (cell, names) => { const I = []; for (const k of names) for (const v of Kit.coarse(full[k], cell)) I.push(v); return shape(I); }, lite = {}; // lighter copies: for a crowd, and one whole body for shadows
    for (const k in full) lite[k] = join(k === 'gloves' ? 0.012 : k === 'helmet' ? 0.024 : 0.021, [k]); full.gloves = join(0.006, ['gloves']);
    return made = { M, full, lite, shade: join(0.034, Object.keys(full)) };
  }
  // The look: colours, hat 'helmet' | 'beanie' | 'none' (no hair was made: 'none' is a bare head),
  // gloves false for bare hands, print(ctx, w, h): draws on the back of the shirt, lite: far figures.
  const LOOK = { shirt: '#b8402e', jeans: '#4d5663', skin: '#b07a55', shoes: '#1c1d20', soles: '#cfc6b4', hat: 'beanie', hatColor: '#2b3036', stripe: null, gloves: '#15161a', print: null, lite: false };
  function wear(o) {
    const std = p => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...p }), wr = Kit.tex.wrinkle_n, cl = Kit.tex.cloth_n, tile = Kit.tile;
    const back = Kit.canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = o.shirt; c.fillRect(0, 0, w, h); if (o.print) { c.save(); c.translate(w / 2, 430); c.scale(-1.15, 1); o.print(c, w, h); c.restore(); } }); // mirrored: it is read from behind
    const shirt = std({ map: back, normalMap: tile(wr, 1.5, 2.0), roughness: 0.86 }); shirt.normalScale.set(0.55, 0.55);
    const jeans = std({ color: o.jeans, normalMap: tile(wr, 0.8, 1.3), roughness: 0.9 }); jeans.normalScale.set(0.35, 0.35);
    jeans.onBeforeCompile = sh => { sh.uniforms.weave = { value: cl }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D weave;').replace('#include <color_fragment>', '#include <color_fragment>\n vec2 wu=vNormalMapUv; float fade=texture2D(weave,wu*1.1).x*0.5+texture2D(weave,wu*7.0).y*0.6; float crease=texture2D(normalMap,wu).y; diffuseColor.rgb*=0.62+0.60*fade; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+0.015,smoothstep(0.52,0.85,crease)*0.35);'); };
    const hat = o.hat === 'helmet' ? std({ map: Kit.canvasTex(64, 8, c => { c.fillStyle = o.hatColor; c.fillRect(0, 0, 64, 8); if (o.stripe) { c.fillStyle = o.stripe; c.fillRect(0, 0, 7, 8); c.fillRect(57, 0, 7, 8); c.fillRect(25, 0, 14, 8); } }), roughness: 0.24 }) : std({ color: o.hatColor, normalMap: tile(cl, 9, 9), roughness: 0.95 });
    if (o.hat === 'helmet') hat.map.wrapS = THREE.RepeatWrapping; else hat.normalScale.set(1.6, 1.6);
    const skin = std({ color: o.skin, roughness: 0.62 });
    return { skin, gloves: o.gloves ? std({ color: o.gloves, roughness: 0.7, normalMap: tile(cl, 3, 3) }) : skin, shirt, jeans, shoes: std({ color: o.shoes, roughness: 0.75, normalMap: tile(cl, 3, 3) }), soles: std({ color: o.soles, roughness: 0.8 }), helmet: hat };
  }

  // One leg through one stride, u from 0 (it lands) to 1. Returns where the ankle's shoe is and how it tips.
  const leg = (u, duty, reach, lift, run) => {
    if (u < duty) { const k = u / duty, push = smooth(0.62, 1, k); return { z: mix(reach, -reach, k), y: 0.075 * run * push, tip: mix(-0.22 * (1 - smooth(0, 0.18, k)), 0.85, push * (0.55 + 0.45 * run)) }; }
    const k = (u - duty) / (1 - duty), up = Math.sin(Math.PI * Math.pow(k, 0.72));
    return { z: -reach * Math.cos(Math.PI * k) + 0.10 * run * Math.sin(Math.PI * k), y: 0.075 * run * (1 - k) + lift * up, tip: mix(0.85 * (0.55 + 0.45 * run), -0.22, smooth(0, 0.85, k)) };
  };

  class Person {
    // root: place it on the ground and turn it with root.rotation.y = -heading (heading 0 faces -z).
    constructor(look = {}) {
      this.look = { ...LOOK, ...look }; const { M, full, lite, shade } = parts(), o = this.look, body = o.lite ? lite : full; this.M = M; this.root = new THREE.Group(); this.body = new THREE.Group(); this.body.rotation.y = Math.PI; this.root.add(this.body);
      this.bones = M.names.map(() => new THREE.Bone()); this.ix = Object.fromEntries(M.names.map((n, i) => [n, i])); this.H = M.heads.map(h => V(...h));
      M.parent.forEach((p, i) => { this.bones[i].position.copy(this.H[i]); if (p >= 0) { this.bones[i].position.sub(this.H[p]); this.bones[p].add(this.bones[i]); } else this.body.add(this.bones[i]); });
      const sk = new THREE.Skeleton(this.bones, this.H.map(h => new THREE.Matrix4().makeTranslation(-h.x, -h.y, -h.z))), mats = wear(o); this.flap = { value: 0 }; this.mats = mats;
      for (const k in body) { if (k === 'helmet' && o.hat === 'none') continue; const s = new THREE.SkinnedMesh(body[k], mats[k]); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.receiveShadow = true; this.body.add(s); }
      { const s = new THREE.SkinnedMesh(shade, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = true; this.body.add(s); }
      const flap = this.flap; for (const [m, amp, top] of [[mats.shirt, 0.016, 1.42], [mats.jeans, 0.008, 0.75]]) { const old = m.onBeforeCompile; m.onBeforeCompile = sh => { old(sh); sh.uniforms.time = Kit.shared.time; sh.uniforms.flap = flap; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float time, flap;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float lo=smoothstep(${top.toFixed(2)},${(top - 0.45).toFixed(2)},position.y); transformed+=objectNormal*lo*flap*${amp}*(sin(time*31.0+position.y*34.0+position.x*13.0)+0.7*sin(time*47.0-position.y*21.0+position.z*29.0)+0.6); }`); }; }
      Kit.blob(this.root, 0.75, 0.75); this.p = {}; this.v = {}; for (const k of KEYS) { this.p[k] = V(...POSE.stand[k]); this.v[k] = V(0, 0, 0); }
      this.t = look.phase || 0; this.phase = 0; this.go = 0; this.speed = 0; this.lean = 0; this.turn = 0; this.B = M.names.map(Q); this.X = this.H.map(h => h.clone()); this.beat = 1;
    }
    // want: a stance by name, or weights {jump: 0.7, ready: 0.3}. speed: m/s over the ground, which
    // makes the walk or run (0 stands still). lean: radians to the right. air: true while off the
    // ground, so the stride stops. Returns true on the step a foot lands: play a footstep.
    update(dt, { want = 'stand', speed = 0, lean = 0, air = false } = {}) {
      this.t += dt; if (typeof want === 'string') want = { [want]: 1 }; const goal = V(0, 0, 0); let sum = 0; for (const k in want) { if (!POSE[k]) throw new Error('Không có tư thế ' + k); sum += want[k]; } sum = sum || 1;
      this.speed += (speed - this.speed) * (1 - Math.exp(-dt * 8)); this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 10)); const moving = !air && (want.stand || 0) / sum;
      this.go += ((moving ? clamp(this.speed / 0.5, 0, 1) * moving : 0) - this.go) * (1 - Math.exp(-dt * (moving ? 10 : 14))); this.flap.value = clamp(this.speed / 18 + (air ? 0.3 : 0), 0, 1);
      const beat = 0.62 + 0.42 * Math.sqrt(Math.max(this.speed, 0)), was = this.phase; if (!air) this.phase += dt * Math.min(beat, 2.05) * clamp(this.speed / 0.4, 0, 1); this.beat = Math.min(beat, 2.05);
      for (const k of KEYS) { // critically damped springs
        goal.set(0, 0, 0); for (const n in want) goal.addScaledVector(V(...POSE[n][k]), want[n] / sum); const w = k === 'hip' ? 13 : k[0] === 'f' ? 17 : k === 'look' ? 13 : 12, v = this.v[k], p = this.p[k], a = goal.sub(p).multiplyScalar(w * w).addScaledVector(v, -2 * w); v.addScaledVector(a, dt); p.addScaledVector(v, dt);
      }
      return this.go > 0.5 && Math.floor(this.phase * 2) !== Math.floor(was * 2);
    }
    stride() { // the walk or run at this moment, as targets
      const v = this.speed, run = smooth(1.9, 3.6, v), duty = mix(0.62, 0.32, run) - 0.09 * smooth(3.5, 7, v), reach = clamp(v * duty / this.beat / 2, 0.02, 0.46), f = this.phase % 1, a = leg(f, duty, reach, mix(0.09, 0.30, run) + 0.10 * smooth(4, 8, v), run), b = leg((f + 0.5) % 1, duty, reach, mix(0.09, 0.30, run) + 0.10 * smooth(4, 8, v), run);
      const sw = Math.cos(f * 2 * Math.PI), amp = clamp(v / 2.2, 0, 1), wide = mix(0.10, 0.055, run), arm = s => { // s 1: this hand is forward
        const k = s * 0.5 + 0.5; return { x: mix(0.27, mix(0.31, 0.17, k), run), y: mix(0.80 + 0.05 * k, mix(0.98, 1.24, k), run), z: mix(0.06 + 0.22 * s * amp, mix(-0.24, 0.36, k), run) }; }, l = arm(-sw), r = arm(sw);
      return { hip: V(0.018 * (1 - run) * Math.sin(f * 2 * Math.PI), mix(0.925, 0.84, run) + mix(0.014, 0.036, run) * -Math.cos((f - duty / 2) * 4 * Math.PI), 0.02 * run), T: V(0, 1, 0.05 + 0.05 * amp + 0.17 * run + 0.10 * smooth(5, 10, v)), C: V(-0.20 * sw * amp, -0.02, 1), hl: V(l.x, l.y, l.z), hr: V(-r.x, r.y, r.z), fl: V(wide, a.y, a.z), fr: V(-wide, b.y, b.z), look: V(0, -0.03, 1), tl: a.tip, tr: b.tip, tw: 0.13 * sw * amp };
    }
    pose() { // place the bones for the frame about to be drawn
      const ix = this.ix, H = this.H, B = this.B, X = this.X, t = this.t, g = this.stride(), k = this.go, p = {}; for (const n of KEYS) p[n] = this.p[n].clone().lerp(g[n], k);
      const tipL = g.tl * k, tipR = g.tr * k, j = (n, a, f) => a * (Math.sin(t * f + n * 1.7) + 0.6 * Math.sin(t * f * 1.73 + n * 4.1)), calm = 0.004;
      p.hip.y += 0.004 * Math.sin(t * 1.9); p.hip.z += j(2, calm * 0.5, 1.3); p.hl.y += j(6, calm, 1.7); p.hr.y += j(7, calm, 1.9); p.T.x += j(3, 0.006, 1.1);
      const basis = (T, C) => { const y = T.clone().normalize(), z = C.clone().addScaledVector(y, -C.dot(y)).normalize(), x = y.clone().cross(z); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
      const T = p.T.clone().normalize(), C = p.C.clone().normalize(), chest = basis(T, C), up = V(p.T.x * 0.45, Math.max(p.T.y, 0.25) + (p.T.y > 0.3 ? 0.25 : 0), p.T.z * 0.5), pel = basis(up, V(-p.C.x * 0.4 * k + p.C.x * 0.45 * (1 - k) + g.tw * k, p.C.y * 0.35, Math.max(Math.abs(p.C.z), 0.25)));
      const set = (n, q) => { B[ix[n]].copy(q); }, place = n => { const i = ix[n], u = this.M.parent[i]; X[i].copy(H[i]).sub(H[u]).applyQuaternion(B[u]).add(X[u]); return X[i]; }, mid = u => pel.clone().slerp(chest, u);
      X[0].copy(p.hip); set('pelvis', pel); place('spine_01'); set('spine_01', mid(0.34)); place('spine_02'); set('spine_02', mid(0.7)); place('spine_03'); set('spine_03', chest);
      const Lk = p.look.clone().normalize(), hu = V(0, 1, 0).addScaledVector(T, 0.35).normalize(), hx = hu.clone().cross(Lk).normalize(), hq = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, Lk.clone().cross(hx), Lk)).multiply(Q().setFromAxisAngle(V(1, 0, 0), 0.04 + j(5, 0.01, 0.9))); place('neck_01'); set('neck_01', chest.clone().slerp(hq, 0.5)); place('head'); set('head', hq);
      const fr = (y, q) => { const a = y.clone().normalize(), c = q.clone().addScaledVector(a, -q.dot(a)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, c, a.clone().cross(c))); }, aim = (rest, pole0, dir, pole) => fr(dir, pole).multiply(fr(rest, pole0).invert());
      const limb = (a, b, c, target, pole, rest) => { // two bones and a hinge that bends towards the pole
        const A = place(a), l1 = H[ix[b]].distanceTo(H[ix[a]]), l2 = H[ix[c]].distanceTo(H[ix[b]]), d = target.clone().sub(A); let D = d.length(); const mx = (l1 + l2) * 0.997; if (D > mx) { d.multiplyScalar(mx / D); D = mx; } if (D < 0.14) { D = 0.14; d.setLength(D); }
        const u = d.clone().normalize(), q = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), m = A.clone().addScaledVector(u, l1 * ca).addScaledVector(q, l1 * Math.sqrt(1 - ca * ca)), end = A.clone().add(d);
        set(a, aim(H[ix[b]].clone().sub(H[ix[a]]), rest, m.clone().sub(A), q)); X[ix[b]].copy(m); set(b, aim(H[ix[c]].clone().sub(H[ix[b]]), rest, end.clone().sub(m), q)); X[ix[c]].copy(end);
      };
      for (const [s, sg, tip] of [['l', 1, tipL], ['r', -1, tipR]]) {
        const f = p['f' + s], toe = 0.07 * sg * (1 - k), rise = clamp((f.y - 0.03) / 0.35, 0, 1) * (1 - k), q = Q().setFromEuler(new THREE.Euler(tip + rise * 0.55, toe, 0, 'YXZ')), an = H[ix['foot_' + s]], ball = H[ix['ball_' + s]];
        const pivot = tip > 0 ? V(0, 0, ball.z) : V(0, 0, an.z - 0.05), ank = V(0, an.y + 0.012, an.z).sub(pivot).applyQuaternion(q).add(pivot); ank.z -= an.z; ank.add(f); // rolls over the ball, lands on the heel
        limb('thigh_' + s, 'calf_' + s, 'foot_' + s, ank, V(0.12 * sg, 0.15, 1), V(0.10 * sg, 0, 1)); set('foot_' + s, q); place('ball_' + s); set('ball_' + s, tip > 0 ? Q().setFromEuler(new THREE.Euler(tip * 0.35, toe, 0, 'YXZ')) : q);
        const h = p['h' + s]; place('clavicle_' + s); const rest = V(sg, 0, 0).applyQuaternion(chest), to = h.clone().sub(X[ix['clavicle_' + s]]).normalize(); set('clavicle_' + s, Q().setFromUnitVectors(rest, rest.clone().lerp(to, 0.22).normalize()).multiply(chest));
        limb('upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, h, V(0.28 * sg, -0.45, -0.95).applyQuaternion(chest), V(0.35 * sg, 0.25, -1)); set('hand_' + s, B[ix['lowerarm_' + s]]);
      }
      this.M.parent.forEach((q, i) => { const b = this.bones[i]; if (q >= 0) { b.quaternion.copy(B[q]).invert().multiply(B[i]); b.position.copy(H[i]).sub(H[q]); } else { b.quaternion.copy(B[i]); b.position.copy(X[i]); } });
      this.body.rotation.z = this.lean; // the whole body leans into the turn, about the feet
    }
    // Where a hand or the head is in the world, to hold a thing there: 'hand_r', 'hand_l', 'head'.
    at(name, out = V(0, 0, 0)) { return out.copy(this.X[this.ix[name]]).applyMatrix4(this.body.matrixWorld); }
  }
  return { Person, POSE };
})();
