// PROTOTYPE - NOT FOR PRODUCTION
import * as THREE from 'three';
import { BOATS, PAINTS } from './config.js';
import { mulberry, clamp, lerp, smooth, V } from './core.js';

const col = new THREE.Color();
const STEEL = 0x5b5f63, DARK = 0x24211f, BRASS = 0xc8923a, RUST = 0x7a3a1e, SKIN = [0xb97a56, 0x8a5636, 0xd9a07a, 0x6b4028];

/** Accumulates coloured primitives into one non-indexed geometry. */
export class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  geo(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
    const P = g.attributes.position, N = g.attributes.normal; col.set(color);
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(col.r, col.g, col.b); const a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i)); if (a > b && a > c) this.u.push(P.getZ(i) * 0.23, P.getY(i) * 0.23); else if (b > c) this.u.push(P.getX(i) * 0.23, P.getZ(i) * 0.23); else this.u.push(P.getX(i) * 0.23, P.getY(i) * 0.23); }
    return this;
  }
  box(c, w, h, d, x, y, z, rx, ry, rz) { return this.geo(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  cyl(c, r0, r1, h, x, y, z, rx, ry, rz, seg = 10, open = false) { return this.geo(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), c, x, y, z, rx, ry, rz); }
  ball(c, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 9) { return this.geo(new THREE.SphereGeometry(r, seg, Math.max(4, (seg * 0.7) | 0)), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  tube(c, pts, r, seg = 6) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), pts.length * 4, r, seg), c); }
  tri(c, a, b, d) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); g.computeVertexNormals(); return this.geo(g, c); }
  quad(c, a, b, d, e) { return this.tri(c, a, b, d).tri(c, a, d, e); }
  rivet(x, y, z, r = 0.055, c = 0x8d8578) { return this.geo(new THREE.SphereGeometry(r, 5, 3), c, x, y, z); }
  get empty() { return !this.p.length; }
  build() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; }
}

/** Grimy scrap-metal texture: scratches, seams and rust runs. */
function grime() {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = mulberry(3); x.fillStyle = '#d8d4cc'; x.fillRect(0, 0, N, N);
  const wrap = (f) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { x.save(); x.translate(a, b); f(); x.restore(); } };
  for (let i = 0; i < 70; i++) { const X = r() * N, Y = r() * N, R = 15 + r() * 80, rust = r() < 0.5; wrap(() => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, rust ? 'rgba(128,66,32,.34)' : 'rgba(38,32,30,.3)'); g.addColorStop(1, 'rgba(60,40,30,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }); }
  for (let i = 0; i < 90; i++) { const X = r() * N, Y = r() * N, L = 20 + r() * 110; x.fillStyle = `rgba(${r() < 0.6 ? '110,52,24' : '30,26,24'},${0.1 + r() * 0.2})`; x.fillRect(X, Y, 1 + r() * 4, L); }
  for (let i = 0; i < 240; i++) { x.strokeStyle = r() < 0.6 ? 'rgba(255,250,240,.34)' : 'rgba(20,18,16,.3)'; x.lineWidth = 0.6 + r(); const X = r() * N, Y = r() * N, a = r() * 6.3, L = 5 + r() * 34; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); x.stroke(); }
  x.strokeStyle = 'rgba(16,13,12,.62)'; x.lineWidth = 3; for (const [a, b, c, d] of [[0, 150, 512, 150], [0, 370, 512, 370], [190, 0, 190, 150], [350, 150, 350, 370], [90, 370, 90, 512]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  for (let i = 0; i < 512; i += 32) for (const Y of [162, 382]) { x.fillStyle = 'rgba(24,20,18,.75)'; x.beginPath(); x.arc(i + 9, Y + 1.5, 4.4, 0, 7); x.fill(); x.fillStyle = 'rgba(240,232,214,.8)'; x.beginPath(); x.arc(i + 8, Y, 3.2, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function flagTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 80; const x = cv.getContext('2d'); x.fillStyle = '#17120f'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#e8dcc2';
  x.beginPath(); x.ellipse(60, 30, 19, 17, 0, 0, 7); x.fill(); x.fillRect(49, 40, 22, 14); x.lineWidth = 6; x.strokeStyle = '#e8dcc2'; x.beginPath(); x.moveTo(26, 52); x.lineTo(94, 74); x.moveTo(94, 52); x.lineTo(26, 74); x.stroke();
  x.strokeStyle = '#c8923a'; x.lineWidth = 5; x.fillStyle = '#17120f'; for (const a of [51, 69]) { x.beginPath(); x.arc(a, 30, 6.5, 0, 7); x.fill(); x.stroke(); } x.fillStyle = '#17120f'; for (const a of [54, 60, 66]) x.fillRect(a, 46, 2, 8);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const MAT = {};
export function initMaterials() {
  const map = grime();
  MAT.paint = new THREE.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: 1.4, metalness: 0.32, roughness: 0.55 });
  MAT.metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.92, roughness: 0.33 });
  MAT.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.85, side: THREE.DoubleSide });
  MAT.rock = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.95, flatShading: true });
  MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  MAT.flag = new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.9 });
}
const mesh = (m, mat, shadow = true) => { const o = new THREE.Mesh(m.build(), mat); o.castShadow = o.receiveShadow = shadow; return o; };

