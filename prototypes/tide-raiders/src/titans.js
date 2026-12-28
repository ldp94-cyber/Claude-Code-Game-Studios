// PROTOTYPE - NOT FOR PRODUCTION
import * as THREE from 'three';
import { Mesher, MAT, mesh, STEEL, DARK, BRASS, RUST, loft } from './models.js';
import { V } from './core.js';

/** Weak point housing: brass collar, glowing heart and a riveted guard. `s` = radius in metres. */
export function weakMesh(s, c = 0xff6a1c) {
  const g = new THREE.Group(), B = new Mesher(), L = new Mesher(), P = new Mesher();
  B.geo(new THREE.TorusGeometry(s, s * 0.17, 7, 18), BRASS); for (let i = 0; i < 6; i++) B.box(STEEL, s * 0.2, s * 0.75, s * 0.22, Math.cos(i * 1.047) * s * 1.22, Math.sin(i * 1.047) * s * 1.22, 0, 0, 0, i * 1.047 - 1.57); L.ball(c, s * 0.8, 0, 0, 0, 1, 1, 0.7, 12); for (let i = 0; i < 3; i++) P.box(DARK, s * 1.9, s * 0.1, s * 0.1, 0, 0, s * 0.62, 0, 0, i * 1.047);
  const l = new THREE.Mesh(L.build(), MAT.glow.clone()); l.name = 'heart'; g.add(mesh(B, MAT.metal), l, mesh(P, MAT.metal)); return g;
}

