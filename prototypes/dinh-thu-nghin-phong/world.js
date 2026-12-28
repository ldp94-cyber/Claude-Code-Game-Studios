// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
// Everything three.js draws: the diorama room, its furniture and objects, the household, the stranger.
(function (root) {
'use strict';
const T = root.THREE, R = 5.2, H = 4.4;
const RUNE_PATHS = [
  'M2 12Q12 3 22 12Q12 21 2 12ZM12 9a3 3 0 1 0 .01 0', 'M5 21Q5 14 12 14T19 7Q19 3 15 3T11 7',
  'M16 3A9 9 0 1 0 16 21A11 11 0 0 1 16 3Z', 'M12 10V22M12 17H17M12 21H16M12 10a4 4 0 1 1 .01 0',
  'M12 2V17M7 17H17M12 17V22', 'M8 11H16V22H8ZM12 11V9M12 9Q8 6 12 2Q16 6 12 9',
  'M2 9L12 14L22 9M12 14V7L16 4M12 14L8 21M12 14L16 21', 'M2 8Q7 3 12 8T22 8M2 14Q7 9 12 14T22 14M2 20Q7 15 12 20T22 20',
];
const TINT = { nga: ['#efe2c0', 0.55, 0], dong: ['#c8571f', 0.32, 0.55], lam: ['#2f62d8', 0.4, 0.15], mun: ['#17161b', 0.35, 0.2], luc: ['#2f9a58', 0.4, 0.15] };

// ---- Shared shapes and materials: built once, reused by every room ------------------------
const geos = {}, mats = {};
const geo = (k, f) => geos[k] || (geos[k] = f());
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
const cyl = (a, b, h, n = 14) => geo(`c${a},${b},${h},${n}`, () => new T.CylinderGeometry(a, b, h, n));
const ball = (r, n = 14) => geo(`s${r},${n}`, () => new T.SphereGeometry(r, n, Math.max(6, n - 4)));
const cone = (r, h, n = 14) => geo(`k${r},${h},${n}`, () => new T.ConeGeometry(r, h, n));
const ring = (r, t, arc = 6.2832) => geo(`t${r},${t},${arc}`, () => new T.TorusGeometry(r, t, 8, 22, arc));
const lathe = (pts, n = 18) => geo('l' + pts.join('|') + n, () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n));
const plane = (w, h) => geo(`p${w},${h}`, () => new T.PlaneGeometry(w, h));
function mat(color, rough = 0.8, metal = 0, glow = 0) {
  const k = [color, rough, metal, glow].join();
  return mats[k] || (mats[k] = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : '#000', emissiveIntensity: glow })).userData.surf ? mats[k] : (mats[k].userData.surf = 'plain', mats[k]);
}
function put(parent, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const wood = mat('#5d3a22', 0.7), darkWood = mat('#3a2315', 0.75), iron = mat('#3d3f45', 0.45, 0.6), brass = mat('#b98a3c', 0.35, 0.7);
const stone = mat('#6a6d72', 0.95), cloth = mat('#6d5a48', 0.95), bone = mat('#e3d7ba', 0.7), paper = mat('#e8d9b4', 0.9), ink = mat('#1b1a20', 0.9);
const spirit = mat('#2fe08a', 0.5, 0, 0.75), amber = mat('#ffb545', 0.5, 0, 1.4);

function tex(w, h, paint, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function rune(g, i, x, y, size, color, width = 2) {
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(RUNE_PATHS[i])); g.restore();
}
for (const m of [wood, darkWood]) m.userData.surf = 'wood'; for (const m of [stone, mat('#54575c', 0.95), mat('#55585e', 0.9)]) m.userData.surf = 'stone'; cloth.userData.surf = 'cloth';
const timber = c => { const m = mat(c, 0.7); m.userData.surf = 'wood'; return m; }, polished = (...a) => { const m = mat(...a); m.userData.surf = 'smooth'; return m; };
const ghost = new T.MeshBasicMaterial({ visible: false }); // solid to physics and the pointer; a scanned model is drawn in its place
const softTex = tex(128, 128, g => { const a = g.createRadialGradient(64, 64, 2, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.35, 'rgba(255,255,255,.35)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
const flameTex = tex(64, 128, g => {
  const a = g.createRadialGradient(32, 88, 3, 32, 78, 48); a.addColorStop(0, '#fffbe0'); a.addColorStop(0.35, '#ffc65a'); a.addColorStop(0.75, '#ff6a1c'); a.addColorStop(1, 'rgba(255,60,0,0)');
  g.fillStyle = a; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(40, 40, 60, 66, 52, 96); g.bezierCurveTo(46, 124, 18, 124, 12, 96); g.bezierCurveTo(4, 66, 24, 40, 32, 4); g.fill();
});
const glint = tex(64, 64, g => { g.translate(32, 32); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 4 : 30; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
const sprite = (map, color, opacity, add) => new T.Sprite(new T.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending }));

// ---- Objects small enough to carry -------------------------------------------------------
const THING = {
  knife(g, m) { const b = new T.Group(); b.rotation.z = Math.PI / 2; b.position.set(0, 0.06, 0); g.add(b); put(b, cone(0.075, 0.5, 4), m, 0, 0.28, 0, 0, 0.8); put(b, box(0.26, 0.05, 0.08), m, 0, 0.02); put(b, cyl(0.035, 0.045, 0.24), darkWood, 0, -0.12); put(b, ball(0.055), m, 0, -0.26); },
  rope(g, m) { for (let i = 0; i < 4; i++) put(g, ring(0.2 - i * 0.012, 0.045), m, (i % 2) * 0.02, 0.05 + i * 0.075, 0, Math.PI / 2); put(g, cyl(0.04, 0.04, 0.4), m, 0.26, 0.04, 0.1, 0, 0.5, Math.PI / 2); },
  bottle(g, m) { put(g, lathe([[0, 0], [0.16, 0], [0.18, 0.06], [0.17, 0.26], [0.06, 0.36], [0.055, 0.5], [0.08, 0.52], [0, 0.52]]), m); put(g, cyl(0.045, 0.045, 0.09), wood, 0, 0.56); put(g, box(0.18, 0.13, 0.02), paper, 0, 0.17, 0.17); },
  gun(g, m) { const b = new T.Group(); b.rotation.x = -Math.PI / 2; b.position.y = 0.06; g.add(b); put(b, cyl(0.035, 0.035, 0.42), m, 0.12, 0.12, 0, 0, 0, Math.PI / 2); put(b, cyl(0.075, 0.075, 0.14, 8), m, -0.04, 0.1, 0, 0, 0, Math.PI / 2); put(b, box(0.1, 0.26, 0.07), darkWood, -0.17, -0.04, 0, 0, 0, -0.35); put(b, ring(0.05, 0.012), m, -0.04, 0); },
  stick(g, m) { put(g, lathe([[0, 0], [0.19, 0], [0.17, 0.05], [0.05, 0.09], [0.035, 0.3], [0.07, 0.34], [0.035, 0.38], [0.04, 0.5], [0.14, 0.54], [0.12, 0.57], [0, 0.57]]), m); put(g, cyl(0.045, 0.05, 0.14), bone, 0, 0.63); },
  scissors(g, m) { for (const s of [-1, 1]) { put(g, box(0.36, 0.025, 0.05), m, 0.14, 0.035 + s * 0.012, s * 0.05, 0, s * 0.28); put(g, ring(0.085, 0.022), m, -0.15, 0.04, s * 0.13, Math.PI / 2); } put(g, cyl(0.03, 0.03, 0.05), iron, 0, 0.05); },
  key(g, m) { const b = new T.Group(); b.position.y = 0.04; g.add(b); put(b, ring(0.1, 0.028), m, -0.22, 0, 0, Math.PI / 2); put(b, cyl(0.026, 0.026, 0.4), m, 0.08, 0, 0, 0, 0, Math.PI / 2); put(b, box(0.05, 0.04, 0.13), m, 0.24, 0, 0.07); put(b, box(0.05, 0.04, 0.1), m, 0.15, 0, 0.06); },
  book(g, m) { put(g, box(0.42, 0.03, 0.32), m, 0, 0.015); put(g, box(0.39, 0.09, 0.29), paper, 0.01, 0.07); put(g, box(0.42, 0.03, 0.32), m, 0, 0.13); put(g, box(0.03, 0.14, 0.32), m, -0.21, 0.07); put(g, box(0.16, 0.01, 0.12), brass, 0.02, 0.148); },
  skull(g, m) { put(g, ball(0.19), m, 0, 0.27); put(g, box(0.2, 0.12, 0.18), m, 0, 0.1, 0.06); for (const s of [-1, 1]) put(g, ball(0.055, 10), ink, s * 0.075, 0.26, 0.155); put(g, cone(0.025, 0.06, 3), ink, 0, 0.18, 0.18); for (let i = -2; i < 3; i++) put(g, box(0.012, 0.06, 0.01), ink, i * 0.035, 0.09, 0.155); },
  bell(g, m) { put(g, lathe([[0.22, 0], [0.2, 0.05], [0.14, 0.14], [0.12, 0.28], [0.05, 0.34], [0, 0.35]]), m); put(g, cyl(0.03, 0.04, 0.2), darkWood, 0, 0.43); put(g, ball(0.05), m, 0, 0.55); },
  cup(g, m) { put(g, lathe([[0, 0], [0.13, 0], [0.12, 0.03], [0.03, 0.06], [0.03, 0.22], [0.12, 0.3], [0.16, 0.48], [0.14, 0.48], [0.1, 0.32], [0, 0.27]]), m); },
  mirror(g, m) { const b = new T.Group(); b.rotation.x = -1.1; b.position.set(0, 0.14, 0); g.add(b); put(b, ring(0.17, 0.035), m, 0, 0.18); put(b, cyl(0.16, 0.16, 0.02, 20), mat('#a9c4cf', 0.08, 0.8), 0, 0.18, 0, Math.PI / 2); put(b, cyl(0.03, 0.045, 0.28), m, 0, -0.14); },
  doll(g, m) { put(g, cone(0.17, 0.32), m, 0, 0.16); put(g, ball(0.105), bone, 0, 0.4); put(g, ball(0.115, 10), ink, 0, 0.435, -0.03); for (const s of [-1, 1]) { put(g, cyl(0.025, 0.025, 0.2), bone, s * 0.13, 0.25, 0.02, 0, 0, s * 0.9); put(g, ball(0.017, 6), ink, s * 0.04, 0.4, 0.098); } put(g, box(0.2, 0.05, 0.05), m, 0, 0.55, 0, 0, 0, 0.15); },
  hourglass(g, m) { put(g, cyl(0.16, 0.16, 0.04, 6), m, 0, 0.02); put(g, cyl(0.16, 0.16, 0.04, 6), m, 0, 0.5); put(g, cone(0.12, 0.23), mat('#d9c792', 0.4), 0, 0.15); put(g, cone(0.12, 0.23), mat('#a9bcc2', 0.15, 0.3), 0, 0.37, 0, Math.PI); for (let i = 0; i < 3; i++) put(g, cyl(0.014, 0.014, 0.46), m, Math.cos(i * 2.09) * 0.14, 0.26, Math.sin(i * 2.09) * 0.14); },
  mask(g, m) { const b = new T.Group(); b.rotation.x = -0.5; b.position.y = 0.2; g.add(b); const f = put(b, ball(0.2), m); f.scale.set(0.85, 1.1, 0.45); for (const s of [-1, 1]) { const e = put(b, ball(0.05, 8), ink, s * 0.07, 0.05, 0.07); e.scale.set(1.2, 0.6, 0.6); } put(b, cone(0.035, 0.14, 4), m, 0, -0.02, 0.1, 0.4); put(b, box(0.1, 0.018, 0.02), ink, 0, -0.12, 0.07); },
  crown(g, m) { put(g, cyl(0.19, 0.17, 0.1, 18), m, 0, 0.05); for (let i = 0; i < 7; i++) { const a = i * 0.8976; put(g, cone(0.05, 0.2, 4), m, Math.cos(a) * 0.17, 0.19, Math.sin(a) * 0.17); put(g, ball(0.025, 6), bone, Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17); } },
  letter(g) { put(g, box(0.42, 0.02, 0.28), paper, 0, 0.02); put(g, box(0.3, 0.012, 0.02), ink, 0.02, 0.032, -0.05); put(g, box(0.24, 0.012, 0.02), ink, 0, 0.032, 0); put(g, cyl(0.045, 0.045, 0.02), mat('#8c1f22', 0.5), 0.13, 0.035, 0.08); },
  diary(g) { THING.book(g, mat('#5b2430', 0.7)); put(g, box(0.05, 0.16, 0.34), brass, 0.12, 0.075); },
  watch(g) { put(g, cyl(0.15, 0.15, 0.05, 20), brass, 0, 0.04); put(g, cyl(0.12, 0.12, 0.052, 20), bone, 0, 0.044); put(g, box(0.09, 0.012, 0.015), ink, 0.035, 0.075); put(g, box(0.015, 0.012, 0.07), ink, 0, 0.075, -0.03); put(g, ring(0.05, 0.014), brass, 0.19, 0.04, 0, Math.PI / 2); },
  photo(g) { const b = new T.Group(); b.rotation.x = -0.3; b.position.y = 0.2; g.add(b); put(b, box(0.36, 0.42, 0.03), brass); put(b, box(0.29, 0.35, 0.034), mat('#8c7a5c', 0.9)); put(b, ball(0.06, 10), ink, 0, 0.05, 0.01); put(b, cone(0.1, 0.17), ink, 0, -0.07, 0.01); },
  ticket(g) { for (let i = 0; i < 3; i++) put(g, box(0.32, 0.012, 0.15), i % 2 ? mat('#c9a86a', 0.9) : paper, i * 0.03, 0.012 + i * 0.013, 0, 0, i * 0.35); put(g, ring(0.05, 0.01), ink, 0, 0.05, 0, Math.PI / 2); },
};
const litTex = tex(128, 128, g => { g.globalAlpha = 0.5; const a = g.createRadialGradient(64, 64, 2, 64, 64, 64); a.addColorStop(0, '#ffae4a'); a.addColorStop(0.35, 'rgba(255,174,74,.35)'); a.addColorStop(1, 'rgba(255,174,74,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.globalAlpha = 1; g.drawImage(flameTex.image, 50, 26, 28, 57); });
function thing(id, tint) {
  const g = new T.Group(), c = TINT[tint] || ['#9a7b4c', 0.4, 0.45];
  THING[id](g, mat(c[0], c[1], c[2])); root.ART.bake([g], g, { plain: true }); g.scale.setScalar(1.12); return g;
}

// ---- The household: a silhouette each ----------------------------------------------------
function person(id) {
  const g = new T.Group(), skin = mat('#c9a684', 0.8), at = (...a) => put(g, ...a);
  const eyes = (y, z, w = 0.045) => { for (const s of [-1, 1]) at(ball(0.014, 6), ink, s * w, y, z); };
  const arm = (x, y, l, rz, m, rx = 0) => at(cyl(0.035, 0.045, l), m, x, y, 0, rx, 0, rz);
  if (id === 'ba') { const c = mat('#23262f'); for (const s of [-1, 1]) at(cyl(0.05, 0.05, 0.5), c, s * 0.07, 0.25); at(cyl(0.12, 0.13, 0.5), c, 0, 0.72); at(box(0.2, 0.42, 0.04), c, 0, 0.42, -0.11, 0.15); at(box(0.09, 0.34, 0.02), bone, 0, 0.76, 0.115); at(ball(0.1), skin, 0, 1.09); at(ball(0.103), ink, 0, 1.12, -0.02); eyes(1.09, 0.095); at(ring(0.033, 0.007), brass, 0.045, 1.09, 0.1); arm(-0.17, 0.72, 0.42, -0.2, c); arm(0.23, 0.78, 0.28, 1.2, c); at(cyl(0.2, 0.2, 0.02, 18), brass, 0.42, 0.87); THING.cup(g, brass); g.children.slice(-1)[0].position.set(0.42, 0.88, 0); g.children.slice(-1)[0].scale.setScalar(0.45); }
  if (id === 'man') { const c = mat('#3b4d6b'); at(cone(0.27, 0.62), c, 0, 0.31); at(cyl(0.09, 0.12, 0.3), c, 0, 0.7); at(box(0.2, 0.42, 0.03), bone, 0, 0.42, 0.14, -0.3); at(ball(0.095), skin, 0, 0.95); at(ball(0.1), ink, 0, 0.98, -0.025); at(ball(0.055), ink, 0, 1.1, -0.05); eyes(0.95, 0.09); arm(-0.17, 0.66, 0.34, -0.7, c); arm(0.16, 0.66, 0.34, 0.6, c); at(cyl(0.014, 0.014, 1.1), wood, -0.31, 0.62, 0.05); at(cone(0.1, 0.24, 8), mat('#a98d50'), -0.31, 0.12, 0.05); }
  if (id === 'lam') { const c = mat('#b9b5a6'); at(cyl(0.13, 0.24, 0.78), c, 0, 0.42); at(box(0.34, 0.12, 0.17), c, 0, 0.8); at(ball(0.1), skin, 0, 0.99); at(ball(0.1), mat('#77706a'), 0, 1.02, -0.025); eyes(0.99, 0.095); at(ring(0.1, 0.012), ink, 0, 1.04, 0, Math.PI / 2); at(cyl(0.05, 0.05, 0.02), mat('#cfd8dd', 0.1, 0.9), 0, 1.06, 0.1, Math.PI / 2); arm(-0.21, 0.62, 0.4, -0.15, c); arm(0.21, 0.62, 0.4, 0.15, c); for (const s of [-1, 1]) at(ball(0.05), mat('#fff'), s * 0.24, 0.41); at(box(0.3, 0.2, 0.13), mat('#3b2015'), 0.27, 0.26); at(ring(0.06, 0.014, 3.14), iron, 0.27, 0.36); }
  if (id === 'thinh') { const c = mat('#8a6d3c'); at(cyl(0.05, 0.045, 0.5), c, -0.09, 0.25, 0, 0, 0, -0.12); at(cyl(0.05, 0.045, 0.5), c, 0.1, 0.25, 0, 0, 0, 0.22); at(cyl(0.12, 0.11, 0.42), c, 0.02, 0.68, 0, 0, 0, 0.1); at(ball(0.095), skin, -0.02, 0.98); eyes(0.98, 0.09, 0.04); at(cyl(0.17, 0.17, 0.02, 20), bone, -0.03, 1.05, 0, 0, 0, 0.15); at(cyl(0.1, 0.1, 0.09, 20), bone, -0.04, 1.1, 0, 0, 0, 0.15); arm(-0.14, 0.66, 0.34, -0.3, c); arm(0.19, 0.82, 0.3, 0.9, c, 0.5); at(cyl(0.012, 0.012, 0.16), darkWood, 0.07, 0.94, 0.14, 1.2, 0, -0.6); at(cyl(0.032, 0.024, 0.07), darkWood, 0.13, 0.95, 0.2); }
  if (id === 'hanh') { const c = mat('#4f2f56'); at(lathe([[0, 0], [0.4, 0], [0.38, 0.12], [0.2, 0.5], [0.1, 0.6], [0.15, 0.82], [0.08, 0.9], [0, 0.9]]), c); at(ball(0.095), skin, 0, 1); at(ball(0.13), mat('#a7a3a0'), 0, 1.14, -0.03); at(ball(0.07), mat('#a7a3a0'), 0, 1.28, -0.03); eyes(1, 0.09); at(ring(0.08, 0.016), bone, 0, 0.88, 0.02, 1.3); arm(-0.19, 0.7, 0.3, -0.6, c); arm(0.22, 0.68, 0.34, 0.8, c); at(cyl(0.018, 0.018, 0.62), ink, 0.38, 0.31); at(ring(0.05, 0.018, 3.6), brass, 0.36, 0.62); }
  if (id === 'tu') { const c = mat('#7b5a1e'); at(cyl(0.13, 0.3, 0.86), c, 0, 0.43); for (const s of [-1, 1]) at(cone(0.13, 0.36, 10), c, s * 0.27, 0.62, 0.04, 0, 0, s * 0.7); at(ball(0.095), skin, 0, 0.97); at(cone(0.05, 0.22), mat('#d8d3c8'), 0, 0.83, 0.09, Math.PI - 0.2); eyes(0.98, 0.09); at(box(0.2, 0.24, 0.13), ink, 0, 1.15); at(box(0.24, 0.05, 0.16), brass, 0, 1.06); for (let i = 0; i < 7; i++) at(ball(0.022, 6), mat('#3b1f12'), Math.sin(i - 3) * 0.09, 0.77 - Math.cos((i - 3) * 0.5) * 0.09, 0.15); at(cyl(0.016, 0.016, 1.35), wood, 0.4, 0.68); at(ring(0.09, 0.016), brass, 0.4, 1.42); }
  if (id === 'nga') { const c = mat('#1d5a63', 0.4, 0.2); at(lathe([[0, 0], [0.3, 0], [0.22, 0.07], [0.09, 0.26], [0.13, 0.52], [0.08, 0.66], [0.12, 0.84], [0.05, 0.92], [0, 0.92]]), c); at(ball(0.09), skin, 0, 1.02); at(ball(0.1), ink, 0.02, 1.05, -0.025); eyes(1.02, 0.085, 0.038); at(cone(0.045, 0.42, 4), ink, -0.1, 1.28, -0.02, 0, 0, 0.35); arm(-0.17, 0.74, 0.34, -0.5, skin); arm(0.17, 0.95, 0.36, 2.4, skin); for (let i = 0; i < 5; i++) at(box(0.05, 0.26, 0.008), mat('#d6b25a'), 0.34 + (i - 2) * 0.055, 1.22, 0, 0, 0, -(i - 2) * 0.28); }
  if (id === 'phan') { const c = mat('#5c5648'); for (const s of [-1, 1]) at(cyl(0.065, 0.06, 0.36), c, s * 0.12, 0.18); const b = at(ball(0.29), c, 0, 0.56, 0.02); b.scale.set(1, 1.05, 0.95); at(ball(0.115), skin, 0, 0.94); eyes(0.95, 0.11); at(box(0.12, 0.025, 0.03), ink, 0, 0.9, 0.11); at(cyl(0.22, 0.22, 0.02, 20), mat('#2f2a26'), 0, 1.01); at(cyl(0.11, 0.13, 0.14, 20), mat('#2f2a26'), 0, 1.09); arm(-0.33, 0.54, 0.36, -0.35, c); arm(0.33, 0.54, 0.36, 0.35, c); at(box(0.08, 0.24, 0.34), mat('#4a2513'), 0.44, 0.28); }
  if (id === 'sau') { const c = mat('#4d5a34'); for (const s of [-1, 1]) at(cyl(0.06, 0.06, 0.3), c, s * 0.1, 0.15); at(ball(0.2), c, 0, 0.5, -0.04); at(ball(0.17), c, 0, 0.68, -0.15); at(ball(0.095), skin, 0, 0.7, 0.16); eyes(0.71, 0.25, 0.04); at(cyl(0.2, 0.2, 0.02, 18), mat('#a98d50'), 0, 0.77, 0.15, 0.2); at(ball(0.1), mat('#a98d50'), 0, 0.79, 0.14); arm(-0.22, 0.46, 0.36, -0.4, c); arm(0.23, 0.5, 0.36, 0.7, c); at(cyl(0.018, 0.018, 1.05), wood, 0.38, 0.62, 0.05); at(box(0.2, 0.26, 0.03), iron, 0.38, 1.2, 0.05); }
  if (id === 'nam') { const c = mat('#7a4a32'); at(cyl(0.2, 0.28, 0.6), c, 0, 0.3); at(ball(0.21), c, 0, 0.62); at(box(0.3, 0.42, 0.03), bone, 0, 0.36, 0.25, -0.12); at(ball(0.11), skin, 0, 0.92); const k = at(ball(0.135), mat('#b0793c'), 0, 0.95, -0.03); k.scale.set(1, 1.05, 0.95); for (const s of [-1, 1]) at(cone(0.05, 0.16, 6), mat('#b0793c'), s * 0.09, 0.8, 0.05, Math.PI, 0, s * 0.6); eyes(0.92, 0.105); arm(-0.28, 0.56, 0.32, -0.7, c); arm(0.3, 0.7, 0.32, 1.9, c); at(cyl(0.015, 0.015, 0.4), iron, 0.45, 0.98); at(ball(0.07), iron, 0.45, 1.2); at(cyl(0.13, 0.11, 0.17), iron, -0.42, 0.4, 0.05); }
  return g;
}
function stranger() { // the shadow nobody owns: a leaf hat, no face, arms too long
  const g = new T.Group(), k = new T.MeshBasicMaterial({ color: '#030506', fog: false }), at = (...a) => { const o = put(g, ...a); o.castShadow = false; return o; };
  at(lathe([[0, 0], [0.42, 0.02], [0.3, 0.3], [0.2, 1.1], [0.24, 1.5], [0.1, 1.68], [0, 1.7]]), k); at(ball(0.13), k, 0, 1.78); at(cone(0.5, 0.36, 22), k, 0, 1.98);
  for (const s of [-1, 1]) { at(cyl(0.035, 0.05, 1.15), k, s * 0.33, 0.98, 0.05, 0, 0, s * 0.16); for (let i = -1; i < 2; i++) at(cone(0.016, 0.26, 5), k, s * (0.43 + i * 0.035), 0.3, 0.05, Math.PI, 0, i * 0.12); at(ball(0.017, 6), new T.MeshBasicMaterial({ color: '#8dffc4', fog: false }), s * 0.045, 1.78, 0.125); }
  const halo = sprite(softTex, '#5dffae', 0.34, true); halo.scale.set(3.4, 4.6, 1); halo.position.set(0, 1.15, -0.1); halo.renderOrder = -1; g.add(halo);
  return g;
}

// ---- Furniture: back to the wall, facing +z. slots: where small things rest ----------------
const stand = m => (root.ART.on ? ghost : m);
const FURN = {
  shelf(g, r) { put(g, box(2, 0.08, 0.6), darkWood, 0, 0.04, 0.3); for (const s of [-1, 1]) put(g, box(0.08, 2.9, 0.6), darkWood, s * 0.98, 1.45, 0.3); put(g, box(1.96, 2.9, 0.05), wood, 0, 1.45, 0.03); put(g, box(2.2, 0.12, 0.7), darkWood, 0, 2.94, 0.33); const slots = [], books = []; for (let i = 0; i < 3; i++) { const y = 0.62 + i * 0.78; put(g, box(1.96, 0.06, 0.56), darkWood, 0, y - 0.03, 0.31); let x = -0.85; const n = 3 + r.int(4); if (root.ART.on) { books.push([-0.62, y, 0.3]); for (let b = 0; b < n; b++) r(); for (let b = 0; b < n; b++) r(); x += 0.1 * n; } else for (let b = 0; b < n; b++) { const h = 0.34 + r() * 0.18; put(g, box(0.09, h, 0.3), mat(r.pick(['#4c2f2a', '#3c4a3a', '#5a4a2a', '#2f3a4c'])), x, y + h / 2, 0.2); x += 0.1; } slots.push([Math.min(0.1, x + 0.42), y, 0.36], [0.68, y, 0.36]); } return { slots, books }; },
  desk(g) { put(g, box(1.9, 0.09, 0.95), wood, 0, 0.95, 0.52); for (const x of [-0.85, 0.85]) for (const z of [0.12, 0.9]) put(g, cyl(0.06, 0.04, 0.92, 8), darkWood, x, 0.46, z); put(g, box(0.62, 0.26, 0.8), darkWood, 0.55, 0.78, 0.5); put(g, ball(0.035), brass, 0.55, 0.78, 0.92); return { slots: [[-0.65, 1, 0.5], [0, 1, 0.55], [0.65, 1, 0.5], [-0.35, 0, 0.55]] }; },
  fireplace(g) { put(g, box(2.1, 1.5, 0.6), stone, 0, 0.75, 0.3); put(g, box(1.15, 1, 0.62), ink, 0, 0.5, 0.31); put(g, box(2.4, 0.13, 0.8), mat('#55585e', 0.9), 0, 1.56, 0.38); put(g, box(1.4, 2.6, 0.4), stone, 0, 2.9, 0.2); for (let i = 0; i < 3; i++) put(g, cyl(0.07, 0.07, 0.8, 8), darkWood, 0, 0.1 + i * 0.07, 0.42 + (i % 2) * 0.1, 0, i * 0.5, Math.PI / 2); put(g, ball(0.09, 8), mat('#b6421a', 0.6, 0, 1), 0.1, 0.12, 0.52); put(g, ball(0.06, 8), mat('#b6421a', 0.6, 0, 1), -0.2, 0.1, 0.55); return { slots: [[-0.85, 1.63, 0.4], [0, 1.63, 0.4], [0.85, 1.63, 0.4]] }; },
  piano(g) { const ink = polished('#121015', 0.16, 0); put(g, box(1.9, 1.5, 0.55), ink, 0, 0.75, 0.3); put(g, box(1.9, 0.1, 0.42), ink, 0, 0.86, 0.74); put(g, box(1.7, 0.04, 0.26), bone, 0, 0.93, 0.78); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) put(g, box(0.055, 0.035, 0.15), ink, -0.76 + i * 0.118, 0.965, 0.73); for (const s of [-1, 1]) put(g, box(0.1, 0.84, 0.1), ink, s * 0.88, 0.42, 0.88); put(g, box(2, 0.07, 0.62), ink, 0, 1.53, 0.31); return { slots: [[-0.6, 1.57, 0.32], [0.1, 1.57, 0.32], [0.7, 1.57, 0.32]] }; },
  armchair(g) { const c = stand(mat('#5b2f33', 0.95)); put(g, box(1.1, 0.4, 0.9), c, 0, 0.42, 0.62); put(g, box(1.1, 1.25, 0.25), c, 0, 0.95, 0.2, -0.12); for (const s of [-1, 1]) { put(g, box(0.22, 0.4, 0.95), c, s * 0.62, 0.72, 0.62); put(g, cyl(0.12, 0.12, 0.95), c, s * 0.62, 0.92, 0.62, Math.PI / 2); put(g, ball(0.1), c, s * 0.5, 1.6, 0.13); } return { slots: [[0, 0.63, 0.66]], model: ['armchair', 1.62, 1.6, 1.36, 0, 0.62] }; },
  coffin(g) { const c = timber('#3b2a20'); put(g, box(1.95, 0.5, 0.75), c, 0, 0.5, 0.55); put(g, box(2.05, 0.1, 0.85), darkWood, 0, 0.8, 0.55); for (const s of [-1, 1]) put(g, box(0.2, 0.26, 0.8), stone, s * 0.7, 0.13, 0.55); put(g, box(0.9, 0.03, 0.08), brass, 0, 0.87, 0.55); put(g, box(0.08, 0.03, 0.42), brass, -0.18, 0.87, 0.55); return { slots: [[-0.72, 0.86, 0.55], [0.72, 0.86, 0.6]] }; },
  barrels(g) { for (const [x, z, y] of [[-0.55, 0.55, 0], [0.55, 0.55, 0], [0, 0.45, 1.05]]) { put(g, lathe([[0, 0], [0.36, 0], [0.47, 0.5], [0.36, 1], [0, 1]], 16), wood, x, y, z); for (const h of [0.2, 0.8]) put(g, ring(0.43, 0.022), iron, x, y + h, z, Math.PI / 2); } return { slots: [[-0.72, 1.02, 0.72], [0.72, 1.02, 0.72], [0, 2.07, 0.45]] }; },
  plant(g, r) { put(g, cyl(0.36, 0.26, 0.55, 12), stand(mat('#7b5140')), 0, 0.28, 0.5); if (root.ART.on) for (let i = 0; i < 11; i++) r(); else for (let i = 0; i < 11; i++) { const a = i * 0.571, l = 0.7 + r() * 0.7; const b = put(g, cone(0.09, l, 5), mat(i % 2 ? '#35563c' : '#28452f'), Math.cos(a) * 0.24, 0.55 + l * 0.42, 0.5 + Math.sin(a) * 0.2, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.6); b.receiveShadow = false; } return { slots: [[0.75, 0, 0.55]], model: ['plant', 1.5, 2.1, 1.5, 0, 0.52] }; },
  mirror(g) { put(g, box(1.2, 2.5, 0.12), brass, 0, 1.4, 0.25, -0.08); put(g, box(1, 2.25, 0.14), polished('#7d95a1', 0.22, 0.55), 0, 1.4, 0.255, -0.08); put(g, box(1.35, 0.12, 0.6), darkWood, 0, 0.06, 0.3); put(g, cone(0.4, 0.4, 4), brass, 0, 2.78, 0.14, 0, 0.785); return { slots: [[0.85, 0, 0.6], [-0.85, 0, 0.6]] }; },
  chest(g) { const c = timber('#6b4022'); put(g, box(1.5, 0.08, 0.9), c, 0, 0.04, 0.6); for (const z of [0.18, 1.02]) put(g, box(1.5, 0.62, 0.07), c, 0, 0.35, z); for (const s of [-1, 1]) put(g, box(0.07, 0.62, 0.84), c, s * 0.72, 0.35, 0.6); const lid = new T.Group(); lid.userData.live = true; lid.position.set(0, 0.68, 0.17); g.add(lid); const l = put(lid, cyl(0.44, 0.44, 1.52, 16), c, 0, 0.02, 0.43, 0, 0, Math.PI / 2); l.scale.set(0.45, 1, 1); for (const s of [-1, 1]) { put(lid, box(0.1, 0.05, 0.92), iron, s * 0.5, 0.2, 0.43); put(g, box(0.1, 0.62, 0.03), iron, s * 0.5, 0.35, 1.07); } put(g, box(0.18, 0.2, 0.05), brass, 0, 0.55, 1.08); return { slots: [], inside: [[-0.38, 0.09, 0.6], [0.36, 0.09, 0.6]], open: k => { lid.rotation.x = -1.9 * k; } }; },
  cabinet(g) { const c = timber('#4e3020'); put(g, box(1.7, 2.3, 0.06), c, 0, 1.2, 0.05); for (const s of [-1, 1]) put(g, box(0.07, 2.3, 0.75), c, s * 0.83, 1.2, 0.4); for (const y of [0.1, 1.15, 2.32]) put(g, box(1.72, 0.07, 0.75), c, 0, y, 0.4); put(g, box(1.95, 0.12, 0.9), darkWood, 0, 2.42, 0.43); const doors = [-1, 1].map(s => { const d = new T.Group(); d.userData.live = true; d.position.set(s * 0.8, 1.22, 0.79); g.add(d); put(d, box(0.79, 2.14, 0.06), c, -s * 0.4, 0, 0); put(d, box(0.5, 0.8, 0.075), darkWood, -s * 0.4, 0.5, 0); put(d, box(0.5, 0.8, 0.075), darkWood, -s * 0.4, -0.5, 0); put(d, ball(0.04), brass, -s * 0.72, 0, 0.05); return d; }); return { slots: [[-0.5, 2.49, 0.45], [0.5, 2.49, 0.45]], inside: [[-0.4, 1.2, 0.42], [0.4, 0.15, 0.42]], open: k => { doors[0].rotation.y = -2 * k; doors[1].rotation.y = 2 * k; } }; },
  clock(g, r, hour) { put(g, box(0.95, 0.5, 0.65), darkWood, 0, 0.25, 0.35); put(g, box(0.7, 1.5, 0.5), wood, 0, 1.2, 0.33); put(g, box(1.05, 1.02, 0.62), darkWood, 0, 2.4, 0.35); put(g, cone(0.72, 0.4, 4), darkWood, 0, 3.1, 0.35, 0, 0.785); put(g, box(0.4, 1.1, 0.02), ink, 0, 1.2, 0.59); put(g, cyl(0.012, 0.012, 0.8), brass, 0.06, 1.3, 0.61, 0, 0, 0.12); put(g, cyl(0.12, 0.12, 0.03, 18), brass, 0.11, 0.9, 0.62, Math.PI / 2); const h = hour || 1 + r.int(12); const t = tex(256, 256, c => { c.fillStyle = '#e9dcb8'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.strokeStyle = '#1b1a20'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 120, 0, 7); c.stroke(); c.fillStyle = '#1b1a20'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i < 13; i++) c.fillText(i, Math.sin(i * Math.PI / 6) * 96, -Math.cos(i * Math.PI / 6) * 96); c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -76); c.stroke(); c.rotate(h * Math.PI / 6); c.strokeStyle = '#8c1f22'; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -56); c.stroke(); }); const f = put(g, plane(0.86, 0.86), new T.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.16 }), 0, 2.4, 0.67); f.userData.own = true; return { slots: [], clock: true }; },
};
const FAVOUR = [ // what each wing leans towards
  ['desk', 'armchair', 'mirror'], ['shelf', 'shelf', 'desk'], ['plant', 'plant', 'desk'], ['barrels', 'barrels', 'chest'], ['piano', 'armchair', 'shelf'],
  ['coffin', 'fireplace', 'shelf'], ['chest', 'barrels', 'desk'], ['mirror', 'mirror', 'cabinet'], ['coffin', 'cabinet', 'coffin'], ['mirror', 'coffin', 'plant'],
];