/** Lofted hull. shape(s) for s in 0(stern)..1(bow) returns [halfWidthDeck, halfWidthChine, chineY, deckY, keelY]. */
function loft(L, shape, off = 0) {
  const at = (s) => { const [w, c, cy, dy, ky] = shape(s); return { z: (s - 0.46) * L, w, c, cy, dy, ky }; };
  const side = (s, v, sgn, out = 0) => { const a = at(s); return [off + sgn * (lerp(a.c, a.w, v) + out), lerp(a.cy, a.dy, v), a.z + out * (s > 0.85 ? 0.8 : 0)]; };
  return {
    side, at,
    skin(m, hull, deck, belly, n = 16) {
      for (let i = 0; i < n; i++) {
        const s0 = i / n, s1 = (i + 1) / n, a = at(s0), b = at(s1);
        for (const g of [1, -1]) {
          const f = (c, p, q, r, t) => (g < 0 ? m.quad(c, p, q, r, t) : m.quad(c, p, t, r, q));
          f(hull, side(s0, 0, g), side(s1, 0, g), side(s1, 1, g), side(s0, 1, g)); f(belly, [off, a.ky, a.z], [off, b.ky, b.z], side(s1, 0, g), side(s0, 0, g)); f(deck, side(s0, 1, g), side(s1, 1, g), [off, b.dy + 0.04, b.z], [off, a.dy + 0.04, a.z]);
        }
      }
      const a = at(0); for (const g of [1, -1]) { const q = [side(0, 0, g), side(0, 1, g), [off, a.dy, a.z], [off, a.ky, a.z]]; g < 0 ? m.quad(hull, ...q) : m.quad(hull, q[0], q[3], q[2], q[1]); }
    },
    /** Shark mouth: a dark red gash with two rows of painted teeth on each side, and an angry eye. */
    mouth(m, s0, s1, v0, v1, n, eye) {
      for (const g of [1, -1]) {
        const T = (c, a, b, d) => (g < 0 ? m.tri(c, a, b, d) : m.tri(c, a, d, b)), Q = (c, a, b, d, e) => { T(c, a, b, d); T(c, a, d, e); };
        const jaw = (s) => { const k = Math.pow((s - s0) / (s1 - s0), 0.6); return [lerp((v0 + v1) / 2 + 0.1, v0, k), lerp((v0 + v1) / 2 + 0.1, v1, k)]; };
        for (let i = 0; i < n; i++) {
          const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n), ja = jaw(a), jb = jaw(b), mid = (a + b) / 2, jm = jaw(mid), gap = (jm[1] - jm[0]) * 0.62;
          Q(0x7d0f0c, side(a, ja[0], g, 0.02), side(b, jb[0], g, 0.02), side(b, jb[1], g, 0.02), side(a, ja[1], g, 0.02));
          T(0xf3ead2, side(a, ja[1], g, 0.05), side(mid, jm[1] - gap, g, 0.05), side(b, jb[1], g, 0.05)); if (i < n - 1) { const c = lerp(s0, s1, (i + 1.5) / n), jc = jaw(c); T(0xf3ead2, side(mid, jm[0], g, 0.06), side(c, jc[0], g, 0.06), side(b, jb[0] + gap * 0.8, g, 0.06)); }
        }
        if (eye) { const [s, , r] = eye, v = 0.8; Q(0xffd23a, side(s - r, v - 0.02, g, 0.04), side(s + r, v - 0.17, g, 0.04), side(s + r * 0.8, v - 0.02, g, 0.04), side(s - r, v + 0.17, g, 0.04)); Q(0x120d0b, side(s, v - 0.1, g, 0.06), side(s + r * 0.45, v - 0.13, g, 0.06), side(s + r * 0.45, v + 0.02, g, 0.06), side(s, v + 0.08, g, 0.06)); }
      }
    },
  };
}

/** A riveted armour plate that can be torn off. */
function plate(list, c, w, h, x, y, z, ry = 0, rz = 0, rx = 0) {
  const m = new Mesher(); m.box(c, w, h, 0.12, 0, 0, 0); m.box(DARK, w * 0.92, 0.08, 0.15, 0, -h * 0.12, 0.02);
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) m.rivet((i / 4 - 0.5) * w * 0.88, s * h * 0.38, 0.075, 0.06);
  const o = mesh(m, MAT.paint); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.name = 'plate'; list.push(o);
}
/** Goggle-wearing pirate, about 1.7 m tall, facing +z. hat: 0 bandana, 1 tricorn, 2 leather cap. */
function pirate(C, B, x, y, z, coat, hat, seed, sit = 0) {
  const sk = SKIN[seed % 4];
  C.cyl(0x2b211b, 0.2, 0.25, 0.55 - sit, x, y + 0.3, z); C.cyl(coat, 0.21, 0.3, 0.68, x, y + 0.9 - sit, z, 0, 0, 0, 8); C.box(0x3a2416, 0.62, 0.1, 0.4, x, y + 0.66 - sit, z);
  for (const s of [-1, 1]) { C.cyl(coat, 0.09, 0.1, 0.6, x + s * 0.3, y + 0.98 - sit, z + 0.22, 1.15, 0, s * -0.25, 6); C.ball(sk, 0.1, x + s * 0.24, y + 0.86 - sit, z + 0.5); }
  const h = y + 1.46 - sit; C.ball(sk, 0.2, x, h, z, 1, 1.12, 1.05); C.cyl(0x8f2a1c, 0.21, 0.25, 0.14, x, h - 0.24, z); if (seed % 3 === 0) C.ball(0x3b2114, 0.17, x, h - 0.15, z + 0.09, 1, 1, 0.8);
  if (hat === 1) { C.cyl(0x1d1614, 0.2, 0.24, 0.2, x, h + 0.2, z); C.cyl(0x1d1614, 0.44, 0.4, 0.05, x, h + 0.12, z, 0, 0, 0, 3); C.cyl(BRASS, 0.245, 0.245, 0.05, x, h + 0.15, z); } else if (hat === 2) { C.ball(0x4a2d1a, 0.225, x, h + 0.05, z, 1, 1, 1.05); C.box(0x4a2d1a, 0.08, 0.26, 0.2, x + 0.2, h - 0.08, z); C.box(0x4a2d1a, 0.08, 0.26, 0.2, x - 0.2, h - 0.08, z); } else { C.ball(seed % 2 ? 0xa3281c : 0x25605e, 0.222, x, h + 0.06, z, 1, 0.95, 1.05); C.tri(0xa3281c, [x, h + 0.1, z - 0.2], [x - 0.1, h - 0.2, z - 0.42], [x + 0.12, h - 0.12, z - 0.42]); }
  C.cyl(0x241a14, 0.216, 0.216, 0.07, x, h + 0.03, z, 0, 0, 0, 10); for (const s of [-1, 1]) { B.cyl(BRASS, 0.085, 0.095, 0.09, x + s * 0.088, h + 0.03, z + 0.2, Math.PI / 2, 0, 0, 9); C.cyl(0x47c9c0, 0.062, 0.062, 0.02, x + s * 0.088, h + 0.03, z + 0.25, Math.PI / 2, 0, 0, 9); }
}
/** Exposed V8 with headers, scoop and brass stacks. */
function v8(P, B, x, y, z, s, stacks) {
  P.box(0x3a3836, 0.8 * s, 0.6 * s, 1.5 * s, x, y + 0.3 * s, z); for (const g of [-1, 1]) { B.box(0x9a9da0, 0.34 * s, 0.4 * s, 1.4 * s, x + g * 0.42 * s, y + 0.68 * s, z, 0, 0, g * -0.7); B.box(0xa83420, 0.3 * s, 0.14 * s, 1.35 * s, x + g * 0.56 * s, y + 0.88 * s, z, 0, 0, g * -0.7); for (let i = 0; i < 4; i++) B.cyl(BRASS, 0.075 * s, 0.075 * s, 0.6 * s, x + g * 0.74 * s, y + 0.5 * s, z + (i - 1.5) * 0.36 * s, 0, 0, g * 0.9, 6); }
  B.box(0xb9bcc0, 0.46 * s, 0.34 * s, 0.8 * s, x, y + 1.0 * s, z); B.box(0xc8923a, 0.62 * s, 0.26 * s, 0.5 * s, x, y + 1.28 * s, z + 0.1 * s); P.box(0x0d0b0a, 0.5 * s, 0.17 * s, 0.04, x, y + 1.29 * s, z + 0.36 * s); B.cyl(0x77797c, 0.26 * s, 0.26 * s, 0.1 * s, x, y + 0.42 * s, z + 0.82 * s, Math.PI / 2); B.cyl(0x77797c, 0.15 * s, 0.15 * s, 0.1 * s, x + 0.28 * s, y + 0.8 * s, z + 0.82 * s, Math.PI / 2); B.cyl(DARK, 0.04, 0.04, 0.5 * s, x + 0.14 * s, y + 0.6 * s, z + 0.86 * s, 0, 0, -0.6);
  return stacks.map(([a, b, c, ax, ay, az]) => { B.tube(BRASS, [[a, b, c], [lerp(a, ax, 0.5), lerp(b, ay, 0.15), lerp(c, az, 0.55)], [ax, ay, az]], 0.13 * s, 8); const d = V(ax - a, ay - b, az - c).normalize(); B.cyl(0xe0ae56, 0.2 * s, 0.15 * s, 0.3 * s, ax, ay, az, d.z * 1.2, 0, -d.x * 1.2, 8); return [ax, ay, az]; });
}
const guard = (B, x, y, z, w) => { for (const s of [-1, 1]) B.cyl(STEEL, 0.035, 0.035, 1, x + s * w, y + 0.5, z, 0, 0, 0, 5); B.cyl(STEEL, 0.035, 0.035, w * 2, x, y + 0.98, z, 0, 0, Math.PI / 2, 5); };