/** 1. Brinejaw: a scrap-iron shark the length of a ferry. */
export function brinejawMesh() {
  const g = new THREE.Group(), P = new Mesher(), B = new Mesher(), L = new Mesher();
  const h = loft(50, (s) => { const w = 5.4 * Math.pow(Math.sin(Math.min(1, s * 1.35 + 0.1) * 1.57), 0.9) * Math.pow(1 - Math.max(0, s - 0.55) / 0.5, 0.55) + 0.3; return [w * 0.6, w, 1.2, 5.6 * Math.pow(w / 5.7, 0.7) + 0.6, -4.5 * w / 5.7]; });
  h.skin(P, 0x56646b, 0x3e484d, 0x9b8c78, 22); h.mouth(P, 0.72, 0.985, -0.25, 0.42, 9, [0.75, 0.7, 0.022]);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = h.side(0.12 + i * 0.065, 0.45, s, 0.15); P.box(i % 2 ? RUST : 0x4a565c, 0.35, 3.6, 2.9, a[0], a[1], a[2], 0, 0, s * 0.42); for (const y of [-1.3, 1.3]) for (const z of [-1, 1]) B.rivet(a[0] + s * 0.4, a[1] + y, a[2] + z, 0.15); } P.box(0x46525a, 9, 0.5, 4, s * 8.2, 0, 4, 0, s * -0.55, s * -0.3); L.ball(0xffd23a, 0.55, ...h.side(0.76, 0.8, s, 0.0)); for (let i = 0; i < 8; i++) P.geo(new THREE.ConeGeometry(0.55, 2.2, 4), 0xefe5cb, s * (3.6 - i * 0.42), -0.6, 17.5 + i * 1.15, 0.2, 0, Math.PI); }
  // dorsal fin
  for (const s of [-1, 1]) { const q = (y, z) => [s * 0.25, y, z]; const a = [q(5, 4), q(5, -6), q(13.5, -6.5)]; s > 0 ? P.tri(0x56646b, ...a) : P.tri(0x56646b, a[0], a[2], a[1]); } P.box(BRASS, 0.7, 0.5, 14, 0, 9.2, -1.2, -0.7);
  const tail = new THREE.Group(), tp = new Mesher(); tp.box(0x46525a, 1, 9, 3.2, 0, 3.5, -4, -0.6); tp.box(0x46525a, 0.9, 6, 2.6, 0, -2.4, -3.4, 0.6); tp.box(RUST, 1.6, 2.4, 5, 0, 0.8, -1); tail.add(mesh(tp, MAT.paint)); tail.position.set(0, 0.5, -23); g.add(mesh(P, MAT.paint), mesh(B, MAT.metal), new THREE.Mesh(L.build(), MAT.glow), tail); g.rotation.order = 'YXZ'; return { g, tail };
}
/** 2. Kettle King: a floating keep of boilers wearing a crown of chimneys. */
export function kettleMesh() {
  const g = new THREE.Group(), P = new Mesher(), B = new Mesher(), L = new Mesher(), top = new THREE.Group(), tb = new Mesher(), tp = new Mesher();
  P.cyl(0x3f3732, 20, 17, 7, 0, 1.5, 0, 0, 0, 0, 18); P.cyl(0x5e2c1c, 20.6, 20.6, 1.4, 0, 4.4, 0, 0, 0, 0, 18); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; P.box(i % 2 ? 0x54504b : RUST, 6.2, 5, 0.6, Math.sin(a) * 20.1, 1.6, Math.cos(a) * 20.1, 0, a); for (const k of [-2.2, 0, 2.2]) B.rivet(Math.sin(a) * 20.5 + Math.cos(a) * k, 3.4, Math.cos(a) * 20.5 - Math.sin(a) * k, 0.24); P.geo(new THREE.ConeGeometry(1.1, 4, 4), 0xeee3c8, Math.sin(a) * 21.2, 2.2, Math.cos(a) * 21.2, 0, 0, Math.PI); }
  B.cyl(BRASS, 9.5, 12, 13, 0, 11.5, 0, 0, 0, 0, 20); for (const y of [6.5, 11, 16]) B.cyl(0x6e4a1e, 12.2 - (y - 5) * 0.2, 12.4 - (y - 5) * 0.2, 0.8, 0, y, 0, 0, 0, 0, 20); B.ball(BRASS, 9.6, 0, 18, 0, 1, 0.55, 1, 18);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; tb.cyl(0x2f2b29, 1.1, 1.4, 9, Math.sin(a) * 6.6, 25, Math.cos(a) * 6.6, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18, 10); tb.cyl(0xe0ae56, 1.8, 1.2, 1.3, Math.sin(a) * 7.5, 29.6, Math.cos(a) * 7.5, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18, 10); }
  for (const s of [-1, 1]) { tp.box(0x0f0b0a, 3.4, 1.8, 0.6, s * 3.4, 14, 10.2, 0, s * 0.3, s * 0.3); L.box(0xff5a1c, 2.4, 0.9, 0.7, s * 3.4, 13.9, 10.35, 0, s * 0.3, s * 0.3); } for (let i = 0; i < 7; i++) tp.geo(new THREE.ConeGeometry(0.8, 2.4, 4), 0xeee3c8, (i - 3) * 1.7, 9.6, 11 - Math.abs(i - 3) * 0.5, 0, 0, Math.PI);
  for (const s of [-1, 1]) { tb.cyl(0x33373a, 1, 1.2, 9, s * 8, 21.5, 7, 0.75, s * 0.3, 0, 10); tb.cyl(BRASS, 1.4, 1.3, 1.2, s * 9, 24.5, 10, 0.75, s * 0.3, 0, 10); }
  top.add(mesh(tb, MAT.metal), mesh(tp, MAT.paint), new THREE.Mesh(L.build(), MAT.glow)); g.add(mesh(P, MAT.paint), mesh(B, MAT.metal), top); g.rotation.order = 'YXZ'; return { g, top };
}
/** 3. Stormcrown: a walking oil derrick that learned lightning. */
export function stormMesh() {
  const g = new THREE.Group(), P = new Mesher(), B = new Mesher(), ring = new THREE.Group(), rb = new Mesher();
  P.box(0x4a4d54, 24, 3.4, 24, 0, 15, 0); P.box(0xa3761f, 25, 0.9, 25, 0, 16.4, 0); P.box(0x35373d, 16, 5, 16, 0, 19, 0, 0, 0.785); for (const s of [-1, 1]) for (const k of [-1, 1]) { P.cyl(0x54575e, 1.7, 2.3, 20, s * 11, 6.5, k * 11, k * -0.12, 0, s * 0.12, 9); P.cyl(0x8f2a1c, 3.4, 4.4, 3, s * 12, 0.5, k * 12, 0, 0, 0, 10); B.cyl(STEEL, 0.4, 0.4, 24, s * 11, 8, 0, 0.75 * k, 0, 0, 6); B.cyl(STEEL, 0.4, 0.4, 24, 0, 8, s * 11, 0, 0, 0.75 * k, 6); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, y = 21 + i * 2.1, w = 6 - i * 0.42; for (const a of [0, 1.57, 3.14, 4.71]) B.cyl(STEEL, 0.22, 0.22, 3.4, Math.sin(a) * w * 0.7, y, Math.cos(a) * w * 0.7, 0, a, s * 0.7, 5); }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; B.cyl(STEEL, 0.4, 0.6, 26, Math.sin(a) * 4, 33, Math.cos(a) * 4, -Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, 6); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; rb.geo(new THREE.ConeGeometry(0.9, 6.5, 5), BRASS, Math.sin(a) * 8, 3, Math.cos(a) * 8, Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); } rb.geo(new THREE.TorusGeometry(8, 0.8, 8, 30), 0xb58a35, 0, 0, 0, Math.PI / 2); rb.geo(new THREE.TorusGeometry(5.5, 0.4, 6, 24), 0x4fb7d8, 0, 1.8, 0, Math.PI / 2); ring.add(mesh(rb, MAT.metal)); ring.position.y = 45; g.add(mesh(P, MAT.paint), mesh(B, MAT.metal), ring); g.rotation.order = 'YXZ'; return { g, ring };
}
/** 4. Mother Kraken: a diving bell with six hydraulic arms. */
export function krakenMesh() {
  const g = new THREE.Group(), P = new Mesher(), B = new Mesher(), L = new Mesher();
  P.ball(0x5a3340, 13, 0, 6, 0, 1, 1.25, 1, 20); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; P.box(i % 2 ? 0x6b3b2c : 0x4a2c38, 5, 9, 0.8, Math.sin(a) * 12.6, 8, Math.cos(a) * 12.6, -0.12, a); for (const y of [4.5, 11.5]) for (const k of [-1.7, 1.7]) B.rivet(Math.sin(a) * 13.2 + Math.cos(a) * k, y, Math.cos(a) * 13.2 - Math.sin(a) * k, 0.28); }
  for (const y of [3, 13, 18]) { const r = Math.sqrt(Math.max(0, 1 - ((y - 6) / 16.25) ** 2)) * 13.3; B.geo(new THREE.TorusGeometry(r, 0.6, 7, 28), BRASS, 0, y, 0, Math.PI / 2); } for (const s of [-1, 1]) { B.geo(new THREE.TorusGeometry(2.2, 0.5, 7, 16), BRASS, s * 7.2, 15, 8.4, -0.3, s * 0.7); L.ball(0xffc42e, 1.9, s * 7, 15, 8.2, 1, 1, 0.8, 12); }
  for (let i = 0; i < 9; i++) P.geo(new THREE.ConeGeometry(0.9, 3.6, 4), 0xeee3c8, (i - 4) * 1.6, 5.2 - Math.abs(i - 4) * 0.2, 13.2 - Math.abs(i - 4) * 0.7, 0.2, 0, Math.PI); for (let i = 0; i < 5; i++) B.cyl(0x2f2b29, 0.8, 1, 6, Math.sin(i * 1.257) * 4, 23, Math.cos(i * 1.257) * 4, Math.cos(i * 1.257) * 0.3, 0, -Math.sin(i * 1.257) * 0.3, 8);
  g.add(mesh(P, MAT.paint), mesh(B, MAT.metal), new THREE.Mesh(L.build(), MAT.glow)); g.rotation.order = 'YXZ'; return { g };
}
/** One arm as N stacked segments; pose with poseArm. */
export function makeArm(n = 12) {
  const g = new THREE.Group(), segs = []; for (let i = 0; i < n; i++) { const r = 2.3 * (1 - i / (n + 2)), P = new Mesher(), B = new Mesher(); P.cyl(i % 2 ? 0x6b3b46 : 0x57303c, r * 0.88, r, 4.3, 0, 2, 0, 0, 0, 0, 9); B.cyl(BRASS, r * 1.08, r * 1.08, 0.6, 0, 0, 0, 0, 0, 0, 9); for (const s of [-1, 1]) B.cyl(0xe6d9bd, r * 0.3, r * 0.38, 0.5, s * r * 0.4, 2, r * 0.92, Math.PI / 2, 0, 0, 7); if (i === n - 1) P.geo(new THREE.ConeGeometry(r * 1.3, 5, 5), 0xeee3c8, 0, 6, 0); const s = new THREE.Group(); s.add(mesh(P, MAT.paint), mesh(B, MAT.metal)); segs.push(s); g.add(s); } return { g, segs };
}
const _d = V(), _up = V(0, 1, 0);
/** Lays the segments along a curve given by a list of points. */
export function poseArm(arm, pts) { const n = arm.segs.length, c = new THREE.CatmullRomCurve3(pts); let a = c.getPoint(0); for (let i = 0; i < n; i++) { const b = c.getPoint((i + 1) / n); const s = arm.segs[i]; s.position.copy(a); _d.subVectors(b, a); const l = _d.length(); s.quaternion.setFromUnitVectors(_up, _d.normalize()); s.scale.set(1, l / 4, 1); a = b; } }
