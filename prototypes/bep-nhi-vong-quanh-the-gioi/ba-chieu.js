// PROTOTYPE - NOT FOR PRODUCTION
// Lõi 3D (three.js trong vendor/). Lớp WebGL nằm dưới canvas 2D: 3D vẽ bếp, dụng cụ, món ăn, khách;
// 2D vẽ chữ, nút, thước canh, tia lửa. Đơn vị 3D = điểm ảnh của khung 1280x720, y = 0 là mặt bếp.
// Mỗi khung hình gọi put(...) cho từng vật như vẽ 2D; mô hình và lưới được giữ lại để dùng tiếp.
'use strict';
const D3 = 1700, HP = Math.PI / 2;   // khoảng cách máy quay: ống kính dài nên hình ít méo
const X3 = { on: false, ok: false, r: null, cv: null, frame: 0, cam: { p: 0.52, b: 612, l: 300, set: false } };
let W3 = null, MAIN = null, TH = null, MAT = {}, clip3 = null, mx = null; const mst = [], GEO = new Map();
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lin = memo(c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; });

// ---- Bộ dựng khối: gộp nhiều khối thành một lưới, màu nằm ở đỉnh -----------------------------------
const tf = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
function shapeOf(d) { // chuỗi nét M L C Q Z của hình 2D thành khuôn để đùn khối
  const s = new THREE.Shape(), n = d.match(/[MLCQZ]|-?\d*\.?\d+/g); let i = 0, c = 'M', x = 0, y = 0; const v = () => +n[i++];
  while (i < n.length) { if (/[MLCQZ]/.test(n[i])) c = n[i++]; if (c === 'Z') { s.closePath(); continue; } if (c === 'M') { x = v(); y = v(); s.moveTo(x, -y); c = 'L'; } else if (c === 'L') { x = v(); y = v(); s.lineTo(x, -y); } else if (c === 'C') { const a = [v(), v(), v(), v(), v(), v()]; s.bezierCurveTo(a[0], -a[1], a[2], -a[3], a[4], -a[5]); } else { const a = [v(), v(), v(), v()]; s.quadraticCurveTo(a[0], -a[1], a[2], -a[3]); } }
  return s;
}
class Khoi {
  constructor() { this.p = {}; this.m = new THREE.Matrix4(); this.st = []; }
  at(x, y, z, s, rx, ry, rz, fn) { const k = this.m.clone(); this.m.multiply(tf(x, y, z, rx, ry, rz, s)); fn(this); this.m = k; return this; }
  add(geo, col, mat, m) {
    const n = geo.attributes.position.count, pos = geo.attributes.position, c = new Float32Array(n * 3), g2 = new THREE.BufferGeometry(); if (typeof col === 'function') for (let i = 0; i < n; i++) c.set(lin(col(pos.getX(i), pos.getY(i), pos.getZ(i))), i * 3); else { const q = lin(col); for (let i = 0; i < n; i++) c.set(q, i * 3); }
    g2.setAttribute('position', pos); g2.setAttribute('normal', geo.attributes.normal); g2.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (geo.index) g2.setIndex(geo.index); else g2.setIndex(Array.from({ length: n }, (_, i) => i));
    if (m) g2.applyMatrix4(m); g2.applyMatrix4(this.m); (this.p[mat || 'm'] ||= []).push(g2); return this;
  }
  s(x, y, z, rx, ry, rz, col, mat, r = [0, 0, 0], sg = 20) { return this.add(new THREE.SphereGeometry(1, sg, Math.max(6, sg * 0.7 | 0)), typeof col === 'function' ? (a, b, c) => col(a * rx, b * ry, c * rz) : col, mat, tf(x, y, z, r[0], r[1], r[2], rx, ry, rz)); }
  blob(x, y, z, rx, ry, rz, col, amp = 0.08, seed = 1, mat, sg = 22) { const q = new THREE.SphereGeometry(1, sg, sg * 0.7 | 0), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + amp * (Math.sin(a * 3.1 + seed) + Math.sin(c * 3.7 + seed * 2.3) * 0.8 + Math.sin(b * 4.3 + seed * 1.7 + a * 2) * 0.6); p.setXYZ(i, a * k, b * k, c * k); } return this.add(q, typeof col === 'function' ? (a, b, c) => col(a * rx, b * ry, c * rz) : col, mat, tf(x, y, z, 0, 0, 0, rx, ry, rz)); }
  l(prof, col, mat, m, sg = 36) { return this.add(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), sg), typeof col === 'function' ? (x, y, z) => col(x * 0.997, y, z * 0.997) : col, mat, m); }
  b(x, y, z, w, h, d, r, col, mat, rot = [0, 0, 0]) { return this.add(new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), col, mat, tf(x, y, z, ...rot)); }
  o(x, y, z, R0, r, col, mat, rot = [HP, 0, 0], arc = TAU, sx = 1, sy = 1) { return this.add(new THREE.TorusGeometry(R0, r, 9, 30, arc), col, mat, tf(x, y, z, ...rot, sx, sy, 1)); }
  e(d, x, y, z, s, dep, bev, col, mat, rot = [0, 0, 0]) { const q = new THREE.ExtrudeGeometry(shapeOf(d), { depth: dep, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 4, curveSegments: 8 }); q.translate(0, 0, -dep / 2); return this.add(q, col, mat, tf(x, y, z, ...rot, s)); }
  t(pts, r, col, mat, sg = 9, n = 0) { // ống uốn theo điểm, hai đầu tròn; r và col có thể đổi dọc theo ống
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), N = n || Math.max(4, pts.length * 5), fr = cv.computeFrenetFrames(N, false), pos = [], nor = [], ix = [], c = [], R1 = typeof r === 'function' ? r : () => r, C1 = typeof col === 'function' ? col : () => col, rows = [];
    for (let i = 0; i <= N; i++) rows.push([i / N, 0, 1, 0]); for (const a of [0.45, 0.85, 1.25, HP]) { rows.unshift([0, -Math.sin(a), Math.cos(a), -Math.sin(a)]); rows.push([1, Math.sin(a), Math.cos(a), Math.sin(a)]); }
    rows.forEach(([u, off, k, nt], j) => { const i = Math.round(u * N), q = cv.getPoint(u), T0 = fr.tangents[i], A = fr.normals[i], B0 = fr.binormals[i], rr = R1(u), cc = lin(C1(u)); for (let s = 0; s <= sg; s++) { const w = s / sg * TAU, a = Math.cos(w), b = Math.sin(w); for (const ax of ['x', 'y', 'z']) { const d = A[ax] * a + B0[ax] * b; pos.push(q[ax] + T0[ax] * off * rr + d * rr * k); nor.push(d * k + T0[ax] * nt); } c.push(...cc); if (j && s) { const e = sg + 1, p = j * e + s; ix.push(p, p - 1, p - e, p - 1, p - e - 1, p - e); } } });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setIndex(ix); q.applyMatrix4(this.m); (this.p[mat || 'm'] ||= []).push(q); return this;
  }
  la(x, y, z, w, h, col, vein, rot = [0, 0, 0], bend = 0.25) { // lá: mỏng, cong, có gân
    const q = new THREE.SphereGeometry(1, 16, 14), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i); p.setXYZ(i, a * (1 - b * 0.25), b, p.getZ(i) * 0.09 + (a * a * 0.5 - b * b * 0.6) * bend); }
    return this.add(q, (a, b) => Math.abs(a) < 0.13 ? vein : a > 0 ? col : mix(col, shadeOf(col), 0.25), 'g', tf(x, y, z, ...rot, w, h, h));
  }
  ra() { return Object.entries(this.p).map(([k, l]) => { const q = THREE.mergeGeometries(l); q.computeBoundingSphere(); for (const x of l) x.dispose(); return [k, q]; }); }
}