const SHAPES = {
  razorjaw(m) {
    const { P, B, C, c, plates } = m, h = loft(12.6, (s) => { const t = Math.pow(1 - s, 0.72); const w = s < 0.45 ? 1.55 : 1.62 * Math.pow(1 - (s - 0.45) / 0.55, 0.8) + 0.05; return [w, w * 0.72 * (0.6 + 0.4 * t), 0.05 + s * s * 0.6, 1.0 + s * s * 0.75, -0.6 + s * s * s * 1.5]; });
    h.skin(P, c.hull, c.deck, 0x4e1a12); h.mouth(P, 0.6, 0.965, 0.14, 0.72, 9, [0.66, 0.93, 0.055]);
    P.box(c.trim, 0.5, 0.1, 5.2, 0, 1.36, 3.4, -0.085); P.box(c.hull, 2, 0.75, 2.3, 0, 1.35, -0.4); P.box(DARK, 1.6, 0.6, 0.08, 0, 1.95, 0.85, -0.55); B.box(STEEL, 1.7, 0.08, 0.1, 0, 2.2, 0.66);
    for (const s of [-1, 1]) { P.box(c.trim, 0.14, 1.9, 1.5, s * 1.5, 1.8, -5.0, -0.5, 0, s * -0.35); P.box(c.accent, 0.16, 0.4, 1.0, s * 1.8, 2.6, -5.5, -0.5, 0, s * -0.35); }
    m.ex = v8(P, B, 0, 1.05, -3.1, 1.15, [[0.8, 1.6, -2.6, 1.65, 2.2, -4.9], [-0.8, 1.6, -2.6, -1.65, 2.2, -4.9], [0.8, 1.6, -3.3, 1.35, 2.75, -5.1], [-0.8, 1.6, -3.3, -1.35, 2.75, -5.1]]);
    for (const s of [-1, 1]) { plate(plates, c.hull, 2.1, 0.85, s * 1.62, 0.75, 0.9, s * 1.52); plate(plates, STEEL, 1.9, 0.8, s * 1.62, 0.72, -1.5, s * 1.57); plate(plates, RUST, 1.8, 0.75, s * 1.6, 0.72, -3.8, s * 1.57, 0.06); } plate(plates, c.trim, 1.3, 1.1, 0, 1.35, 2.6, 0, 0, -1.45);
    pirate(C, B, 0.45, 1.25, 0.05, 0x5a3a22, 2, 1, 0.35);
  },
  ironhog(m) {
    const { P, B, C, c, plates } = m, h = loft(10.6, (s) => { const w = s < 0.75 ? 2.5 : 2.5 - (s - 0.75) * 3.2; return [w, w * 0.9, 0.0 + (s > 0.7 ? (s - 0.7) * 1.8 : 0), 1.55 + (s > 0.8 ? 0.3 : 0), -0.75 + (s > 0.7 ? (s - 0.7) * 2.4 : 0)]; });
    h.skin(P, c.hull, c.deck, 0x33211a); h.mouth(P, 0.64, 0.97, 0.12, 0.62, 5);
    // plow with teeth
    for (const s of [-1, 1]) { P.box(STEEL, 3.1, 1.9, 0.26, s * 1.35, 0.95, 6.15, -0.22, s * 0.42); P.box(c.trim, 3.1, 0.22, 0.34, s * 1.37, 1.85, 6.4, -0.22, s * 0.42); for (let i = 0; i < 4; i++) { const x = s * (0.35 + i * 0.7); P.geo(new THREE.ConeGeometry(0.27, 0.95, 4), 0xeee3c8, x, 0.95, 6.98 - Math.abs(x) * 0.44, Math.PI / 2 + 0.1); } for (let i = 0; i < 5; i++) B.rivet(s * (0.3 + i * 0.58), 1.55, 6.6 - (0.3 + i * 0.58) * 0.44, 0.09); B.cyl(STEEL, 0.13, 0.13, 2.4, s * 1.4, 1.1, 5.0, Math.PI / 2 - 0.1); }
    // slab wheelhouse
    P.box(c.hull, 3.2, 1.6, 2.9, 0, 2.35, -0.7); P.box(c.trim, 3.5, 0.18, 3.2, 0, 3.2, -0.7); for (let i = 0; i < 5; i++) P.box(0x0d0c0c, 0.44, 0.5, 0.06, (i - 2) * 0.6, 2.65, 0.76); for (let i = 0; i < 6; i++) B.cyl(STEEL, 0.05, 0.05, 0.75, (i - 2.5) * 0.6, 2.65, 0.84, 0, 0, 0, 5); for (const s of [-1, 1]) P.box(0x0d0c0c, 0.06, 0.45, 1.6, s * 1.61, 2.65, -0.7);
    m.ex = v8(P, B, 0, 1.6, -3.5, 1.35, [[1.0, 2.2, -3.0, 1.75, 4.6, -3.2], [-1.0, 2.2, -3.0, -1.75, 4.6, -3.2], [1.0, 2.2, -3.8, 1.75, 4.1, -4.1], [-1.0, 2.2, -3.8, -1.75, 4.1, -4.1]]);
    for (const s of [-1, 1]) { plate(plates, STEEL, 2.6, 1.35, s * 2.62, 0.95, 2.2, s * 1.57); plate(plates, RUST, 2.6, 1.35, s * 2.64, 0.95, -0.7, s * 1.57, -0.04); plate(plates, c.trim, 2.3, 1.3, s * 2.62, 0.95, -3.4, s * 1.57, 0.03); P.cyl(0x191716, 0.62, 0.62, 0.34, s * 2.72, 1.75, 0.8, 0, 0, Math.PI / 2, 12); } plate(plates, STEEL, 2.4, 1.0, 0, 1.75, 3.2, 0, 0, -1.4); plate(plates, RUST, 1.7, 0.9, 0.6, 2.2, 0.85);
    pirate(C, B, 1.2, 1.5, -5.0 + 2.6, 0x35424a, 0, 2); pirate(C, B, -1.6, 1.55, 2.4, 0x6a2a20, 1, 3);
  },
  stormcat(m) {
    const { P, B, C, c, plates } = m;
    for (const s of [-1, 1]) { const h = loft(11.2, (t) => { const w = t < 0.55 ? 0.62 : 0.62 * Math.pow(1 - (t - 0.55) / 0.45, 0.7) + 0.03; return [w, w * 0.8, 0.0 + t * t * 0.5, 0.95 + t * t * 0.55, -0.6 + t * t * t * 1.2]; }, s * 2.15); h.skin(P, c.hull, c.trim, 0x24312f); h.mouth(P, 0.66, 0.97, 0.12, 0.75, 6, [0.7, 0.98, 0.05]); }
    P.box(c.deck, 4.5, 0.22, 5.8, 0, 1.12, -0.4); for (const z of [2.4, 0.2, -2.6]) B.cyl(STEEL, 0.14, 0.14, 4.6, 0, 0.85, z, 0, 0, Math.PI / 2, 8); P.box(c.hull, 1.9, 0.75, 1.7, 0, 1.55, 1.5); P.box(c.accent, 1.96, 0.2, 1.76, 0, 1.75, 1.5);
    // caged airboat fan
    const fan = new Mesher(); for (let i = 0; i < 3; i++) fan.box(0xd9b25e, 0.32, 1.95, 0.08, Math.sin((i * 2.094)) * -0.95, Math.cos(i * 2.094) * 0.95, 0, 0, 0.35, i * 2.094); fan.cyl(BRASS, 0.2, 0.26, 0.4, 0, 0, 0, Math.PI / 2); const f = mesh(fan, MAT.metal); f.position.set(0, 3.15, -3.9); f.name = 'spinz'; m.extra.push(f);
    for (const z of [-3.45, -4.35]) B.geo(new THREE.TorusGeometry(2.15, 0.09, 6, 26), BRASS, 0, 3.15, z); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.cyl(STEEL, 0.035, 0.035, 0.95, Math.cos(a) * 2.15, 3.15 + Math.sin(a) * 2.15, -3.9, Math.PI / 2, 0, 0, 4); if (i < 6) B.cyl(STEEL, 0.025, 0.025, 4.3, 0, 3.15, -4.4, 0, 0, a, 4); }
    for (const s of [-1, 1]) { P.box(c.trim, 0.12, 2.6, 1.1, s * 0.75, 3.1, -5.0, 0, s * 0.1); P.box(c.accent, 0.14, 0.4, 1.12, s * 0.75, 4.0, -5.0, 0, s * 0.1); B.cyl(STEEL, 0.07, 0.07, 2.6, s * 1.2, 2.0, -2.8, 0.75, 0, 0, 6); }
    m.ex = v8(P, B, 0, 1.25, -2.0, 1.05, [[0.8, 1.8, -1.6, 2.3, 2.1, -3.2], [-0.8, 1.8, -1.6, -2.3, 2.1, -3.2]]);
    for (const s of [-1, 1]) { plate(plates, c.hull, 2.2, 0.8, s * 2.82, 0.7, 0.7, s * 1.57); plate(plates, STEEL, 2.1, 0.8, s * 2.82, 0.68, -1.8, s * 1.57, 0.05); plate(plates, RUST, 1.7, 0.7, s * 2.8, 0.66, -4.1, s * 1.57); } plate(plates, c.trim, 1.8, 0.7, 0, 1.5, 2.45); plate(plates, STEEL, 1.5, 0.9, 1.3, 1.35, 0.1, 0, 0, -1.5);
    pirate(C, B, 1.2, 1.2, 0.0, 0x7a4a1a, 0, 1); pirate(C, B, -1.5, 1.2, -0.9, 0x2f3a5a, 2, 0);
  },
  widowfin(m) {
    const { P, B, C, c, plates } = m, h = loft(13.4, (s) => { const w = 0.15 + 0.95 * Math.sin(Math.min(1, s * 1.5 + 0.28) * 1.57) * Math.pow(1 - Math.max(0, s - 0.4) / 0.62, 0.9); return [w, w * 0.8, 0.45 + s * 0.25, 1.35 + s * 0.35, 0.0 + s * 0.35]; });
    h.skin(P, c.hull, c.deck, 0x1d1b22); h.mouth(P, 0.64, 0.955, 0.1, 0.7, 7, [0.68, 0.96, 0.045]);
    // spider arms and foils
    for (const s of [-1, 1]) { for (const z of [2.6, 0.2, -2.8]) { B.tube(STEEL, [[s * 0.7, 1.2, z], [s * 1.9, 2.2, z - 0.2], [s * 3.1, 0.55, z - 0.5]], 0.13, 6); B.ball(BRASS, 0.22, s * 1.9, 2.17, z - 0.2); } const o = loft(7.6, (t) => { const w = 0.34 * Math.sin(Math.min(1, t * 1.4 + 0.3) * 1.57) * Math.pow(1 - Math.max(0, t - 0.5) / 0.52, 0.8) + 0.03; return [w, w * 0.8, 0.05 + t * 0.2, 0.62 + t * 0.35, -0.3 + t * 0.4]; }, s * 3.2); const before = P.p.length; o.skin(P, c.trim, c.deck, 0x1d1b22, 8); for (let i = before + 2; i < P.p.length; i += 3) P.p[i] -= 0.8; B.box(STEEL, 0.1, 1.3, 0.6, s * 3.2, -0.5, 0.8); B.box(STEEL, 0.1, 1.3, 0.6, s * 3.2, -0.5, -2.8); }
    // sail fin
    for (const [z, hh, w] of [[-2.2, 2.7, 1.5], [-3.5, 2.0, 1.3], [-4.7, 1.35, 1.1]]) { const a = [0, 1.4, z + w], b = [0, 1.4, z - 0.4], t = [0, 1.4 + hh, z - 1.1]; for (const s of [-1, 1]) { const q = (p) => [p[0] + s * 0.06, p[1], p[2]]; s > 0 ? P.tri(c.accent, q(a), q(b), q(t)) : P.tri(c.accent, q(a), q(t), q(b)); } B.cyl(BRASS, 0.05, 0.07, Math.hypot(hh, w + 1.1), 0, 1.4 + hh / 2, z + (w - 1.1) / 2, -Math.atan2(w + 1.1, hh), 0, 0, 6); }
    B.geo(new THREE.TorusGeometry(0.5, 0.09, 6, 16), 0x4fb7d8, 0, 1.75, -1.0, Math.PI / 2); B.geo(new THREE.TorusGeometry(0.38, 0.08, 6, 16), 0x4fb7d8, 0, 2.05, -1.0, Math.PI / 2);
    m.ex = v8(P, B, 0, 0.95, -4.9, 0.85, [[0.6, 1.5, -4.6, 1.15, 1.7, -6.6], [-0.6, 1.5, -4.6, -1.15, 1.7, -6.6]]);
    for (const s of [-1, 1]) { plate(plates, c.hull, 1.9, 0.75, s * 1.12, 1.0, 0.9, s * 1.5); plate(plates, STEEL, 1.8, 0.7, s * 1.14, 0.95, -1.5, s * 1.6); plate(plates, c.trim, 2.0, 0.55, s * 3.56, 0.4, -0.7, s * 1.57); plate(plates, RUST, 1.5, 0.5, s * 3.56, 0.36, -3.0, s * 1.57, 0.06); }
    pirate(C, B, 0, 1.3, 2.0, 0x23232b, 1, 2, 0.4);
  },
  boiler(m) {
    const { P, B, C, c, plates } = m, h = loft(11.8, (s) => { const w = 1.75 * Math.pow(Math.sin(clamp(s * 0.95 + 0.22, 0, 1) * Math.PI * 0.5), 0.6) * Math.pow(1 - Math.max(0, s - 0.6) / 0.43, 0.65) + 0.05; return [w, w * 0.78, 0.0 + s * s * 0.5, 1.25 + s * s * 0.7, -0.75 + s * s * s * 1.2]; });
    h.skin(P, c.hull, c.deck, 0x2e1c14); h.mouth(P, 0.64, 0.97, 0.12, 0.66, 7, [0.68, 0.95, 0.05]);
    // brass boiler, dome and chimney
    B.cyl(BRASS, 1.12, 1.12, 4.3, 0, 2.25, -1.7, Math.PI / 2, 0, 0, 18); for (const z of [-3.7, -2.4, -1.0, 0.3]) B.cyl(0x6e4a1e, 1.18, 1.18, 0.16, 0, 2.25, z, Math.PI / 2, 0, 0, 18); B.ball(BRASS, 1.1, 0, 2.25, 0.45, 1, 1, 0.45, 16); P.cyl(0x1b1614, 0.5, 0.5, 0.08, 0, 2.2, 0.96, Math.PI / 2, 0, 0, 12); m.G.cyl(0xff7a20, 0.36, 0.36, 0.1, 0, 2.2, 0.97, Math.PI / 2, 0, 0, 10); for (let i = 0; i < 3; i++) P.box(0x1b1614, 0.08, 0.8, 0.06, (i - 1) * 0.24, 2.2, 1.04);
    B.ball(0xd9a54a, 0.45, 0, 3.3, -2.6, 1, 1.1, 1); B.cyl(0x34302d, 0.42, 0.34, 3.4, 0, 4.6, -1.0, -0.08, 0, 0, 12); B.cyl(BRASS, 0.62, 0.42, 0.45, 0, 6.3, -0.87, -0.08, 0, 0, 12); for (const y of [3.9, 5.1]) B.cyl(BRASS, 0.44, 0.44, 0.12, 0, y, -1.0, -0.08, 0, 0, 12); B.cyl(BRASS, 0.09, 0.09, 0.7, 0.6, 3.3, -0.2, 0, 0, 0, 6); B.tube(BRASS, [[0.9, 2.6, -3.4], [1.5, 3.1, -3.9], [1.5, 2.6, -4.9]], 0.12); B.tube(BRASS, [[-0.9, 2.6, -3.4], [-1.5, 3.1, -3.9], [-1.5, 2.6, -4.9]], 0.12); m.ex = [[0, 6.6, -0.85], [1.5, 2.6, -5], [-1.5, 2.6, -5]];
    // paddlewheels
    for (const s of [-1, 1]) { const w = new Mesher(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; w.box(0x6b4526, 1.0, 0.5, 0.1, 0, Math.sin(a) * 1.35, Math.cos(a) * 1.35, -a + Math.PI / 2); w.box(STEEL, 0.08, 0.1, 1.5, 0.4, Math.sin(a) * 0.7, Math.cos(a) * 0.7, -a); w.box(STEEL, 0.08, 0.1, 1.5, -0.4, Math.sin(a) * 0.7, Math.cos(a) * 0.7, -a); } w.cyl(BRASS, 0.2, 0.2, 1.2, 0, 0, 0, 0, 0, Math.PI / 2); const o = mesh(w, MAT.paint); o.position.set(s * 2.4, 1.0, -1.7); o.name = 'spinx'; m.extra.push(o); for (const k of [-0.62, 0.62]) B.geo(new THREE.TorusGeometry(1.78, 0.1, 5, 16, Math.PI), BRASS, s * 2.4 + k, 1.0, -1.7, 0, Math.PI / 2, 0); P.geo(new THREE.CylinderGeometry(1.82, 1.82, 1.2, 14, 1, true, 0, Math.PI), c.hull, s * 2.4, 1.02, -1.7, 0, 0, Math.PI / 2, 1, 1, 1); }
    for (const s of [-1, 1]) { plate(plates, STEEL, 1.9, 0.95, s * 1.78, 0.85, 1.4, s * 1.57); plate(plates, RUST, 1.7, 0.9, s * 1.6, 0.95, 3.2, s * 1.3, 0.05); plate(plates, c.trim, 1.7, 1.2, s * 3.08, 1.3, -1.7, s * 1.57); plate(plates, c.hull, 1.4, 0.8, s * 1.5, 0.8, -4.2, s * 1.7); }
    P.box(0x5a3a20, 2.2, 0.8, 0.2, 0, 1.6, -4.6); pirate(C, B, 0, 1.2, -5.0 + 0.9, 0x3f2a1c, 1, 3); pirate(C, B, 1.0, 1.35, 1.7, 0x6a4a2a, 0, 0);
  },
};
function gunMesh(kind) {
  const B = new Mesher(), P = new Mesher(), X = new Mesher(), R = new Mesher();
  B.cyl(STEEL, 0.55, 0.66, 0.34, 0, 0, 0, 0, 0, 0, 12); P.box(DARK, 0.5, 0.55, 0.9, 0, 0.35, -0.1);
  if (kind === 'mg') { for (const s of [-1, 1]) { R.cyl(0x3d4043, 0.07, 0.07, 2.2, s * 0.24, 0.5, 1.3, Math.PI / 2, 0, 0, 7); R.cyl(0x6c7075, 0.12, 0.12, 0.9, s * 0.24, 0.5, 0.9, Math.PI / 2, 0, 0, 8); R.cyl(BRASS, 0.11, 0.09, 0.2, s * 0.24, 0.5, 2.4, Math.PI / 2, 0, 0, 7); P.box(0x5c3a1e, 0.3, 0.45, 0.6, s * 0.62, 0.45, 0.05); } }
  else if (kind === 'flak') { R.cyl(0x3d4043, 0.17, 0.2, 2.5, 0, 0.5, 1.5, Math.PI / 2, 0, 0, 10); R.cyl(BRASS, 0.3, 0.24, 0.5, 0, 0.5, 2.8, Math.PI / 2, 0, 0, 10); P.box(RUST, 1.5, 1.1, 0.14, 0, 0.6, 0.5, -0.1); P.box(0x0d0c0c, 0.6, 0.14, 0.16, 0.0, 0.95, 0.5, -0.1); R.cyl(BRASS, 0.34, 0.34, 0.4, 0, 0.3, -0.1, 0, 0, Math.PI / 2, 12); }
  else if (kind === 'gatling') { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; X.cyl(0x54585c, 0.055, 0.055, 2.2, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, Math.PI / 2, 0, 0, 6); } X.cyl(BRASS, 0.25, 0.25, 0.12, 0, 0, 0.8, Math.PI / 2, 0, 0, 12); X.cyl(BRASS, 0.25, 0.25, 0.12, 0, 0, -0.2, Math.PI / 2, 0, 0, 12); R.cyl(STEEL, 0.32, 0.32, 0.5, 0, 0.5, 0.25, Math.PI / 2, 0, 0, 12); P.cyl(0x7d2f1c, 0.42, 0.42, 0.4, 0.62, 0.35, 0, 0, 0, Math.PI / 2, 12); }
  else if (kind === 'spike') { R.box(0x3d4043, 0.12, 0.24, 4.4, -0.14, 0.5, 2.1); R.box(0x3d4043, 0.12, 0.24, 4.4, 0.14, 0.5, 2.1); for (let i = 0; i < 6; i++) R.geo(new THREE.TorusGeometry(0.24, 0.05, 5, 12), i % 2 ? 0x4fb7d8 : BRASS, 0, 0.5, 0.7 + i * 0.62); R.cyl(BRASS, 0.09, 0.09, 0.8, 0.26, 0.82, 0.3, Math.PI / 2, 0, 0, 8); }
  else { for (const s of [-1, 1]) { R.cyl(BRASS, 0.27, 0.21, 1.7, s * 0.34, 0.5, 1.0, Math.PI / 2, 0, 0, 10); R.cyl(0x6e4a1e, 0.31, 0.31, 0.14, s * 0.34, 0.5, 1.8, Math.PI / 2, 0, 0, 10); R.cyl(0x0c0a09, 0.19, 0.19, 0.05, s * 0.34, 0.5, 1.87, Math.PI / 2, 0, 0, 10); } }
  const C = new Mesher(); pirate(C, B, 0, -0.35, -0.95, kind === 'spike' ? 0x4a2f55 : 0x7a5a30, kind === 'flak' ? 2 : 0, kind.length);
  const g = new THREE.Group(), pit = new THREE.Group(); pit.name = 'pitch'; g.add(mesh(B, MAT.metal), mesh(P, MAT.paint), mesh(C, MAT.cloth)); pit.add(mesh(R, MAT.metal)); if (!X.empty) { const x = mesh(X, MAT.metal); x.name = 'gat'; x.position.set(0, 0.5, 1.4); pit.add(x); } g.add(pit); g.name = 'turret'; return g;
}
const cache = {};
/** Builds (or clones) a boat. Returns a Group with userData {plates, spin, turret, pitch, ex}. */
export function makeBoat(kind, paint) {
  const key = kind + paint;
  if (!cache[key]) {
    const m = { P: new Mesher(), B: new Mesher(), C: new Mesher(), G: new Mesher(), c: PAINTS[paint], plates: [], extra: [], ex: [] }; SHAPES[kind](m);
    const g = new THREE.Group(); g.add(mesh(m.P, MAT.paint), mesh(m.B, MAT.metal), mesh(m.C, MAT.cloth)); if (!m.G.empty) g.add(new THREE.Mesh(m.G.build(), MAT.glow)); for (const p of m.plates) g.add(p); for (const e of m.extra) g.add(e);
    const t = gunMesh(BOATS[kind].gun); t.position.set(...BOATS[kind].turret); g.add(t);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95, 6, 1), MAT.flag), top = { razorjaw: 3.9, ironhog: 5.2, stormcat: 6.2, widowfin: 4.6, boiler: 4.3 }[kind], z = { razorjaw: -1.6, ironhog: -2.0, stormcat: -3.4, widowfin: -4.4, boiler: -5.0 }[kind]; f.geometry.rotateY(Math.PI / 2); f.geometry.translate(0, 0, -0.78); f.position.set(0, top, z); f.name = 'flag'; g.add(f); const pole = new Mesher(); pole.cyl(STEEL, 0.035, 0.05, 2.6, 0, top - 0.8, z, 0, 0, 0, 5); g.add(mesh(pole, MAT.metal)); g.userData.ex = m.ex; cache[key] = g;
  }
  const g = cache[key].clone(); const u = (g.userData = { ex: cache[key].userData.ex, plates: [], spin: [], turret: null, pitch: null, flag: null }); g.traverse((o) => { if (o.name === 'plate') u.plates.push(o); else if (o.name === 'spinz' || o.name === 'spinx') u.spin.push(o); else if (o.name === 'turret') u.turret = o; else if (o.name === 'pitch') u.pitch = o; else if (o.name === 'gat') u.gat = o; else if (o.name === 'flag') u.flag = o; });
  g.rotation.order = 'YXZ'; return g;
}