// ---- The stage ---------------------------------------------------------------------------
const W = { R, H, RUNE_PATHS, thing, person, stranger, cam: { yaw: 0.6, pitch: 0.72, dist: 13.2 } };
W.init = function (canvas, cheap, level, fps) {
  W.cheap = cheap;
  W.renderer = new T.WebGLRenderer({ canvas, antialias: !cheap });
  W.renderer.shadowMap.enabled = !cheap; W.renderer.shadowMap.type = T.PCFShadowMap; W.renderer.shadowMap.autoUpdate = false;
  W.renderer.toneMapping = T.ACESFilmicToneMapping; W.renderer.toneMappingExposure = 1.3;
  W.scene = new T.Scene(); W.scene.background = new T.Color('#05080c'); W.scene.fog = new T.FogExp2('#0a141c', 0.03);
  W.camera = new T.PerspectiveCamera(42, 16 / 9, 0.1, 80);
  W.hemi = new T.HemisphereLight('#7fa0c4', '#2c2018', 1); W.scene.add(W.hemi);
  W.moon = new T.DirectionalLight('#6f93b8', 1); W.moon.position.set(-2, 7, 9); W.scene.add(W.moon);
  W.lamp = new T.PointLight('#ffc48a', 90, 0, 1.75); W.scene.add(W.lamp); // the candle: a soft glow all round, and a cone that throws the shadows in one pass
  const k = W.beam = new T.SpotLight('#ffc48a', 90, 0, 1.28, 0.7, 1.75); k.shadow.bias = -0.003; k.shadow.normalBias = 0.04; k.shadow.camera.near = 0.25; k.shadow.camera.far = 13; W.scene.add(k, k.target);
  const q = W.q = root.Realistic(W.renderer, { cheap, level, fps }); W.renderer.info.autoReset = false;
  W.halo = sprite(softTex, '#ffe2a0', 0.5, true); W.halo.scale.setScalar(1.5); W.halo.visible = false; W.scene.add(W.halo);
  W.wisp = new T.Group(); const a = sprite(softTex, '#6dffb4', 0.9, true); a.scale.setScalar(1.3); const b = sprite(softTex, '#ffffff', 1, true); b.scale.setScalar(0.35); W.wisp.add(a, b); W.wisp.visible = false; W.scene.add(W.wisp);
  q.onChange(() => W.resize());
};
W.sky = async function () { await W.q.sky(W.scene, 'night.hdr'); };
W.resize = function () {
  const c = W.q.config, k = W.beam; W.renderer.setPixelRatio(W.q.ratio); W.renderer.setSize(innerWidth, innerHeight, false);
  k.castShadow = !W.cheap && c.shadow > 0; if (c.shadow && k.shadow.mapSize.x !== c.shadow) { k.shadow.map?.dispose(); k.shadow.map = null; k.shadow.mapSize.set(c.shadow, c.shadow); }
  if (c.bloom && !W.cheap) {
    if (!W.composer) { W.composer = new T.EffectComposer(W.renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })); W.composer.addPass(new T.RenderPass(W.scene, W.camera)); W.composer.addPass(new T.UnrealBloomPass(new T.Vector2(1, 1), 0.2, 0.45, 1)); W.composer.addPass(new T.OutputPass()); }
    W.composer.setPixelRatio(W.q.ratio); W.composer.setSize(innerWidth, innerHeight);
  } W.camera.aspect = innerWidth / innerHeight; W.camera.updateProjectionMatrix();
};
W.draw = function () { W.renderer.info.reset(); if (W.q.config.bloom && !W.cheap) W.composer.render(); else W.renderer.render(W.scene, W.camera); };