// ---- Vẽ tức thời: at3 giống at của 2D, put đặt một mô hình -------------------------------------------
function at3(x, y, z, s, ry, fn, rx = 0, rz = 0) { mst.push(mx); mx = mx.clone().multiply(tf(x, y, z, rx, ry, rz, s)); fn(); mx = mst.pop(); }
function put(key, make, x = 0, y = 0, z = 0, o = {}) { // o: s hoặc sx sy sz, rx ry rz, col (nhân màu), op (độ trong), low (không đổ bóng)
  let e = GEO.get(key); if (!e) { const b = new Khoi(); make(b); e = { g: b.ra(), f: 0 }; GEO.set(key, e); } e.f = X3.frame;
  const cl = o.clip || clip3, own = o.col || o.op !== undefined || cl, pk = own ? key + (cl ? '~c' : o.op < 1 ? '~t' : '~') : key; let p = W3.pool.get(pk); if (!p) W3.pool.set(pk, p = { l: [], n: 0, f: -1 }); if (p.f !== W3.f) { p.f = W3.f; p.n = 0; }
  let it = p.l[p.n++]; if (!it) { it = e.g.map(([k, q]) => { const m = new THREE.Mesh(q, own ? cl && k !== 'k' && k !== 'e' ? capMat(k) : MAT[k].clone() : MAT[k]); m.matrixAutoUpdate = false; m.castShadow = k !== 'k' && k !== 'e'; m.receiveShadow = k !== 'e' && k !== 'k'; m.renderOrder = k === 'k' ? 5 : 0; W3.scene.add(m); return m; }); p.l.push(it); }
  const s = o.s ?? 1, M = mx.clone().multiply(tf(x, y, z, o.rx, o.ry, o.rz, o.sx ?? s, o.sy ?? s, o.sz ?? s));
  for (const m of it) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; m.visible = true; if (own) { const t = m.material; t.color.set(o.col || '#ffffff'); if (o.op !== undefined) { const op = m.material.name === 'k' ? o.op * 0.3 : o.op; t.transparent = op < 1; t.opacity = op; } if (cl) { t.clippingPlanes = cl; if (t.userData.cap) t.userData.cap.value.set(o.cap || '#ffe0c0'); } if (o.hot !== undefined) { t.emissive?.set(o.col || '#ffffff'); t.emissiveIntensity = o.hot; } } if (o.low) m.castShadow = false; }
}
function capMat(k) { // cắt đôi vật rỗng mà trông vẫn đặc: mặt trong được tô phẳng thành màu ruột
  const m = MAT[k].clone(), u = { value: new THREE.Color('#ffffff') }; m.side = THREE.DoubleSide; m.userData.cap = u; m.customProgramCacheKey = () => 'cap';
  m.onBeforeCompile = q => { q.uniforms.cap = u; q.fragmentShader = 'uniform vec3 cap;\n' + q.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (!gl_FrontFacing) { normal = normalize(vec3(0.1, 0.35, 0.93)); diffuseColor.rgb = cap; }'); }; return m;
}
const dot3 = (x, y, z, r, col, o = {}) => put('dot', b => b.s(0, 0, 0, 1, 1, 1, '#ffffff', 'g', undefined, 12), x, y, z, { s: r, col, ...o });
function rod(a, b, r, col, mat = 'g') { const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length() || 1; at3(...a, 1, 0, () => { const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()); mx.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)); put('rod' + mat, k => k.l([[0, 0], [1, 0], [1, 1], [0, 1]], '#ffffff', mat, null, 18), 0, 0, 0, { sx: r, sy: n, sz: r, col }); }); }
function begin3(w) { W3 = w; w.f++; mx = new THREE.Matrix4(); mst.length = 0; }
function hide3(w) { for (const [k, p] of w.pool) { const n = p.f === w.f ? p.n : 0; for (let i = n; i < p.l.length; i++) { if (!p.l[i][0].visible) break; for (const m of p.l[i]) m.visible = false; } } }
function sweep3() { // lâu không dùng thì trả bộ nhớ
  if (X3.frame % 600 || GEO.size < 420) return; for (const [k, e] of GEO) if (X3.frame - e.f > 1200) { for (const w of [MAIN, TH]) for (const q of [k, k + '~', k + '~c', k + '~t']) { const p = w.pool.get(q); if (p) { for (const it of p.l) for (const m of it) { w.scene.remove(m); if (q !== k) m.material.dispose(); } w.pool.delete(q); } } for (const [, q] of e.g) q.dispose(); GEO.delete(k); }
}