// ---------- small props ----------
export function makeProp(kind) {
  if (cache[kind]) return cache[kind].clone();
  const P = new Mesher(), B = new Mesher(), L = new Mesher();
  if (kind === 'mine') { P.ball(0x2a2624, 0.9, 0, 0, 0, 1, 1, 1, 10); for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.6, 0.6, 0.5], [-0.6, 0.6, -0.5], [0.6, 0.6, -0.5], [-0.6, 0.6, 0.5]]) { const v = V(...d).normalize(); B.cyl(BRASS, 0.09, 0.12, 0.4, v.x * 1.02, v.y * 1.02, v.z * 1.02, v.z * 1.57, 0, -v.x * 1.57, 6); } L.ball(0xff2a12, 0.22, 0, 1.25, 0); }
  else if (kind === 'torp') { B.cyl(0x8d9296, 0.32, 0.32, 3, 0, 0, 0, Math.PI / 2); P.ball(0xb03018, 0.32, 0, 0, 1.5, 1, 1, 1.5); P.box(0xd9a441, 1.1, 0.06, 0.4, 0, 0, -1.4); P.box(0xd9a441, 0.06, 1.1, 0.4, 0, 0, -1.4); L.ball(0xff8a30, 0.24, 0, 0, -1.6); }
  else if (kind === 'drone') { P.ball(0x6b6f55, 0.42, 0, 0, 0, 1, 0.7, 1.3); for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { B.box(STEEL, 0.9, 0.06, 0.08, s * 0.5, 0.1, z, 0, s * z * -0.7); B.geo(new THREE.TorusGeometry(0.42, 0.05, 5, 12), BRASS, s * 0.95, 0.16, z, Math.PI / 2); } B.cyl(DARK, 0.06, 0.06, 0.8, 0, -0.22, 0.6, Math.PI / 2); L.ball(0x5ff0e0, 0.12, 0.15, 0.06, 0.5); L.ball(0x5ff0e0, 0.12, -0.15, 0.06, 0.5); }
  else if (kind === 'decoy') { P.cyl(0xc4582a, 0.9, 1.3, 0.8, 0, 0.3, 0); B.cyl(STEEL, 0.06, 0.06, 2.6, 0, 1.8, 0); P.box(0xefe3c6, 0.08, 1.2, 2.4, 0, 1.6, 0); L.ball(0xffd24a, 0.3, 0, 3.2, 0); }
  else if (kind === 'crate') { P.box(0x7a5128, 1.7, 1.3, 1.7, 0, 0.4, 0); for (const s of [-1, 1]) { P.box(0x4a2f18, 1.8, 0.2, 0.2, 0, 0.95, s * 0.8); P.box(0x4a2f18, 0.2, 0.2, 1.8, s * 0.8, 0.95, 0); B.cyl(BRASS, 0.42, 0.42, 1.9, s * 1.25, 0, 0, Math.PI / 2, 0, 0, 10); } L.box(0x59f0b0, 0.2, 0.9, 0.1, 0, 0.4, 0.87); L.box(0x59f0b0, 0.7, 0.2, 0.1, 0, 0.4, 0.88); L.box(0x59f0b0, 0.2, 0.9, 0.1, 0, 0.4, -0.87); L.box(0x59f0b0, 0.7, 0.2, 0.1, 0, 0.4, -0.88); }
  const g = new THREE.Group(); if (!P.empty) g.add(mesh(P, MAT.paint)); if (!B.empty) g.add(mesh(B, MAT.metal)); if (!L.empty) g.add(new THREE.Mesh(L.build(), MAT.glow)); cache[kind] = g; return g.clone();
}