function wallpaper(w) {
  return tex(256, 256, g => {
    g.fillStyle = w.wall; g.fillRect(0, 0, 256, 256); g.fillStyle = g.strokeStyle = w.ink; g.lineWidth = 3;
    for (const [x, y] of [[64, 64], [192, 192]]) { g.save(); g.translate(x, y); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(0, -52); g.bezierCurveTo(34, -30, 40, 6, 0, 44); g.bezierCurveTo(16, 10, 12, -14, 0, -52); g.fill(); g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(46, 44, 56, 4, 30, -4); g.stroke(); g.restore(); } g.restore(); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + (i % 5) * 0.012})`; g.fillRect((i * 53) % 256, (i * 97) % 256, 2 + (i % 4), 14 + (i % 30)); }
  }, [4, 1.7]);
}
function planks(w) {
  return tex(512, 512, g => {
    g.fillStyle = w.floor; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 3; x++) { const X = x * 230 + (y % 3) * 90, k = ((y * 7 + x * 13 + 26) % 9) / 9; g.fillStyle = `rgba(0,0,0,${0.05 + k * 0.28})`; g.fillRect(X, y * 64, 228, 62); g.strokeStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X, y * 64 + 9 + i * 14); g.bezierCurveTo(X + 80, y * 64 + 3 + i * 15, X + 150, y * 64 + 18 + i * 13, X + 228, y * 64 + 9 + i * 14); g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,.6)'; for (let y = 0; y <= 8; y++) g.fillRect(0, y * 64 - 2, 512, 3);
  }, [2, 2]);
}
function rug(r) {
  return tex(512, 512, g => {
    const a = r.pick(['#4a2328', '#24394a', '#2f4030', '#43345a']); g.fillStyle = a; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#a98a50'; g.lineWidth = 10; g.strokeRect(24, 24, 464, 464); g.lineWidth = 3; g.strokeRect(48, 48, 416, 416);
    g.translate(256, 256); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, -60); g.bezierCurveTo(30, -110, 30, -150, 0, -185); g.bezierCurveTo(-30, -150, -30, -110, 0, -60); g.stroke(); }
    g.beginPath(); g.arc(0, 0, 48, 0, 7); g.stroke(); rune(g, r.int(8), 0, 0, 60, '#a98a50', 2);
  });
}
function portrait(r) {
  return tex(192, 256, g => {
    const a = g.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, '#2b2620'); a.addColorStop(1, '#4b3a28'); g.fillStyle = a; g.fillRect(0, 0, 192, 256);
    g.fillStyle = '#15120f'; g.beginPath(); g.moveTo(16, 256); g.bezierCurveTo(20, 170, 60, 164, 96, 158); g.bezierCurveTo(132, 164, 172, 170, 176, 256); g.fill();
    g.fillStyle = '#a88b69'; g.beginPath(); g.ellipse(96, 112, 32, 44, 0, 0, 7); g.fill();
    g.fillStyle = '#15120f'; const k = r.int(4); g.beginPath(); if (k === 0) { g.ellipse(96, 80, 42, 34, 0, Math.PI, 0); g.fill(); } else if (k === 1) { g.fillRect(42, 72, 108, 9); g.fillRect(64, 26, 64, 50); } else if (k === 2) { g.ellipse(96, 88, 46, 52, 0, Math.PI * 0.95, 0.05 * Math.PI); g.fill(); g.beginPath(); g.ellipse(96, 34, 22, 18, 0, 0, 7); g.fill(); } else { g.moveTo(34, 84); g.lineTo(96, 24); g.lineTo(158, 84); g.fill(); }
    for (const s of [-1, 1]) { g.fillStyle = '#0c0a09'; g.beginPath(); g.ellipse(96 + s * 13, 108, 8, 5, 0, 0, 7); g.fill(); g.fillStyle = '#d8e8d0'; g.beginPath(); g.ellipse(96 + s * 13, 108, 2, 2, 0, 0, 7); g.fill(); } g.fillStyle = '#5a3a2c'; g.fillRect(84, 134, 24, 3);
  });
}
const textured = (t, rough = 0.9) => new T.MeshStandardMaterial({ map: t, roughness: rough });
const wraps = {};
function scan(name, x, y, k = 1) { // a scanned bump and roughness, to lay over a painted picture
  if (!root.ART.on) return {}; const key = [name, x, y].join(); const w = wraps[key] || (wraps[key] = ['normalMap', 'roughnessMap'].map(m => { const t = root.ART.surf[name][m].clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 4; t.needsUpdate = true; return t; }));
  return { normalMap: w[0], normalScale: new T.Vector2(k, k), roughnessMap: w[1], roughness: 1 };
}
const FLOOR = ['parquet', 'parquet', 'stone', 'stone', 'parquet', 'stone', 'planks', 'parquet', 'tiles', 'planks'], floors = {};
function ground(L, wing) {
  if (!root.ART.on) return textured(planks(wing)); const n = FLOOR[L.wing]; if (floors[n]) return floors[n];
  const reps = n === 'planks' ? 5 : 4, t = root.ART.surf[n].map.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(reps, reps); t.anisotropy = 8; t.needsUpdate = true;
  const m = floors[n] = new T.MeshStandardMaterial({ map: t, color: { parquet: '#a9a6a4', planks: '#d8c4b0', stone: '#77787c', tiles: '#a8b0b0' }[n], ...scan(n, reps, reps, 1.2) }); root.ART.shared.add(m); return m;
}
const spot = (x, y, z, sx, sy, sz, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(sx, sy, sz));
const SIZE = { armchair: [0.84, 1.07, 0.76], table: [0.8, 0.75, 0.8], plant: [0.58, 1.34, 0.64], frame: [0.6, 0.84, 0.02], books: [0.56, 0.24, 0.16] };
function dispose(o) {
  const known = new Set(Object.values(mats)); o.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.userData.baked) m.geometry.dispose(); if (m.isMesh && m.material !== ghost && !known.has(m.material) && !root.ART.shared.has(m.material)) { for (const k of ['map', 'emissiveMap']) if (m.material[k]) m.material[k].dispose(); m.material.dispose(); } });
}

W.build = function (L, wing) {
  if (W.room) { W.scene.remove(W.room); dispose(W.room); }
  const r = root.LEVELS.makeRng(L.seed), room = W.room = new T.Group(); W.scene.add(room);
  Object.assign(W, { walls: [], boxes: [], items: [], tiles: [], stones: [], wheels: [], people: [], loose: [], furn: [], pile: 0, board: null, figure: null, clock: null });
  W.halo.visible = W.wisp.visible = false;
  W.moon.color.set(wing.moon); W.hemi.color.set(wing.moon);
  const fl = put(room, plane(R * 2, R * 2), ground(L, wing), 0, 0, 0, -Math.PI / 2); fl.castShadow = false;
  put(room, box(R * 2 + 0.3, 0.5, R * 2 + 0.3), mat(wing.trim), 0, -0.26).castShadow = false;
  const rg = put(room, plane(6, 6), new T.MeshStandardMaterial({ map: rug(r), roughness: 1, ...scan('carpet', 5, 5, 1.6) }), 0, 0.012, 0, -Math.PI / 2); rg.castShadow = false;

  // four walls, each hidden when the camera is behind it
  const paperMat = new T.MeshStandardMaterial({ map: wallpaper(wing), roughness: 0.95, ...scan('plaster', 4, 1.7, 1.5) }), trim = mat(wing.trim, 0.8); trim.userData.surf = 'wood';
  const place = { armchair: [], plant: [], books: [], table: [] };
  for (let i = 0; i < 4; i++) {
    const w = new T.Group(); w.rotation.y = i * Math.PI / 2; room.add(w); W.walls.push(w);
    const p = put(w, plane(R * 2, H), paperMat, 0, H / 2, -R); p.castShadow = false;
    put(w, box(R * 2, 0.95, 0.06), trim, 0, 0.48, -R + 0.03); put(w, box(R * 2, 0.08, 0.12), trim, 0, 0.98, -R + 0.05); put(w, box(R * 2, 0.16, 0.2), trim, 0, H - 0.08, -R + 0.08);
    for (let x = -4; x <= 4; x++) put(w, box(0.07, 0.8, 0.09), trim, x * 1.15, 0.48, -R + 0.05);
    if (i === 0) { // the way on
      put(w, box(1.9, 3.1, 0.12), darkWood, 0, 1.55, -R + 0.07);
      const back = W.beyond = put(w, box(1.5, 2.75, 0.02), new T.MeshBasicMaterial({ color: '#0b1512' }), 0, 1.38, -R + 0.14); back.castShadow = false;
      const d = W.door = new T.Group(); d.userData.live = true; d.position.set(-0.74, 0, -R + 0.18); w.add(d);
      put(d, box(1.48, 2.72, 0.09), wood, 0.74, 1.36); for (const y of [0.75, 1.95]) for (const x of [0.4, 1.08]) put(d, box(0.5, 0.9, 0.05), darkWood, x, y, 0.045); put(d, ring(0.09, 0.022), brass, 1.32, 1.3, 0.09); put(d, box(0.14, 0.24, 0.03), brass, 1.32, 1.36, 0.06);
      put(w, cone(1.15, 0.6, 3), trim, 0, 3.35, -R + 0.06, 0, Math.PI, 0).scale.z = 0.12;
    } else if (i === 2) { // the window and its moon
      put(w, box(1.9, 2.4, 0.12), trim, 0, 2.3, -R + 0.05); put(w, box(1.6, 2.1, 0.02), new T.MeshBasicMaterial({ color: wing.moon, fog: false }), 0, 2.3, -R + 0.12).castShadow = false;
      for (const x of [-0.4, 0, 0.4]) put(w, box(0.05, 2.1, 0.05), trim, x, 2.3, -R + 0.15); for (const y of [1.8, 2.5, 3]) put(w, box(1.6, 0.05, 0.05), trim, 0, y, -R + 0.15);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) put(w, cyl(0.09, 0.12, 2.9, 8), cloth, s * (0.88 + k * 0.13), 2.1, -R + 0.2 + (k % 2) * 0.07);
    } else for (const x of [-1.5, 1.5]) { const f = new T.Group(); f.position.set(x, 3.2, -R + 0.08); f.rotation.z = (r() - 0.5) * 0.12; w.add(f); if (root.ART.on) root.ART.place('frame', [spot(0, -0.62, 0, 1.0 / 0.6, 1.24 / 0.84, 3)], f, { only: root.ART.model.frame.length - 1 }); else put(f, box(0.98, 1.24, 0.07), brass); put(f, plane(0.84, 1.1), textured(portrait(r)), 0, 0, 0.05).castShadow = false; }
  }

  // furniture: ten places along the walls
  const needBox = (L.items || L.clues || []).filter(i => i.hidden).length;
  const spots = []; for (let i = 0; i < 4; i++) for (const x of i % 2 ? [-3.1, 0, 3.1] : [-3.1, 3.1]) spots.push([i, x]);
  const many = L.type === 'search' ? 10 : 6 + r.int(2), kinds = [];
  if (L.kind === 'shift') kinds.push('clock');
  for (let i = 0; i < Math.ceil(Math.min(needBox, 8) / 2); i++) kinds.push(i % 2 ? 'cabinet' : 'chest');
  if (L.type === 'search') kinds.push('shelf', 'desk', 'shelf');
  while (kinds.length < many) kinds.push(r() < 0.6 ? r.pick(FAVOUR[L.wing]) : r.pick(Object.keys(FURN).filter(k => k !== 'clock')));
  const slots = [], inside = [];
  r.shuffle(spots).slice(0, many).forEach(([i, x], k) => {
    const g = new T.Group(), kind = kinds[k], f = FURN[kind](g, r, L.hour);
    const hold = new T.Group(); hold.rotation.y = i * Math.PI / 2; g.position.set(x, 0, -R + 0.06); hold.add(g); room.add(hold); hold.updateMatrixWorld(true);
    const world = p => g.localToWorld(new T.Vector3(...p));
    f.slots.forEach(p => slots.push({ pos: world(p) }));
    if (root.ART.on) { const at = m => new T.Matrix4().multiplyMatrices(g.matrixWorld, m); if (f.model) { const [id, w, h, d, x, z] = f.model, s = SIZE[id]; place[id].push(at(spot(x, 0, z, w / s[0], h / s[1], d / s[2]))); } (f.books || []).forEach(([x, y, z]) => place.books.push(at(spot(x, y, z, 1.15, 1.75, 1.7, Math.PI)))); }
    if (f.inside) { const b = { group: g, open: f.open, k: 0, isOpen: false, i: W.boxes.length }; W.boxes.push(b); g.userData.pick = { type: 'box', i: b.i }; f.inside.forEach(p => inside.push({ pos: world(p), box: b })); }
    W.furn.push({ g, box: f.inside ? W.boxes[W.boxes.length - 1] : null });
    if (f.clock && L.kind === 'shift') { W.clock = g; g.userData.pick = { type: 'clock' }; }
  });
  const floor = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.2, d = 3.05 + (i % 2) * 0.55; floor.push({ pos: new T.Vector3(Math.cos(a) * d, 0.012, Math.sin(a) * d) }); }
  const open = [...r.shuffle(slots), ...r.shuffle(floor)], shut = r.shuffle(inside);

  const ease = s => s.pos.x + s.pos.z + (s.pos.y > 0.5 ? 0 : 6) + (s.pos.y > 2 ? 3 : 0);
  // carried objects: evidence, or everything the search is hidden among
  const list = L.items ? L.items.map((it, i) => ({ id: root.LEVELS.THINGS[it.kind].id, tint: root.LEVELS.TINTS[it.tint].id, hidden: it.hidden, i }))
    : (L.clues || []).map((c, i) => ({ id: c.prop, hidden: c.hidden, i }));
  if (L.n <= 3) open.sort((a, b) => ease(a) - ease(b)); // the first rooms lay their clues in plain view
  for (const it of list) {
    const s = it.hidden && shut.length ? shut.pop() : open.shift() || shut.pop(), g = thing(it.id, it.tint);
    g.position.copy(s.pos); g.rotation.y = r() * 6.28; if (!L.items) g.scale.setScalar(1.35);
    const h = new T.Mesh(ball(0.36, 8), mats.hit || (mats.hit = new T.MeshBasicMaterial({ visible: false }))); h.position.y = 0.22; g.add(h);
    g.userData.pick = { type: 'item', i: it.i }; room.add(g);
    const o = { group: g, id: it.id, i: it.i, box: s.box, taken: false, home: s.pos.clone() };
    if (!L.items) { o.glint = sprite(glint, '#ffe9b0', 0.9, true); o.glint.scale.setScalar(0.4); o.glint.position.copy(s.pos).y += 0.6; room.add(o.glint); }
    if (s.box) g.visible = false, o.glint && (o.glint.visible = false);
    W.items.push(o);
  }

  // the middle of the room: whatever this puzzle is worked on
  const mid = W.mid = new T.Group(); room.add(mid);
  const altar = (w, h = 0.86) => { put(mid, box(w, 0.14, w), stone, 0, h - 0.07); put(mid, box(w * 0.78, h - 0.24, w * 0.78), mat('#54575c', 0.95), 0, (h - 0.14) / 2 + 0.02); put(mid, box(w * 0.92, 0.12, w * 0.92), stone, 0, 0.06); return h; };
  if (L.type === 'deduce') {
    put(mid, cyl(1.55, 1.5, 0.12, 28), stand(wood), 0, 0.86); put(mid, cyl(0.22, 0.32, 0.8, 12), stand(darkWood), 0, 0.4); put(mid, cyl(0.8, 0.95, 0.1, 20), stand(darkWood), 0, 0.05); place.table.push(spot(0, 0, 0, 3.1 / 0.8, 0.92 / 0.75, 3.1 / 0.8));
    L.people.forEach((p, i) => { const g = new T.Group(), a = i / L.N * Math.PI * 2 + 0.5; put(g, cyl(0.3, 0.34, 0.07, 20), darkWood, 0, 0.035); const f = person(p.id); f.scale.setScalar(0.86); f.position.y = 0.07; g.add(f); g.position.set(Math.cos(a) * 1.05, 0.92, Math.sin(a) * 1.05); g.rotation.y = Math.PI / 2 - a; g.userData.pick = { type: 'person', i }; root.ART.bake([g], g, { plain: true }); mid.add(g); W.people.push(g); });
  } else if (L.type === 'cipher') {
    const n = L.goal.length, h = altar(2.5), b = W.board = new T.Group(); b.position.y = h; mid.add(b);
    const s = Math.min(1, 5.2 / (n * 0.62)), face = new T.Group(); face.position.set(0, 0.62, 0); face.rotation.x = -0.72; face.scale.setScalar(s * 1.12); b.add(face);
    put(face, box(n * 0.62 + 0.34, 1.62, 0.16), darkWood, 0, 0, -0.1); put(face, box(n * 0.62 + 0.42, 0.07, 0.2), brass, 0, 0.8, -0.1); put(face, box(n * 0.62 + 0.42, 0.07, 0.2), brass, 0, -0.8, -0.1);
    put(b, box(1.2, 0.42, 0.36), darkWood, 0, 0.2, -0.42);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.62, c = document.createElement('canvas'); c.width = 96; c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      const p = put(face, plane(0.5, 0.66), new T.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.3 }), x, 0, 0.0); p.castShadow = false;
      const up = put(face, cone(0.17, 0.2, 3), brass, x, 0.5, 0.02), dn = put(face, cone(0.17, 0.2, 3), brass, x, -0.5, 0.02, 0, 0, Math.PI); up.scale.z = dn.scale.z = 0.4;
      p.userData.pick = up.userData.pick = { type: 'wheel', i, by: 1 }; dn.userData.pick = { type: 'wheel', i, by: -1 };
      W.wheels.push({ c, t, mesh: p });
    }
  } else if (L.type === 'gears') {
    const u = L.size > 5 ? 0.56 : 0.68, h = altar(L.size * u + 0.4);
    for (let i = 0; i < L.size * L.size; i++) {
      const g = new T.Group(); g.position.set((i % L.size - (L.size - 1) / 2) * u, h, (Math.floor(i / L.size) - (L.size - 1) / 2) * u); mid.add(g);
      if (L.kind === 'net') {
        put(g, box(u * 0.94, 0.1, u * 0.94), mat('#33373d', 0.8), 0, 0.05); const pipes = [], spin = new T.Group(); spin.position.y = 0.11; g.add(spin);
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([x, z], k) => { if (L.masks[i] & (1 << k)) pipes.push(put(spin, box(x ? u * 0.5 : u * 0.17, 0.07, z ? u * 0.5 : u * 0.17), brass, x * u * 0.23, 0, z * u * 0.23)); });
        const ends = [1, 2, 4, 8].filter(b => L.masks[i] & b).length === 1; const core = i === L.src ? put(spin, geo('oct', () => new T.OctahedronGeometry(0.17)), amber, 0, 0.12) : put(spin, ends ? geo('oct2', () => new T.OctahedronGeometry(0.12)) : cyl(u * 0.13, u * 0.13, 0.08, 10), brass, 0, ends ? 0.07 : 0);
        if (i === L.src) spin.remove(core); const [body] = root.ART.bake([spin], spin, { plain: true, cast: false }); if (i === L.src) spin.add(core);
        W.tiles.push({ g, spin, body, dull: body.material, angle: 0 });
      } else {
        put(g, box(u * 0.9, 0.1, u * 0.9), mat('#3a3d42', 0.85), 0, 0.05); put(g, cyl(0.11, 0.13, 0.3, 12), bone, 0, 0.25);
        const f = sprite(litTex, '#fff', 1, true); f.scale.setScalar(0.9); f.position.y = 0.56; g.add(f); put(g, cyl(0.012, 0.012, 0.06), ink, 0, 0.42);
        W.tiles.push({ g, flame: f });
      }
      g.userData.pick = { type: 'tile', i };
    }
  } else if (L.type === 'ritual') {
    put(mid, cyl(0.75, 0.9, 0.5, 8), stone, 0, 0.25); put(mid, cyl(0.42, 0.3, 0.2, 14), iron, 0, 0.6);
    W.ember = sprite(softTex, '#6dffb4', 0.5, true); W.ember.position.y = 1; W.ember.scale.setScalar(1.6); mid.add(W.ember);
    for (let i = 0; i < L.stones; i++) {
      const a = i / L.stones * Math.PI * 2, g = new T.Group(); g.position.set(Math.cos(a) * 2.05, 0, Math.sin(a) * 2.05); g.rotation.y = Math.PI / 2 - a; mid.add(g);
      const slab = new T.Group(); slab.position.set(0, 0.6, 0); slab.rotation.x = -0.32; g.add(slab); put(slab, box(0.86, 1.15, 0.34), stone); put(g, box(1, 0.2, 0.62), mat('#54575c', 0.95), 0, 0.1);
      const t = tex(128, 128, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); rune(c, L.runes[i], 64, 64, 96, '#fff', 2.6); });
      const m = new T.MeshBasicMaterial({ map: t, color: '#b98a4a', transparent: true, blending: T.AdditiveBlending, depthWrite: false });
      for (const s of [0, 1]) { const q = put(slab, plane(0.74, 0.74), m, 0, 0.08, s ? -0.18 : 0.18, 0, s * Math.PI); q.castShadow = false; }
      const gl = sprite(softTex, '#6dffb4', 0, true); gl.scale.setScalar(2.4); gl.position.set(0, 0.8, 0); g.add(gl);
      g.userData.pick = { type: 'stone', i }; W.stones.push({ g, m, gl, on: 0 });
    }
  }

  // the candle that is the clock
  const c = W.candle = new T.Group(); const ca = r.pick([0.8, 2.36, 3.9, 5.5]); const cd = L.type === 'ritual' ? 3.05 : L.size > 5 ? 3 : 2.55; c.position.set(Math.cos(ca) * cd, 0, Math.sin(ca) * cd); room.add(c);
  put(c, cyl(0.03, 0.045, 1.5), iron, 0, 0.8); for (let i = 0; i < 3; i++) put(c, cyl(0.025, 0.03, 0.42), iron, Math.cos(i * 2.09) * 0.15, 0.12, Math.sin(i * 2.09) * 0.15, Math.sin(i * 2.09) * 0.9, 0, -Math.cos(i * 2.09) * 0.9); put(c, cyl(0.2, 0.1, 0.07), iron, 0, 1.56);
  c.traverse(o => { o.castShadow = false; });
  W.wax = put(c, cyl(0.09, 0.105, 1), new T.MeshStandardMaterial({ color: '#efe2c0', roughness: 0.6, emissive: '#c9782c', emissiveIntensity: 0.35 }), 0, 2.1); W.wax.castShadow = false;
  W.flame = sprite(flameTex, '#fff', 1, true); W.flame.scale.set(0.34, 0.68, 1); c.add(W.flame); W.glow = sprite(softTex, '#ff9c3a', 0.5, true); c.add(W.glow);

  if (L.type !== 'none') weigh(L, open);
  join(L, place);

  // mist on the floor and dust in the light
  W.mist = []; for (let i = 0; i < (W.cheap ? 5 : 12); i++) { const s = sprite(softTex, wing.moon, 0.1); s.scale.set(6, 1.9, 1); s.position.set((r() - 0.5) * 9, 0.35 + r() * 0.4, (r() - 0.5) * 9); s.userData.p = r() * 6.28; room.add(s); W.mist.push(s); }
  const n = 170, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (r() - 0.5) * 9.5; a[i * 3 + 1] = r() * 4; a[i * 3 + 2] = (r() - 0.5) * 9.5; }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(a, 3)); W.dust = new T.Points(dg, new T.PointsMaterial({ color: '#ffd9a0', size: 0.035, transparent: true, opacity: 0.55, depthWrite: false })); room.add(W.dust);

  // the shadow play shown when a case is solved
  const sc = document.createElement('canvas'); sc.width = 640; sc.height = 360; const st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace;
  W.play = new T.Mesh(plane(7.4, 4.16), new T.MeshBasicMaterial({ map: st, transparent: true, depthTest: false, fog: false, toneMapped: false })); W.play.renderOrder = 9; W.play.visible = false; room.add(W.play); W.playCanvas = sc; W.playTex = st;
  W.figure = stranger(); W.figure.visible = false; W.figure.userData.pick = { type: 'stranger' }; room.add(W.figure);
};
// Joins what never moves into a few meshes, and draws the scanned models. After weigh: physics reads the separate shapes.
function join(L, place) {
  const B = root.ART.bake, room = W.room, still = [];
  W.walls.forEach(w => B([w], w, { cast: false })); for (const f of W.furn) if (f.g.userData.pick) B([f.g], f.g); else still.push(f.g);
  W.stones.forEach(q => B([q.g], q.g)); if (W.board) B([W.board], W.board); B([W.candle], W.candle, { plain: true, cast: false });
  const tops = W.tiles.length ? W.tiles.map(t => { delete t.g.userData.pick; return t.g; }) : [], keep = W.tiles.map(t => t.spin); keep.forEach(s => s && (s.userData.pick = { type: 'none' }));
  B([...still, ...W.mid.children.filter(m => m.isMesh), ...tops], room); W.tiles.forEach((t, i) => { t.g.userData.pick = { type: 'tile', i }; if (t.spin) delete t.spin.userData.pick; const u = L.size > 5 ? 0.56 : 0.68; const h = new T.Mesh(box(u * 0.96, W.tiles[0].flame ? 0.5 : 0.24, u * 0.96), ghost); h.position.y = W.tiles[0].flame ? 0.25 : 0.12; t.g.add(h); });
  if (root.ART.on) { root.ART.place('armchair', place.armchair, room, { color: '#c98a86' }); root.ART.place('plant', place.plant, room); root.ART.place('books', place.books, room); root.ART.place('table', place.table, room); }
}
// Gives the finished room its weight: solid furniture, loose things, and in a search a heap that hides some of the targets.
function weigh(L, free) {
  const P = root.PHYS, r = root.LEVELS.makeRng(L.seed ^ 0x3d7f), tune = W.tune; P.start(); P.float = false;
  for (const f of W.furn) { const shut = P.furniture(f.g, !!f.box); if (f.box) f.box.shut = shut; }
  for (const m of W.mid.children.slice()) if (m.isMesh) { const g = new T.Group(); W.mid.add(g); g.add(m); P.furniture(g); W.mid.add(m); W.mid.remove(g); }
  W.stones.forEach(q => P.furniture(q.g)); P.pillar(W.candle.position.x, W.candle.position.z, 0.16, 3);
  const top = (shape, x, y, z) => { const b = new root.CANNON.Body({ type: root.CANNON.Body.STATIC, shape }); b.position.set(x, y, z); P.world.addBody(b); };
  W.people.forEach(g => top(new root.CANNON.Cylinder(0.3, 0.33, 1.05, 10), g.position.x, 1.44, g.position.z));
  if (W.board) top(new root.CANNON.Cylinder(1, 1, 1.1, 10), 0, 1.4, 0);
  if (W.tiles.length) { const u = (L.size > 5 ? 0.56 : 0.68) * L.size / 2; top(new root.CANNON.Box(new root.CANNON.Vec3(u, 0.08, u)), 0, 0.94, 0); }
  if (L.type === 'search') { // the heap falls as the door slams: targets first, so they end up underneath
    const low = W.items.filter(o => !o.box), aim = o => L.items[o.i].target ? 0 : 1; low.sort((a, b) => aim(a) - aim(b) || a.i - b.i);
    const n = Math.min(low.length, Math.round(W.items.length * tune.heap_share)); W.pile = n;
    low.slice(0, n).forEach((o, k) => { const a = k * 2.4 + r(), d = 0.06 + (k % 3) * 0.1; o.group.position.set(Math.cos(a) * d, 0.12 + k * 0.42, Math.sin(a) * d); o.group.rotation.y = r() * 6.28; o.home.set(o.group.position.x, 0.2, o.group.position.z); o.heap = true; });
  } else { // things with no secret, only weight
    const spots = free.filter(s => s.pos.y > 0.5).slice(0, 3).concat(free.filter(s => s.pos.y < 0.5)).slice(0, tune.loose_things), kinds = r.shuffle(root.LEVELS.THINGS.map(t => t.id)), tints = Object.keys(TINT);
    spots.forEach((s, i) => { const g = thing(kinds[i], r.pick(tints)); g.position.copy(s.pos); g.rotation.y = r() * 6.28; const h = new T.Mesh(ball(0.36, 8), mats.hit || (mats.hit = new T.MeshBasicMaterial({ visible: false }))); h.position.y = 0.22; g.add(h); g.userData.pick = { type: 'loose', i }; W.room.add(g); W.loose.push({ group: g, id: kinds[i], i, home: s.pos.clone() }); });
  }
  for (const o of [...W.items, ...W.loose]) { o.back = o.home; if (!o.box) P.add(o, o.id, !o.heap); }
}
W.held = p => (p.type === 'item' ? W.items.find(o => o.i === p.i) : p.type === 'loose' ? W.loose[p.i] : null);
const floorAt = new T.Plane(new T.Vector3(0, 1, 0), 0);
W.aim = function (px, py, y) { // where the pointer is, at the height a held thing is carried
  ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(ndc, W.camera); floorAt.constant = -y; const at = ray.ray.intersectPlane(floorAt, new T.Vector3()); if (!at) return null;
  at.x = Math.max(-4.7, Math.min(4.7, at.x)); at.z = Math.max(-4.7, Math.min(4.7, at.z)); at.y = y; return at;
};
W.wheel = function (i, text, runeId) {
  const w = W.wheels[i], g = w.c.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 128);
  a.addColorStop(0, '#8d7c57'); a.addColorStop(0.5, '#f0e3c0'); a.addColorStop(1, '#8d7c57'); g.fillStyle = a; g.fillRect(0, 0, 96, 128);
  g.fillStyle = '#1b1a20'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (runeId != null) { rune(g, runeId, 48, 30, 42, '#8c1f22', 2.6); g.font = 'bold 62px Georgia, serif'; g.fillText(text, 48, 90); }
  else { g.font = 'bold 84px Georgia, serif'; g.fillText(text, 48, 68); }
  w.t.needsUpdate = true;
};
W.litTile = function (i, on) { const t = W.tiles[i]; if (t.body) t.body.material = on ? root.ART.lit('#2fe08a') : t.dull; else t.flame.visible = on; };

// Two shadows on the wall: what happened, by the thing in the killer's hand. k runs 0 to 1.
W.shadowPlay = function (k, weapon) {
  const g = W.playCanvas.getContext('2d'); g.clearRect(0, 0, 640, 360);
  const fade = Math.min(1, k * 6, (1 - k) * 6), a = g.createRadialGradient(320, 190, 40, 320, 190, 310); a.addColorStop(0, `rgba(255,186,96,${0.92 * fade})`); a.addColorStop(0.6, `rgba(214,120,44,${0.6 * fade})`); a.addColorStop(1, 'rgba(160,70,20,0)'); g.save(); g.translate(320, 180); g.scale(1, 0.56); g.translate(-320, -190); g.fillStyle = a; g.fillRect(0, -200, 640, 800); g.restore();
  g.globalAlpha = fade; g.fillStyle = g.strokeStyle = '#120a08'; g.lineCap = 'round';
  const walk = Math.min(1, k / 0.4), hit = Math.max(0, Math.min(1, (k - 0.42) / 0.12)), fall = Math.max(0, Math.min(1, (k - 0.55) / 0.2)), kx = 130 + walk * 150, sway = Math.sin(k * 60) * 3 * (1 - walk);
  const body = (x, y, s) => { g.beginPath(); g.moveTo(x - 34 * s, y); g.bezierCurveTo(x - 30 * s, y - 90, x - 30 * s, y - 130, x - 6 * s, y - 150); g.lineTo(x + 10 * s, y - 150); g.bezierCurveTo(x + 30 * s, y - 130, x + 26 * s, y - 80, x + 34 * s, y); g.fill(); g.beginPath(); g.ellipse(x + 3 * s, y - 172, 19, 24, 0, 0, 7); g.fill(); };
  g.save(); g.translate(430, 320); g.rotate(fall * 1.45); body(0, 0, -1); g.lineWidth = 13; g.beginPath(); g.moveTo(-8, -128); g.lineTo(-46 - hit * 14, -96 - hit * 60); g.stroke(); g.restore();
  body(kx, 320 + sway, 1); const an = -2.2 + hit * 2, hx = kx + 14 + Math.cos(an) * 74, hy = 186 + sway + Math.sin(an) * 74; g.lineWidth = 15; g.beginPath(); g.moveTo(kx + 14, 186 + sway); g.lineTo(hx, hy); g.stroke();
  g.save(); g.translate(hx, hy); g.rotate(an + 0.5); g.beginPath();
  if (weapon === 'knife') { g.moveTo(0, -7); g.lineTo(58, 0); g.lineTo(0, 7); g.fill(); } else if (weapon === 'rope') { g.lineWidth = 6; g.ellipse(26, 14, 26, 17, 0, 0, 7); g.stroke(); } else if (weapon === 'bottle') { g.fillRect(0, -12, 30, 24); g.fillRect(28, -5, 18, 10); } else if (weapon === 'gun') { g.fillRect(-4, -8, 50, 11); g.fillRect(-4, -4, 13, 27); } else if (weapon === 'stick') { g.fillRect(0, -5, 62, 10); g.fillRect(56, -17, 9, 34); } else { g.lineWidth = 6; g.moveTo(0, 0); g.lineTo(52, -10); g.moveTo(0, 0); g.lineTo(52, 10); g.stroke(); }
  g.restore(); g.globalAlpha = 1; W.playTex.needsUpdate = true;
};

// One drawn frame. s: burn 0..1 (candle left), t: seconds, flare, door, playK, lights.
let frames = 0;
W.frame = function (s, tune) {
  const C = W.cam, cam = W.camera, tall = innerHeight > innerWidth ? Math.min(1.9, innerHeight / innerWidth * 1.15) : 1, d = C.dist * tall;
  cam.position.set(Math.sin(C.yaw) * Math.cos(C.pitch) * d, 1 + Math.sin(C.pitch) * d, Math.cos(C.yaw) * Math.cos(C.pitch) * d); cam.lookAt(0, C.look || 1.05, 0);
  const side = (s.shift || 0); if (side) cam.setViewOffset(innerWidth, innerHeight, side, 0, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset();
  if (W.room) {
    W.walls.forEach((w, i) => { const a = i * Math.PI / 2; w.visible = cam.position.x * Math.sin(a) + cam.position.z * Math.cos(a) + R > 0.2; });
    const flick = 1 + 0.05 * Math.sin(s.t * 11) + 0.035 * Math.sin(s.t * 23.7) + (s.burn < 0.2 ? 0.16 * Math.sin(s.t * 31) * Math.sin(s.t * 5.3) : 0), len = 0.12 + 0.95 * s.burn;
    const power = s.lightOn * (tune.dim_floor + (1 - tune.dim_floor) * Math.pow(s.burn, 0.75)) * flick * (1 + s.flare * 1.6);
    W.wax.scale.y = len; W.wax.position.y = 1.6 + len / 2; const fy = 1.6 + len + 0.27; W.flame.position.y = fy; W.flame.visible = W.glow.visible = s.lightOn > 0.05; W.flame.scale.set(0.34 * flick, 0.68 * flick * (0.7 + 0.3 * s.burn + s.flare * 0.8), 1); W.glow.position.y = fy; W.glow.scale.setScalar(2.6 * (0.5 + 0.5 * s.burn) * (1 + s.flare)); W.glow.material.opacity = 0.42 * flick;
    W.lamp.position.set(W.candle.position.x + Math.sin(s.t * 7) * 0.02, fy + 0.25, W.candle.position.z + Math.cos(s.t * 9) * 0.02); W.lamp.intensity = tune.candle_light * power * (W.beam.castShadow ? 0.45 : 1); W.beam.visible = W.beam.castShadow; W.beam.position.copy(W.lamp.position); W.beam.intensity = tune.candle_light * power * 0.75; W.beam.target.position.set(-W.candle.position.x * 0.25, 0, -W.candle.position.z * 0.25);
    W.hemi.intensity = (W.scene.environment ? 0.5 : 1.15) * tune.room_light * (0.45 + 0.55 * s.lightOn); W.scene.environmentIntensity = tune.sky_light * (0.3 + 0.7 * s.lightOn); W.moon.intensity = (0.95 + (s.bolt || 0) * 5) * tune.room_light; W.hemi.intensity += (s.bolt || 0) * 1.6; W.scene.fog.density = tune.fog;
    W.door.rotation.y = -1.9 * s.door; W.beyond.material.color.setRGB(0.04 + 0.3 * s.door, 0.08 + 0.95 * s.door, 0.07 + 0.6 * s.door);
    W.mist.forEach(m => { m.position.x += Math.sin(s.t * 0.13 + m.userData.p) * 0.003; m.position.z += Math.cos(s.t * 0.11 + m.userData.p) * 0.003; m.material.opacity = 0.075 + 0.05 * Math.sin(s.t * 0.3 + m.userData.p) + 0.06 * (1 - s.burn); });
    W.dust.rotation.y = s.t * 0.012; W.dust.position.y = Math.sin(s.t * 0.2) * 0.12;
    for (const o of W.items) if (o.glint) { o.glint.visible = !o.taken && (!o.box || o.box.k > 0.6); o.glint.position.copy(o.group.position).y += 0.6; o.glint.material.rotation = s.t * 0.8 + o.i; o.glint.material.opacity = 0.35 + 0.6 * Math.max(0, Math.sin(s.t * 2.6 + o.i * 1.7)); }
    if (W.board) W.board.rotation.y = C.yaw;
    if (W.figure.visible) W.figure.rotation.y = Math.atan2(cam.position.x - W.figure.position.x, cam.position.z - W.figure.position.z);
    if (W.play.visible) { W.play.position.set(-Math.sin(C.yaw) * 3.4, 2.7, -Math.cos(C.yaw) * 3.4); W.play.quaternion.copy(cam.quaternion); }
    W.stones.forEach(q => { const o = q.on; q.gl.material.opacity = o * 0.8; q.m.color.setRGB(0.72 - 0.2 * o, 0.54 + 0.46 * o, 0.29 + 0.45 * o); });
    if (W.halo.visible) W.halo.material.opacity = 0.35 + 0.15 * Math.sin(s.t * 6);
  }
  if (frames++ % 2 === 0) W.renderer.shadowMap.needsUpdate = true;
  W.draw();
};
const ray = new T.Raycaster(), ndc = new T.Vector2();
function seen(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
W.pick = function (px, py) { // the nearest thing under the pointer that can be used
  ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(ndc, W.camera);
  let near = null, low = Infinity, box = null, end = Infinity; const mid = new T.Vector3(); // near: only the generous ring round a small thing was touched
  for (const h of ray.intersectObjects([W.room], true)) {
    if (h.distance > end) break;
    if (h.object.isSprite || h.object.isPoints || h.object.userData.art || h.object === W.play || !seen(h.object)) continue;
    let o = h.object; while (o && !(o.userData && o.userData.pick)) o = o.parent;
    const hit = o && { ...o.userData.pick, group: o, d: h.distance };
    if (h.object.material === mats.hit) { h.object.getWorldPosition(mid); const off = ray.ray.distanceToPoint(mid); if (off < low) { low = off; near = hit; } continue; }
    if (hit && hit.type !== 'box') return hit; // the thing itself always wins over the ring round another
    if (end === Infinity) { box = hit; end = h.distance + 0.7; if (near) break; }
  }
  return near || box;
};
W.toScreen = function (v) { const p = v.clone().project(W.camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
W.gallery = function () { // every figure side by side
  W.build({ n: 2, type: 'none', wing: 0, seed: 5 }, root.STORY.WINGS[5]);
  const keep = W.room; W.scene.remove(keep); const g = new T.Group(); W.scene.add(g); W.room = null; W.scene.background.set('#3a4550'); W.scene.fog.density = 0;
  W.hemi.intensity = 3; W.moon.intensity = 2.5; W.lamp.position.set(0, 3, 7); W.lamp.intensity = 50;
  const list = root.LEVELS.PEOPLE.map(p => [p.name, person(p.id), 1.35]); const st = stranger(); list.push(['Kẻ Không Bóng', st, 0.85]);
  root.ART.bake([st], st); list.forEach(([, m]) => root.ART.bake([m], m, { plain: true }));
  const out = list.map(([name, m, s], i) => { const row = i < 6 ? 0 : 1, cols = row ? 5 : 6, x = ((row ? i - 6 : i) - (cols - 1) / 2) * 1.75, y = row ? -2.3 : 0.35; m.scale.setScalar(s); m.position.set(x, y, 0); g.add(m); put(g, cyl(0.6, 0.65, 0.07, 24), darkWood, x, y - 0.035, 0); return { name, at: new T.Vector3(x, y - 0.22, 0) }; });
  W.camera.position.set(0, 0.2, 9.4); W.camera.lookAt(0, -0.25, 0); W.camera.updateMatrixWorld(); W.beam.visible = false;
  return out;
};
root.WORLD = W;
})(window);