// ---- Máy quay: điểm trên màn hình <-> điểm trong bếp ---------------------------------------------------
function cam3(p, b, l = 296) { const c = X3.cam, k = c.set && FXL() > 0.3 ? 1 - Math.pow(0.86, Math.max(0, steps - c.n)) : 1; c.n = steps; c.p = lerp(c.p, p, k); c.b = lerp(c.b, b, k); c.l = lerp(c.l, l, k); c.set = true; c.s = Math.sin(c.p); c.c = Math.cos(c.p); const U = c.b - c.l; c.w = Math.min(2600, U * D3 / Math.max(60, D3 * c.s - U * c.c)); }
const ray3 = (sx, sy) => { const c = X3.cam, dy = c.b - sy; return [sx - 640, -D3 * c.s + dy * c.c, -D3 * c.c - dy * c.s]; };
const Vp = (sx, sy, h = 0) => { const c = X3.cam, d = ray3(sx, sy), t = (h - D3 * c.s) / Math.min(-1, d[1]); return [d[0] * t, h, D3 * c.c + d[2] * t]; };   // chạm mặt phẳng ngang cao h
const Vz = (sx, sy, z = 0) => { const c = X3.cam, d = ray3(sx, sy), t = (z - D3 * c.c) / d[2]; return [d[0] * t, D3 * c.s + d[1] * t, z]; };                    // chạm mặt phẳng đứng tại z
const prj = (x, y, z) => { const c = X3.cam, u = y * c.c - z * c.s, f = D3 - y * c.s - z * c.c, k = D3 / f; return [640 + x * k, c.b - u * k, k]; };
function setCam(cam) { const c = X3.cam; cam.position.set(0, D3 * c.s, D3 * c.c); cam.rotation.set(-c.p, 0, 0); cam.setViewOffset(W, H, 0, 360 - c.b, W, H); }