// ---------- islands ----------
/** Rocky island. r0 = nominal radius; edge(angle) gives the shoreline used for collision. */
export function makeIsland(x, z, r0, H, seed) {
  const r = mulberry(seed), ph = Array.from({ length: 12 }, () => r() * 6.283);
  const edge = (a) => r0 * (1 + 0.16 * Math.sin(a * 2 + ph[0]) + 0.1 * Math.sin(a * 3 + ph[1]) + 0.055 * Math.sin(a * 7 + ph[2]));
  const stacks = Array.from({ length: 3 + ((r() * 3) | 0) }, () => ({ a: r() * 6.283, d: r() * 0.55, w: 0.26 + r() * 0.26, h: 0.3 + r() * 0.6 }));
  const nz = (X, Z) => Math.sin(X * 0.21 + ph[3]) * Math.sin(Z * 0.19 + ph[4]) * 0.5 + Math.sin(X * 0.47 + ph[5] + Z * 0.2) * Math.sin(Z * 0.53 + ph[6]) * 0.3 + Math.sin(X * 1.1 + ph[7]) * Math.sin(Z * 1.23 + ph[8]) * 0.16;
  const hAt = (X, Z) => { const d = Math.hypot(X, Z), a = Math.atan2(X, Z), t = d / edge(a); let h = smooth(1.02, 0.72, t) * 0.32; for (const s of stacks) { const q = Math.hypot(X - Math.sin(s.a) * s.d * r0, Z - Math.cos(s.a) * s.d * r0) / (s.w * r0); h += s.h * smooth(1.35, 0.35, q + nz(X, Z) * 0.22); } h = h * H + nz(X, Z) * H * 0.13 * smooth(1.05, 0.8, t); const st = H * 0.13, k = h / st, f = Math.floor(k); h = lerp(h, (f + smooth(0.55, 0.95, k - f)) * st, 0.65); return t > 1 ? 1.5 - (t - 1) * r0 * 0.7 : Math.max(1.5, h + 1.5); };
  const A = 60, R = 24, P = [], C = [], c1 = new THREE.Color(), rock = [0x5a4a44, 0x6d574b, 0x473b3a].map((k) => new THREE.Color(k)), wet = new THREE.Color(0x1e1a1a), moss = new THREE.Color(0x4d5630), pt = (i, j) => { const a = (i / A) * 6.283185, d = (j / R) * edge(a) * 1.16, w = 0.35 * (r0 / R) * Math.sin(i * 12.9 + j * 78.2); const X = Math.sin(a) * (d + (j && j < R ? w : 0)), Z = Math.cos(a) * (d + (j && j < R ? w : 0)); return V(X, hAt(X, Z), Z); };
  const grid = []; for (let i = 0; i <= A; i++) grid.push(Array.from({ length: R + 1 }, (_, j) => pt(i % A, j)));
  const n = V(), e1 = V(), e2 = V(), face = (a, b, c) => { e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize(); const y = (a.y + b.y + c.y) / 3; c1.copy(rock[(Math.abs(Math.sin(a.x * 3.1 + b.z * 1.7)) * 3) | 0]).multiplyScalar(0.8 + 0.4 * Math.abs(Math.sin(c.x * 7.7 + a.z))); if (n.y > 0.72 && y > 4) c1.lerp(moss, 0.75); if (y < 3.2) c1.lerp(wet, smooth(3.4, 1.2, y)); for (const v of [a, b, c]) { P.push(v.x, v.y, v.z); C.push(c1.r, c1.g, c1.b); } };
  for (let i = 0; i < A; i++) for (let j = 0; j < R; j++) { const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j]; if (j) face(a, b, d); face(b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const grp = new THREE.Group(); const im = new THREE.Mesh(g, MAT.rock); grp.add(im);
  const T = new Mesher(), M = new Mesher(), L = new Mesher();
  for (let i = 0; i < r0 * 0.22; i++) { const a = r() * 6.283, d = r() * r0 * 0.75, X = Math.sin(a) * d, Z = Math.cos(a) * d, y = hAt(X, Z), slope = Math.abs(hAt(X + 1.5, Z) - y) + Math.abs(hAt(X, Z + 1.5) - y); if (slope > 2.2 || y < 4) continue; const h = 4 + r() * 5, l = r() * 0.3 - 0.15; T.cyl(0x2f231c, 0.14, 0.26, h, X, y + h / 2, Z, l, 0, l, 5); for (let k = 0; k < 3; k++) T.geo(new THREE.ConeGeometry(1.9 - k * 0.45, h * 0.42, 6), [0x2c3a24, 0x34422a, 0x3d4a2c][k], X + l * h * -0.4, y + h * (0.45 + k * 0.24), Z + l * h * 0.4); }
  for (let i = 0; i < 7; i++) { const a = r() * 6.283, d = edge(a) * (1.05 + r() * 0.12), s = 1.5 + r() * 4; const o = new THREE.DodecahedronGeometry(s, 0); T.geo(o, i % 2 ? 0x3b3130 : 0x4a3d39, Math.sin(a) * d, r() * s * 0.4, Math.cos(a) * d, r() * 3, r() * 3, 0, 1, 1 + r() * 0.8, 1); }
  if (seed % 3 === 0) { let bx = 0, bz = 0, by = 0; for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = r() * r0 * 0.7, y = hAt(Math.sin(a) * d, Math.cos(a) * d); if (y > by) { by = y; bx = Math.sin(a) * d; bz = Math.cos(a) * d; } } M.cyl(0xb9ab8c, 1.5, 2.3, 12, bx, by + 5, bz, 0, 0, 0, 10); M.cyl(0x8f2a1c, 1.75, 1.9, 2.6, bx, by + 5, bz, 0, 0, 0, 10); M.cyl(DARK, 2.3, 2.3, 0.3, bx, by + 11.1, bz, 0, 0, 0, 10); M.geo(new THREE.ConeGeometry(2.1, 1.8, 10), 0x8f2a1c, bx, by + 14, bz); L.cyl(0xffc46a, 1.1, 1.1, 1.8, bx, by + 12.1, bz); }
  if (!T.empty) grp.add(mesh(T, MAT.cloth, false)); if (!M.empty) grp.add(mesh(M, MAT.paint, false)); if (!L.empty) grp.add(new THREE.Mesh(L.build(), MAT.glow));
  grp.position.set(x, 0, z);
  return { x, z, r: r0 * 1.32, r0, edge, hAt, mesh: grp };
}

// ---------- race gate ----------
export function makeGate(w, num) {
  const g = new THREE.Group(), P = new Mesher(), B = new Mesher();
  for (const s of [-1, 1]) { P.cyl(0x8f2a1c, 2.4, 3.2, 2.2, s * w, 0.4, 0, 0, 0, 0, 10); P.cyl(0xe8dcc2, 2.3, 2.5, 0.7, s * w, 1.7, 0, 0, 0, 0, 10); for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) B.cyl(STEEL, 0.12, 0.16, 11, s * w + a * 0.8, 7, b * 0.8, b * 0.05, 0, a * -0.05, 5); for (let i = 0; i < 4; i++) B.box(STEEL, 1.7, 0.12, 0.12, s * w, 3.5 + i * 2.4, 0.7, 0, 0, i % 2 ? 0.7 : -0.7); B.cyl(BRASS, 1.2, 0.7, 1, s * w, 13, 0, 0, 0, 0, 10); }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = '#1b1512'; x.fillRect(0, 0, 512, 64); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#e8dcc2' : '#a3281c'; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 16, 20); x.fill(); } x.fillStyle = '#f0b542'; x.font = '900 40px Impact, "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.fillText(num === 1 ? 'START / FINISH' : 'GATE ' + num, 256, 57); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, 3.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 })); ban.position.y = 12; const b2 = ban.clone(); b2.rotation.y = Math.PI; b2.position.z = -0.1;
  g.add(mesh(P, MAT.paint, false), mesh(B, MAT.metal, false), ban, b2); g.rotation.order = 'YXZ'; return g;
}