// ---- Khởi tạo, khung hình, ảnh chụp món ------------------------------------------------------------------
function init3() {
  try {
    if (!window.THREE || params.get('3d') === '0') return; const cv = document.createElement('canvas'); cv.id = 'bep3d'; const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.localClippingEnabled = true; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0); r.autoClear = false;
    const S0 = (o, c = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, ...o, ...c });
    MAT = { m: S0({}), g: S0({ roughness: 0.26 }), t: S0({ roughness: 0.24, metalness: 0.55 }), d: S0({ side: THREE.DoubleSide }), q: S0({ roughness: 0.14 }), k: S0({ roughness: 0.04, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }), e: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }; for (const k in MAT) MAT[k].name = k;
    const envOf = () => { const pm = new THREE.PMREMGenerator(r), t = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, env = envOf();
    const world = (sun, hemi, cast) => { const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.42; const h = new THREE.HemisphereLight('#fff6ea', '#f0cdb0', hemi), l = new THREE.DirectionalLight('#fff0d6', sun); l.position.set(-520, 1050, 760); if (cast) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -900, right: 900, top: 760, bottom: -620, near: 100, far: 2600 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 2.2; l.shadow.radius = 5; l.shadow.intensity = 0.62; } s.add(h, l, l.target); return { scene: s, pool: new Map(), f: 0, sun: l, hemi: h }; };
    MAIN = world(2.5, 1.15, true); TH = world(2.5, 1.35, false); MAIN.cam = new THREE.PerspectiveCamera(2 * Math.atan(360 / D3) * 180 / Math.PI, W / H, 300, 5200); TH.cam = new THREE.PerspectiveCamera(20, 1, 100, 5000);
    X3.r = r; X3.cv = cv; X3.ok = true; X3.on = save.ba !== false; nen2.c = document.createElement('canvas'); nen2.c.id = 'nen2d'; nen2.x = nen2.c.getContext('2d'); document.body.insertBefore(nen2.c, canvas); document.body.insertBefore(cv, canvas);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); X3.on = X3.ok = false; icons.clear(); }); cv.addEventListener('webglcontextrestored', () => { MAIN.scene.environment = TH.scene.environment = envOf(); X3.ok = true; X3.on = save.ba !== false; icons.clear(); shots.clear(); });
  } catch (_) { X3.on = X3.ok = false; /* máy không có WebGL: chơi bằng hình 2D */ }
}
function fit3() { if (!X3.ok) return; const k = fxAuto < 0.5 ? 1 : tune.detail3d, w = Math.min(canvas.width, W * scale * k), h = w * H / W; X3.r.setSize(Math.round(w), Math.round(h), false); nen2.c.width = canvas.width; nen2.c.height = canvas.height; const b = canvas.style; for (const s of [X3.cv.style, nen2.c.style]) { s.width = b.width; s.height = b.height; s.top = b.marginTop; s.left = Math.round((innerWidth - parseInt(b.width)) / 2) + 'px'; } }
function start3() { shotLeft = 2; nen2.on = false; if (!X3.on) return; X3.frame++; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore(); begin3(MAIN); clip3 = null; for (const k in san) if (san[k]?.isMesh) san[k].visible = false; }
function end3() {
  if (!X3.on) { if (X3.cv) X3.cv.style.display = nen2.c.style.display = 'none'; return; } X3.cv.style.display = 'block'; nen2.c.style.display = nen2.on ? 'block' : 'none'; hide3(MAIN); setCam(MAIN.cam); const r = X3.r, w = r.domElement.width, h = r.domElement.height, hi = fxAuto > 0.7 && tune.shadow3d > 0; r.toneMappingExposure = tune.light3d; MAIN.sun.shadow.intensity = tune.shadow3d; if (MAIN.sun.castShadow !== hi) MAIN.sun.castShadow = hi;
  r.setScissorTest(false); r.setViewport(0, 0, w, h); r.clear(); r.render(MAIN.scene, MAIN.cam); sweep3();
  const z = 1 + zoom, a = Math.sin(steps * 2.1) * shk * scale, b = Math.cos(steps * 2.7) * shk * 0.7 * scale; X3.cv.style.transform = nen2.c.style.transform = zoom || shk ? `translate(${a * z}px,${b * z}px) scale(${z})` : '';
}
const shots = new Map();
function shot3(key, size, wide, fn, pitch = 0.5, oy = 0) { // chụp mô hình ra ảnh nhỏ cho sổ món, bong bóng gọi món, hạt bay
  let c = shots.get(key); if (c) { c.f = X3.frame; return c; } if (shots.size > 420) for (const [k, v] of shots) if (X3.frame - v.f > 2) { shots.delete(k); if (shots.size < 300) break; }
  const r = X3.r, n = Math.min(size, r.domElement.width, r.domElement.height), keep = [W3, mx, clip3, mst.slice()]; clip3 = null; begin3(TH); fn(); hide3(TH); const cam = TH.cam, D = wide / 2 / Math.tan(Math.PI / 18); cam.position.set(0, oy + D * Math.sin(pitch), D * Math.cos(pitch)); cam.rotation.set(-pitch, 0, 0); cam.near = Math.max(10, D - wide * 1.5); cam.far = D + wide * 2; cam.updateProjectionMatrix();
  r.setScissorTest(true); r.setScissor(0, 0, n, n); r.setViewport(0, 0, n, n); r.clear(); r.render(TH.scene, cam); r.setScissorTest(false); c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - n, n, n, 0, 0, size, size); c.f = X3.frame; [W3, mx, clip3] = keep; mst.length = 0; mst.push(...keep[3]); shots.set(key, c); return c;
}