// ---------- Iron Abbess ----------
export function makeAbbess() {
  const g = new THREE.Group(), P = new Mesher(), B = new Mesher(), L = new Mesher();
  const h = loft(136, (s) => { const w = s < 0.08 ? 9 + s * 40 : s < 0.62 ? 12.2 : 12.2 * Math.pow(1 - (s - 0.62) / 0.38, 0.62) + 0.3; return [w, w * 0.86, 0, 8 + Math.max(0, s - 0.7) * 14, -5]; }); h.skin(P, 0x4b4f52, 0x3a322c, 0x3c1712, 26); h.mouth(P, 0.72, 0.975, 0.12, 0.7, 12, [0.76, 0.93, 0.025]);
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) { const q = 0.05 + i * 0.032, a = h.side(q, 0.55, s, 0.12); P.box([0x5b5046, 0x6a3a24, 0x474b4e][i % 3], 0.4, 5.2, 4.1, a[0], a[1], a[2]); for (const y of [-2, 2]) for (const z of [-1.7, 0, 1.7]) B.rivet(a[0] + s * 0.24, a[1] + y, a[2] + z, 0.17); }
  P.box(0x55504a, 13, 6, 26, 0, 11, -6); P.box(0x6a3a24, 10.5, 4.5, 15, 0, 16, -9); P.box(0x474b4e, 8, 3.2, 8, 0, 19.6, -7); P.box(0x120e0c, 7, 1, 0.2, 0, 20, -2.95); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) L.box(0xffb04a, 0.15, 0.8, 1.1, s * 6.55, 11.8, -17 + i * 2.8);
  for (const z of [-13, -19]) { B.cyl(0x2c2927, 1.7, 2, 13, 0, 24, z, -0.1, 0, 0, 14); B.cyl(BRASS, 2.3, 1.8, 1.4, 0, 30.6, z + 0.6, -0.1, 0, 0, 14); B.cyl(BRASS, 1.95, 1.95, 0.6, 0, 25, z, -0.1, 0, 0, 14); } B.cyl(STEEL, 0.2, 0.3, 14, 0, 28, -5); B.box(STEEL, 8, 0.25, 0.25, 0, 31, -5); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const a = h.side(0.03 + i * 0.036, 1, s, -0.3); B.cyl(STEEL, 0.07, 0.07, 1.3, a[0], a[1] + 0.6, a[2], 0, 0, 0, 4); }
  g.add(mesh(P, MAT.paint), mesh(B, MAT.metal), new THREE.Mesh(L.build(), MAT.glow));
  const deck = (z) => { const d = new THREE.Group(), p = new Mesher(), b = new Mesher(), t = []; p.cyl(0x6b4030, 7, 8, 2.4, 0, 0, 0, 0, 0, 0, 14); p.cyl(0xb98a35, 7.2, 7.2, 0.4, 0, 1.2, 0, 0, 0, 0, 14); for (let i = 0; i < 14; i++) b.rivet(Math.sin(i * 0.449) * 7.5, 0.6, Math.cos(i * 0.449) * 7.5, 0.22); d.add(mesh(p, MAT.paint), mesh(b, MAT.metal)); for (const s of [-1, 1]) { const T = new THREE.Group(), tp = new Mesher(), tb = new Mesher(); tp.box(0x59524b, 4, 2.3, 4.4, 0, 1.2, 0); tp.box(0xb03018, 4.1, 0.5, 4.5, 0, 0.6, 0); for (const k of [-1, 1]) { tb.cyl(0x33373a, 0.35, 0.42, 6, k * 0.9, 1.4, 4.6, Math.PI / 2, 0, 0, 9); tb.cyl(BRASS, 0.52, 0.5, 0.7, k * 0.9, 1.4, 7.5, Math.PI / 2, 0, 0, 9); } T.add(mesh(tp, MAT.paint), mesh(tb, MAT.metal)); T.position.set(s * 3.6, 1.2, 0); d.add(T); t.push(T); } d.position.set(0, 9.6, z); g.add(d); return { g: d, t }; };
  const fore = deck(29), aft = deck(-42);
  const R = new THREE.Group(), rb = new Mesher(), rl = new Mesher(), doors = []; rb.cyl(BRASS, 3.4, 4, 2, 0, 0, 0, 0, 0, 0, 16); for (let i = 0; i < 8; i++) { const a = i * 0.785; rb.tube(BRASS, [[Math.sin(a) * 3.2, 1, Math.cos(a) * 3.2], [Math.sin(a) * 3.3, 2.6, Math.cos(a) * 3.3], [Math.sin(a) * 1.4, 4.4, Math.cos(a) * 1.4]], 0.22); } rl.ball(0xff5a18, 2.4, 0, 2, 0, 1, 1.05, 1, 14); R.add(mesh(rb, MAT.metal), new THREE.Mesh(rl.build(), MAT.glow)); for (const s of [-1, 1]) { const d = new Mesher(); d.geo(new THREE.SphereGeometry(5, 14, 8, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, 0, Math.PI / 2), 0x5b5f63, 0, 0, 0); for (let i = 0; i < 7; i++) d.rivet(s * Math.sin(0.25 + i * 0.4) * 4.7, 1.9, Math.cos(0.25 + i * 0.4) * 4.7, 0.25); const o = mesh(d, MAT.paint); o.material = MAT.paint; doors.push(o); R.add(o); } R.position.set(0, 9, 13); g.add(R); g.rotation.order = 'YXZ';
  return { g, fore, aft, reactor: R, doors };
}
export { mesh, STEEL, DARK, BRASS, RUST, loft };
