// PROTOTYPE - NOT FOR PRODUCTION
// Question: Cảm giác lao dốc và ôm cua sát đường có mượt và đã không?
// Date: 2026-12-29
'use strict';
// game.js: the ride itself, the rules, the camera, the screens and the loop.

// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }); // live: tune.speed is CONFIG.speed.value
const STEP = 1 / 60;            // simulation step in seconds; motion is per second, never per frame
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 }; // a check may inject one
const CHEAP = params.get('render') === 'cheap'; // a headless shot or check: draws cheap; players never see it
const CHECK = CHEAP || params.has('manual') || params.has('seed') || params.has('scene'); // no save read or written
let seed;
function rng() { // mulberry32; every gameplay random call reads this, never Math.random
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const events = [];
const $ = id => document.getElementById(id), W3 = World, { clamp, mix, smooth } = World;
const fmt = (x, d = 1) => x.toFixed(d).replace('.', ','), num = x => Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, '.');

// ---- Input: keys by position (event.code), OS key repeat ignored ------------------------
const down = new Set(), hit = new Set(), pressed = code => hit.has(code);
const press = code => { down.add(code); hit.add(code); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'TEXTAREA') return; Sound.start(); if (!e.repeat) press(e.code);
  if (e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => down.delete(e.code));
addEventListener('pointerdown', e => { Sound.start(); if (e.pointerType === 'touch') { $('touch').hidden = false; touchSeen = true; } });
addEventListener('blur', () => down.clear());
addEventListener('contextmenu', e => e.preventDefault());
let touchSeen = matchMedia('(pointer: coarse)').matches; $('touch').hidden = !touchSeen;
for (const b of document.querySelectorAll('[data-hold]')) { // every finger holds its own key
  const c = b.dataset.hold, off = () => { down.delete(c); b.classList.remove('on'); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(c); b.classList.add('on'); });
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
}
{ // a thumb may slide from one arrow to the other without lifting
  const L = $('left'), keys = [...L.querySelectorAll('[data-hold]')];
  L.addEventListener('pointermove', e => { if (!e.buttons) return; for (const k of keys) { const r = k.getBoundingClientRect(), on = e.clientX >= r.left - 6 && e.clientX <= r.right + 6, c = k.dataset.hold; if (on && !down.has(c)) press(c); if (!on) down.delete(c); k.classList.toggle('on', on); } });
  L.addEventListener('pointerup', () => keys.forEach(k => { down.delete(k.dataset.hold); k.classList.remove('on'); }));
}
for (const b of document.querySelectorAll('[data-press]')) b.addEventListener('click', () => { hit.add(b.dataset.press); b.blur(); });
const steerInput = () => (down.has('ArrowRight') || down.has('KeyD') ? 1 : 0) - (down.has('ArrowLeft') || down.has('KeyA') ? 1 : 0);

// ---- The save ---------------------------------------------------------------------------
const blank = () => ({ best: 0, score: 0, top: 0, runs: 0, level: 'vua', fps: 60, mute: false });
let save = blank();
const keep = () => { if (!CHECK) Save.set(save).then(() => { if (!Save.ok) $('sMsg').textContent = 'Máy không cho lưu tiến trình.'; }); };

// ---- The view ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72; renderer.shadowMap.enabled = !CHEAP; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 20000);
const view = View(renderer, { cheap: CHEAP, level: params.get('level') || 'vua' });
let light = null, hero = null, foe = null, cars = [], skid = null, dust = null, built = false, ready = false;
const HERO = { shirt: '#c43322', ink: '#f6ead2', hot: '#ffb648', jeans: 0x4d5663, skin: 0xb07a55, shoes: 0x1c1d20, helmet: '#e9e3d4', stripe: '#c43322', wood: 0xb0713a, wheels: 0x19b8a6 };
const FOE = { shirt: '#1f5f62', ink: '#e8e2cf', hot: '#f0a03c', jeans: 0x4a4436, skin: 0x8a5a3c, shoes: 0x6b2a1a, helmet: '#22262b', stripe: '#f0a03c', wood: 0x6b3f22, wheels: 0xf0a03c, phase: 3.1, lite: true };

function carMesh(color) {
  const g = new THREE.Group(), M = { paint: { color, roughness: 0.34, metalness: 0.25 }, glass: { color: 0x0c1418, roughness: 0.06, metalness: 0.2 }, chrome: { color: 0xb8bcc0, roughness: 0.25, metalness: 0.95 }, trim: { color: 0x17181a, roughness: 0.7 }, head: { color: 0xfff3d8, roughness: 0.15, emissive: 0xffe2a8, emissiveIntensity: 1.6 }, tail: { color: 0x6a0d0a, roughness: 0.3, emissive: 0x9a1008, emissiveIntensity: 0.5 }, tyre: { color: 0x121213, roughness: 0.9 }, plate: { color: 0xd8d4c6, roughness: 0.6 } };
  for (const k in M) { const m = new THREE.Mesh(W3.geo('car_' + k), new THREE.MeshStandardMaterial(M[k])); m.castShadow = k === 'paint' || k === 'tyre'; m.receiveShadow = true; g.add(m); } return g;
}
function build() {
  light = W3.build(renderer, world).sun;
  hero = new Riders.Rider(HERO); foe = new Riders.Rider(FOE); world.add(hero.root, foe.root);
  cars = [0x8d9299, 0x7c2f22, 0xc9bfa6, 0x2f4a55].map(c => { const m = carMesh(c); m.visible = false; world.add(m); return m; });
  { // the marks a slide leaves: a ring of quads
    const n = 500, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4)); const I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 1; world.add(m); skid = { m, n, i: 0, last: null };
  }
  { // dust and smoke
    const n = 90, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('info', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec2 info; uniform float h; varying float a; void main(){ a=info.y; vec4 p=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*p; gl_PointSize=min(info.x*h/max(-p.z,0.3),h*0.5); }', fragmentShader: 'varying float a; void main(){ vec2 d=gl_PointCoord-0.5; float r=1.0-smoothstep(0.0,0.5,length(d)); gl_FragColor=vec4(vec3(0.92,0.76,0.56)*0.85,a*r*r); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' })); m.frustumCulled = false; m.renderOrder = 20; world.add(m); dust = { m, list: Array.from({ length: n }, () => ({ l: 0 })), i: 0 };
  }
  { // the dark right under a board or a car, too small for the shadow map
    const t = W3.canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#000000c8'); g.addColorStop(0.55, '#00000070'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const under = (g, w, l) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; o.renderOrder = 1; g.add(o); return o; }; for (const r of [hero, foe]) under(r.board, 0.42, 1.25); cars.forEach(c => under(c, 2.5, 5.4));
  }
  view.use(light); built = true;
}
addEventListener('resize', () => { if (built) { view.resize(); fitCam(); } });
let fovNow = 60; const fitCam = () => { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect >= 1.5 ? fovNow : clamp(2 * Math.atan(Math.tan(fovNow * Math.PI / 360) * Math.min(1.7, 1.5 / camera.aspect)) * 180 / Math.PI, 0, 92); camera.updateProjectionMatrix(); };

// ---- The race ---------------------------------------------------------------------------
let scene, state, pace = null;
const rider = (s, n) => ({ s, n, psi: 0, v: 0, a: 0, lean: 0, slide: 0, slideDir: 1, tuck: 0, down: 0, downDir: 1, cheer: 0, ps: s, pn: n });
function foePace() { // the rival's speed along the hill: what the bends allow, braking ahead of them
  if (pace) return pace; pace = new Float32Array(W3.N + 1); const o = {};
  for (let i = 0; i <= W3.N; i++) { const p = W3.at(i, 0, o); pace[i] = Math.min(32.5, Math.sqrt(17.5 / Math.max(Math.abs(p.k), 1e-4))); }
  for (let i = W3.N - 1; i >= 0; i--) pace[i] = Math.min(pace[i], Math.sqrt(pace[i + 1] ** 2 + 2 * 7 * 1)); return pace;
}
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed; foePace();
  state = { t: 0, score: 0, gained: '', distance: 0, top: 0, crashes: 0, slideM: 0, slideRun: 0, near: 0, finished: false, won: false, foeTime: 0, me: rider(20, 1.3), foe: rider(30, 2.6), cars: [], cam: null, hint: '', hinted: {} };
  state.me.v = tune.start_speed; state.foe.v = tune.start_speed;
  const n = tune.cars; for (let i = 0; i < n; i++) { // most come up the hill in their own lane; a few roll down in ours
    const same = i % 4 === 3, at = 330 + (W3.FINISH - 560) * (i + 0.15 + 0.6 * rng()) / Math.max(n, 1); state.cars.push({ meet: at, s: same ? at : at + 40, n: same ? 2.05 : -2.05, dir: same ? 1 : -1, v: tune.car_speed * (0.85 + 0.3 * rng()), live: false, passed: false, kind: Math.floor(rng() * 4) });
  }
  if (skid) { skid.m.geometry.attributes.color.array.fill(0); skid.m.geometry.attributes.color.needsUpdate = true; skid.last = null; } if (dust) dust.list.forEach(d => { d.l = 0; });
}
const popup = (big, small = '') => { state.pop = { big, small, t: 1.5 }; };
const o1 = {}, o2 = {};
function drive(r, dt, steer, tuck, slide) { // one rider, one step
  r.ps = r.s; r.pn = r.n; r.ppsi = r.psi; const p = W3.at(r.s, r.n, o1), v = Math.max(r.v, 0.5), grav = tune.gravity_pull * (p.slope / 0.072);
  if (r.down > 0) { r.down -= dt; r.v = Math.max(0, r.v - 13 * dt); r.s += r.v * dt; r.n += (clamp(r.n, -4.6, 4.6) - r.n) * dt * 2; r.psi *= 1 - 3 * dt; r.lean *= 1 - 5 * dt; r.slide = 0; if (r.down <= 0) { r.v = 9; r.psi = 0; r.a = 0; } return; }
  slide = slide && v > 6; r.slide += ((slide ? 1 : 0) - r.slide) * (1 - Math.exp(-dt * 9)); r.tuck += ((tuck && !slide ? 1 : 0) - r.tuck) * (1 - Math.exp(-dt * 7));
  const cap = slide ? tune.slide_grip : tune.grip, help = p.k * v * v * tune.road_help, want = clamp(steer * tune.steer_accel * (slide ? 1.25 : 1) * Math.min(1, v / 9) + help, -cap, cap);
  r.a += (want - r.a) * (1 - Math.exp(-dt / tune.lean_time)); r.over = Math.abs(p.k) * v * v - cap;
  if (slide) { if (r.slide < 0.35) r.slideDir = Math.abs(steer) > 0 ? steer : Math.sign(p.k * v * v + r.a * 0.3) || 1; }
  r.psi += (r.a / v - p.k * v) * dt; if (!steer) r.psi -= r.psi * tune.straighten * dt; r.psi = clamp(r.psi, -0.55, 0.55);
  r.s += v * Math.cos(r.psi) / Math.max(0.5, 1 - r.n * p.k) * dt; r.n += v * Math.sin(r.psi) * dt;
  const top = mix(tune.stand_top, tune.tuck_top, r.tuck); let acc = Math.max(grav, 1.4) * (1 - (v / top) ** 2); r.off = Math.abs(r.n) > W3.HALF + 0.05; if (r.off) acc -= tune.shoulder_drag; if (r.slide > 0.05 && slide) acc -= tune.slide_brake;
  r.v = clamp(v + acc * dt, 3, 60); r.lean += (Math.atan(r.a / 9.8) * 0.78 - r.lean) * (1 - Math.exp(-dt * 10));
}
function crash(r, why) { r.down = tune.crash_time; r.downDir = Math.sign(r.n) || 1; r.v *= 0.55; if (r === state.me) { state.crashes++; state.slideRun = 0; hero.kick(r.v, -r.downDir); hero.loose.end = tune.crash_time; popup('Ngã!', why); Sound.burst(0.5, 0.7, 900); Sound.tone(110, 0.35, 0.3, 'triangle', 0, 50); shake = 1; } }
let shake = 0;
function simulate(dt, steer, tuck, slide) {
  const m = state.me, f = state.foe;
  drive(m, dt, steer, tuck, slide);
  if (m.down <= 0 && Math.abs(m.n) > tune.crash_edge) crash(m, m.over > 0 ? 'Vào cua quá nhanh: giữ TRƯỢT' : 'Ra khỏi mặt đường');
  state.top = Math.max(state.top, m.v); state.distance = m.s;
  if (m.slide > 0.5 && m.down <= 0 && !state.finished) { const d = m.v * dt, pts = d * tune.slide_points * (0.6 + 0.8 * Math.min(1, Math.abs(m.a) / 14)); state.slideRun += d; state.slideM += d; state.score += pts; state.runPts = (state.runPts || 0) + pts; }
  else if (state.slideRun > 0) { if (state.slideRun > 12 && m.down <= 0) { popup('+' + num(state.runPts), 'Rê ván ' + num(state.slideRun) + ' m'); Sound.tone(520, 0.12, 0.1); Sound.tone(780, 0.18, 0.1, 'sine', 0.08); } state.slideRun = 0; state.runPts = 0; }
  // the rival follows the inside of the bends, and never gets far from you
  { const s = clamp(Math.floor(f.s), 0, W3.N), ahead = W3.at(f.s + 26, 0, o2), gap = f.s - m.s, band = clamp(1 - gap / 420, 0.87, 1.13); let line = clamp(1.7 + clamp(ahead.k * 95, -2.4, 1.4), -0.4, 3.1);
    for (const c of state.cars) if (c.live && Math.abs(c.s - f.s - 16) < 22) line = c.dir < 0 ? 2.5 : 0.3; if (Math.abs(gap) < 5) line = m.n > 1.4 ? line - 1.6 : line + 1.3; line = clamp(line, -0.8, 3.2);
    f.ps = f.s; f.pn = f.n; f.ppsi = f.psi; const vt = state.finished && f.s > W3.FINISH ? 8 : pace[s] * tune.rival_pace * band, k = W3.at(f.s, 0, o2).k; f.v += clamp(vt - f.v, -8 * dt, 5 * dt); const dn = clamp((line - f.n) * 1.1, -2.6, 2.6); f.n += dn * dt; f.psi += (dn / Math.max(f.v, 6) - f.psi) * dt * 5; f.s += f.v * dt / Math.max(0.5, 1 - f.n * k);
    f.a = k * f.v * f.v + dn * 1.6; f.lean += (Math.atan(f.a / 9.8) * 0.78 - f.lean) * dt * 7; const hard = Math.abs(k) > 0.0145 && f.v > 17; if (hard) f.slideDir = Math.sign(k); f.slide += ((hard ? 1 : 0) - f.slide) * dt * 6; f.tuck += ((f.v > 24 && !hard ? 1 : 0) - f.tuck) * dt * 4;
    f.s = Math.min(f.s, W3.N - 12); if (!state.foeTime && f.s >= W3.FINISH) state.foeTime = state.t; }
  // cars
  for (const c of state.cars) {
    if (!c.live) { const lead = c.dir < 0 ? 210 : 120; if (!c.passed && m.s > c.meet - lead) { c.live = true; c.s = c.dir < 0 ? m.s + 230 : m.s + 125; } else continue; }
    c.ps = c.s; const k = W3.at(c.s, 0, o2).k; c.s += c.dir * c.v * dt / Math.max(0.5, 1 - c.n * k); const ds = c.s - m.s, gapSide = Math.abs(c.n - m.n) - 0.9;
    if (m.down <= 0 && Math.abs(ds) < 2.5 && gapSide < 0.22) { crash(m, 'Tông xe'); m.v = 2; m.n += (m.n > c.n ? 1 : -1) * 0.9; c.passed = true; }
    if (!c.passed && ds < 0) { c.passed = true; if (gapSide < tune.near_miss && m.down <= 0 && m.v > 12) { state.near++; state.score += tune.near_points; popup('+' + num(tune.near_points), 'Lách sát xe'); Sound.burst(0.6, 0.5, 1200); Sound.tone(660, 0.1, 0.1); Sound.tone(990, 0.2, 0.1, 'sine', 0.07); } }
    if (ds < -60 || c.s < 5) c.live = false;
  }
  // small lessons, shown when the moment comes
  const say = (k, s) => { if (!state.hinted[k]) { state.hinted[k] = true; state.hint = s; state.hintT = 3.6; } }, T = touchSeen;
  if (state.t > 1.2) say('tuck', T ? 'Giữ CÚI để lao nhanh hơn' : 'Giữ W hoặc ↑ để cúi người, lao nhanh hơn'); if (m.s > 150) say('steer', T ? 'Giữ ◀ ▶ để nghiêng vào cua' : 'A/D hoặc ← → để nghiêng vào cua');
  for (const b of W3.bends) if (m.s > b.s0 - 85 && m.s < b.s0 - 60) { say('slide', T ? 'Cua gắt: giữ TRƯỢT và nghiêng vào trong' : 'Cua gắt: giữ Space và nghiêng vào trong'); if (state.beep !== b.s0) { state.beep = b.s0; Sound.tone(880, 0.09, 0.07); Sound.tone(880, 0.09, 0.07, 'sine', 0.14); } }
  if (state.hintT > 0) { state.hintT -= dt; if (state.hintT <= 0) state.hint = ''; } if (state.pop) { state.pop.t -= dt; if (state.pop.t <= 0) state.pop = null; }
}
const mood = (r, dt, speed) => { // the stance a rider is in, as weights
  const s = r.slide, d = r.down > 0 ? 1 : 0, c = r.cheer || 0, base = (1 - d) * (1 - c), turn = clamp(Math.abs(r.lean) * 1.1, 0, 0.55) * (1 - s), side = s > 0.1 ? r.slideDir : Math.sign(r.lean), low = Math.max(s, turn * 0.45 * (1 - r.tuck * 0.6)), up = clamp(1 - speed / 12, 0, 1);
  const w = { fall: d, cheer: c * (1 - d), heel: base * (side < 0 ? low : 0), toe: base * (side > 0 ? low : 0), tuck: base * (1 - low) * r.tuck, stand: base * (1 - low) * (1 - r.tuck) * up, ride: base * (1 - low) * (1 - r.tuck) * (1 - up) };
  return { want: w, lean: d ? 0 : clamp(r.lean * (1 - 0.35 * s), -0.75, 0.75), yaw: s * r.slideDir * 0.95 * (1 - d), speed, rough: r.off && !d ? 1 : 0 };
};
let camP = null;
function follow(dt) { // the camera trails the rider, a little late
  const m = state.me, back = tune.cam_back * mix(1, 0.94, m.slide), v = clamp((m.v - 10) / 24, 0, 1), p = W3.at(m.s, m.n, o1), a = p.h + m.psi * 0.55 + clamp(p.k * 7, -0.16, 0.16) + (m.slide * m.slideDir * 0.06), hgt = tune.cam_height * mix(1, 0.86, m.slide) * (state.finished ? 1.12 : 1);
  const want = new THREE.Vector3(p.x - Math.sin(a) * back - Math.cos(p.h) * m.n * 0.10, p.y + hgt + p.slope * back, p.z + Math.cos(a) * back - Math.sin(p.h) * m.n * 0.10), ah = W3.at(m.s + 9, mix(m.n, 0, 0.35), o2), w = 0.62, look = new THREE.Vector3(mix(p.x + Math.sin(a) * 9, ah.x, w), ah.y + 0.94 - 0.2 * m.slide, mix(p.z - Math.cos(a) * 9, ah.z, w));
  if (!camP || camP.p.distanceTo(want) > 25) camP = { p: want.clone(), l: look.clone(), roll: 0, fov: tune.fov_slow }; camP.pp = camP.p.clone(); camP.pl = camP.l.clone(); camP.pr = camP.roll; camP.pf = camP.fov;
  const drift = new THREE.Vector3(Math.sin(p.h), -p.slope, -Math.cos(p.h)).multiplyScalar(m.v * dt); camP.p.add(drift); camP.l.add(drift); const e = 1 - Math.exp(-dt * 8.5), e2 = 1 - Math.exp(-dt * 7);
  camP.p.lerp(want, e); camP.l.lerp(look, e2); camP.roll += (-m.lean * 0.13 - camP.roll) * (1 - Math.exp(-dt * 5)); camP.fov += (mix(tune.fov_slow, tune.fov_fast, v * v) - camP.fov) * (1 - Math.exp(-dt * 2.5)); shake = Math.max(0, shake - dt * 1.8);
}
function figure(dt) { const m = state.me, f = state.foe; if (m.down > 0) hero.fly(dt); else hero.loose = null; hero.update(dt, mood(m, dt, m.v)); foe.update(dt, mood(f, dt, f.v)); trail(dt); follow(dt); W3.shared.time.value = state.t + (state.idle || 0); W3.shared.wind.value = 1; }
function trail(dt) {
  const m = state.me; if (!skid) return; const on = m.slide > 0.45 && m.down <= 0 && !m.off, p = W3.at(m.s, m.n, o1), a = p.h + m.slide * m.slideDir * 0.95, fx = Math.sin(a), fz = -Math.cos(a), g = skid.m.geometry, P = g.attributes.position, C = g.attributes.color;
  const now = [0.36, -0.36].map(k => { const n = m.n + Math.sin(a - p.h) * k, s = m.s + Math.cos(a - p.h) * k, q = W3.at(s, n, {}); return [q.x, q.y + 0.012, q.z, Math.cos(p.h) * 0.022, Math.sin(p.h) * 0.022]; }); void fx; void fz;
  if (on && skid.last) now.forEach((q, j) => { const l = skid.last[j], i = skid.i * 4; skid.i = (skid.i + 1) % skid.n; P.setXYZ(i, l[0] - l[3], l[1], l[2] - l[4]); P.setXYZ(i + 1, l[0] + l[3], l[1], l[2] + l[4]); P.setXYZ(i + 2, q[0] - q[3], q[1], q[2] - q[4]); P.setXYZ(i + 3, q[0] + q[3], q[1], q[2] + q[4]); for (let k = 0; k < 4; k++) C.setXYZW(i + k, 0.012, 0.011, 0.010, 0.5 * m.slide); P.needsUpdate = C.needsUpdate = true; });
  skid.last = on ? now : null; const L = dust.list, kick = (on ? 0.55 : 0) + (m.off && m.v > 5 ? 0.8 : 0) + (m.down > 0.4 && m.v > 3 ? 0.9 : 0); dust.acc = (dust.acc || 0) + kick;
  while (dust.acc >= 1) { dust.acc--; const d = L[dust.i], k = dust.i * 0.618 % 1; dust.i = (dust.i + 1) % L.length; Object.assign(d, { x: now[1][0] + (k - 0.5) * 0.5, y: now[1][1] + 0.05, z: now[1][2] + (k * 3.7 % 1 - 0.5) * 0.5, vx: Math.sin(p.h) * m.v * 0.35, vz: -Math.cos(p.h) * m.v * 0.35, l: 1, z0: m.off || m.down > 0 ? 0.30 : 0.13 }); }
  const A = dust.m.geometry.attributes; L.forEach((d, i) => { if (d.l > 0) { d.l -= dt * 1.15; d.x += d.vx * dt; d.z += d.vz * dt; d.y += (0.55 - 0.07 * m.v * 0.35) * dt; d.vx *= 1 - 2 * dt; d.vz *= 1 - 2 * dt; } A.position.setXYZ(i, d.x || 0, d.l > 0 ? d.y : -99, d.z || 0); A.info.setXY(i, 0.35 + (1 - d.l) * 1.5, Math.max(0, d.l) * (d.z0 || 0)); }); A.position.needsUpdate = A.info.needsUpdate = true;
}
function audible() { const m = state.me; let c = 0, pit = 1; for (const q of state.cars) if (q.live) { const d = Math.abs(q.s - m.s), g = 1 / (1 + (d / 9) ** 2); if (g > c) { c = g; pit = q.s > m.s ? 1.25 : 0.86; } } Sound.ride({ speed: m.v, slide: m.down > 0 ? 0.6 * (m.v > 2) : m.slide, gravel: m.off ? 1 : 0, car: c, carPitch: pit }); }

// ---- Screens ------------------------------------------------------------------------------
const scenes = {
  title: { // the hill idles past behind the title
    enter() { reset(); state.idle = 0; state.me.s = 640; state.me.n = 1.1; state.me.v = 15; state.foe.s = 655; state.foe.n = 2.8; state.cars.length = 0; camP = null; $('tBest').textContent = save.best ? `Kỷ lục của bạn: ${fmt(save.best)} giây · ${num(save.score)} điểm` : 'Ôm cua sát mặt đường, lách xe, về đích trước đối thủ.'; $('bGo').textContent = save.runs ? 'Chơi tiếp' : 'Lao dốc'; $('tKeys').textContent = touchSeen ? 'Xoay ngang máy để thấy trọn con đường.' : 'A/D: nghiêng · W: cúi · Space: rê ván · P: tạm dừng · M: tắt tiếng'; },
    update(dt) { if (pressed('Enter') || pressed('Space')) { go('play'); return; } state.idle += dt; const m = state.me, k = W3.at(m.s, m.n, o1).k; if (m.s > W3.FINISH - 200) m.s = m.ps = 300; drive(m, dt, clamp((1.1 - m.n) * 0.5 - m.psi * 3, -1, 1), Math.abs(k) < 0.004, Math.abs(k) > 0.013); const f = state.foe; f.s = m.s + 12; f.ps = m.ps + 12; f.n = f.pn = 2.8; f.v = m.v; f.lean = m.lean; f.slide = m.slide; f.slideDir = m.slideDir; f.tuck = m.tuck; figure(dt); Sound.quiet(); },
  },
  play: {
    enter() { reset(); camP = null; Sound.tone(440, 0.12, 0.1); Sound.tone(660, 0.2, 0.12, 'sine', 0.12); },
    update(dt) {
      if (pressed('KeyP') || pressed('Escape')) { go('pause'); return; } if (pressed('KeyR')) { go('play'); return; }
      state.t += dt; simulate(dt, steerInput(), down.has('ArrowUp') || down.has('KeyW'), down.has('Space')); figure(dt); audible();
      if (state.me.s >= W3.FINISH) finish();
    },
  },
  pause: { enter() { Sound.quiet(); }, update() { if (pressed('KeyP') || pressed('Escape') || pressed('Enter')) go('play', true); else if (pressed('KeyR')) go('play'); } },
  results: { // rolls on past the line, arms up
    update(dt) { if (pressed('Enter') || pressed('KeyR')) { go('play'); return; } state.idle = (state.idle || 0) + dt; const m = state.me; drive(m, dt, clamp((1.2 - m.n) * 0.4 - m.psi * 3, -1, 1), false, false); m.v = Math.max(m.v - 5.2 * dt * (m.v > 6 ? 1 : 0), 3.4); if (m.s > W3.N - 30) { m.s = W3.N - 30; m.ps = m.s; m.v = 0; } m.cheer = clamp((m.cheer || 0) + dt * 1.4, 0, state.won ? 1 : 0); simulateRest(dt); figure(dt); audible(); },
  },
  figures: { // both riders and a car side by side, named
    enter() { reset(); state.cars.length = 0; state.me.v = state.foe.v = 0; for (let i = 0; i < 90; i++) { hero.update(STEP, { want: { ride: 1 } }); foe.update(STEP, { want: { tuck: 1 } }); } }, update(dt) { state.t += dt; hero.update(dt, { want: { ride: 1 } }); foe.update(dt, { want: { tuck: 1 } }); },
  },
};
function simulateRest(dt) { const f = state.foe; f.ps = f.s; f.pn = f.n; f.v = Math.max(3, f.v - 3 * dt); f.s = Math.min(f.s + f.v * dt, W3.N - 14); if (!state.foeTime && f.s >= W3.FINISH) state.foeTime = state.t; }
function finish() {
  state.finished = true; const foeT = state.foeTime || state.t + (W3.FINISH - state.foe.s) / Math.max(12, state.foe.v), d = foeT - state.t; state.won = d > 0; const time = state.t, score = Math.round(state.score + (state.won ? 1000 : 0)), top = state.top * 3.6, rec = !save.best || time < save.best;
  save.runs++; if (rec) save.best = time; save.score = Math.max(save.score, score); save.top = Math.max(save.top, top); keep(); state.gained = rec ? 'Kỷ lục mới' : '';
  $('eHead').textContent = state.won ? 'Bạn về trước!' : 'Đối thủ về trước'; $('eSub').textContent = `${state.won ? 'Nhanh hơn' : 'Chậm hơn'} ${fmt(Math.abs(d))} giây${rec ? ' · Kỷ lục mới' : ` · Kỷ lục ${fmt(save.best)} giây`}`; $('eTime').textContent = fmt(time); $('eScore').textContent = num(score); $('eTop').textContent = num(top);
  [523, 659, 784, 1047].forEach((f, i) => Sound.tone(state.won ? f : f * 0.75, 0.3, 0.12, 'triangle', i * 0.11)); events.push({ type: 'finish', time, score, won: state.won }); go('results', true);
}
let settings = false;
function go(s, same = false) { scene = s; if (!same && scenes[s].enter) scenes[s].enter(); show(); }
function show() { const L = !ready && !CHECK; $('hud').hidden = L || !(scene === 'play' || scene === 'pause'); $('sTitle').hidden = L || scene !== 'title' || settings; $('sPause').hidden = scene !== 'pause' || settings; $('sEnd').hidden = scene !== 'results'; $('sSet').hidden = !settings; $('sLoad').hidden = !L; }
const openSet = o => { settings = o; $('sMsg').textContent = ''; $('code').hidden = true; mark(); show(); };
const mark = () => { document.querySelectorAll('[data-level]').forEach(b => b.classList.toggle('on', b.dataset.level === save.level)); document.querySelectorAll('[data-fps]').forEach(b => b.classList.toggle('on', +b.dataset.fps === save.fps)); $('bMeter').classList.toggle('on', metering); $('bMute').classList.toggle('on', save.mute); };
let metering = false; $('bSet').onclick = $('bSet2').onclick = () => openSet(true); $('bBack').onclick = () => openSet(false);
document.querySelectorAll('[data-level]').forEach(b => { b.onclick = () => { save.level = b.dataset.level; view.set(save.level); fitCam(); mark(); keep(); }; }); document.querySelectorAll('[data-fps]').forEach(b => { b.onclick = () => { save.fps = +b.dataset.fps; view.set(view.level, save.fps); mark(); keep(); }; });
$('bMeter').onclick = () => { metering = !metering; view.meter(metering); mark(); }; const mute = m => { save.mute = m; Sound.mute(m); mark(); keep(); }; $('bMute').onclick = () => mute(!save.mute);
$('bExport').onclick = async () => { await Save.set(save); $('code').hidden = false; $('code').value = Save.export(); $('code').select(); $('sMsg').textContent = 'Chép mã này và cất lại.'; };
let sure = null; // the code already warned about once
$('bImport').onclick = async () => { const c = $('code'); if (c.hidden || !c.value.trim()) { c.hidden = false; c.value = ''; c.focus(); $('sMsg').textContent = 'Dán mã vào ô trên rồi bấm Nhập tiến trình lần nữa.'; return; } if (sure !== c.value) { sure = c.value; $('sMsg').textContent = 'Mã này sẽ thay tiến trình đang có. Bấm Nhập tiến trình lần nữa để đồng ý.'; return; } sure = null; if (await Save.import(c.value)) { save = { ...blank(), ...Save.data }; apply(); $('sMsg').textContent = 'Đã nhập tiến trình.'; } else $('sMsg').textContent = 'Mã không đúng. Tiến trình cũ vẫn còn nguyên.'; };
const apply = () => { view.set(params.get('level') || save.level, save.fps); fitCam(); Sound.mute(save.mute); mark(); };

// ---- Drawing ------------------------------------------------------------------------------
const place = (g, s, n, psi, o = {}) => { const p = W3.at(s, n, o); g.position.set(p.x, p.y, p.z); g.rotation.order = 'YXZ'; g.rotation.set(-Math.atan(p.slope), -(p.h + psi), 0); return p; };
let bendAt = -1;
function bendMap() { // the road ahead, the way you face, hard bends in orange
  const c = $('bend'), m = state.me; if (Math.abs(m.s - bendAt) < 2.5) return; bendAt = m.s; const r = c.clientWidth * Math.min(2, devicePixelRatio || 1), h = c.clientHeight * Math.min(2, devicePixelRatio || 1); if (!r) return; if (c.width !== Math.round(r)) { c.width = Math.round(r); c.height = Math.round(h); } const x = c.getContext('2d'), p0 = W3.at(m.s), k = h / 235, X = q => { const dx = q.x - p0.x, dz = q.z - p0.z, ch = Math.cos(p0.h), sh = Math.sin(p0.h); return [r / 2 + (dx * ch + dz * sh) * k, h * 0.92 + (dz * ch - dx * sh) * k]; };
  x.clearRect(0, 0, r, h); x.lineCap = x.lineJoin = 'round'; const seg = (w, f) => { let a = X(W3.at(m.s)); for (let s = 5; s <= 215 && m.s + s < W3.N; s += 5) { const q = W3.at(m.s + s), b = X(q); x.strokeStyle = f(q); x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); a = b; } };
  seg(r * 0.10, () => '#06191f99'); seg(r * 0.055, q => Math.abs(q.k) > 0.0125 ? '#ff7a3c' : '#fff6e6'); x.fillStyle = '#19b8a6'; x.beginPath(); const y = h * 0.92; x.moveTo(r / 2, y - r * 0.12); x.lineTo(r / 2 + r * 0.08, y + r * 0.06); x.lineTo(r / 2 - r * 0.08, y + r * 0.06); x.fill();
}
const text = (e, s) => { if (e.textContent !== s) e.textContent = s; };
function hud() {
  const m = state.me; text($('speed').firstElementChild, String(Math.round(m.v * 3.6))); text($('clock').firstElementChild, fmt(state.t)); text($('best'), save.best ? 'kỷ lục ' + fmt(save.best) : ''); text($('score').firstElementChild, num(state.score));
  const g = state.foe.s - m.s; text($('gap'), Math.abs(g) < 3 ? 'ngang đối thủ' : g > 0 ? `đối thủ trước ${num(g)} m` : `đối thủ sau ${num(-g)} m`);
  const P = $('pop'), run = state.slideRun > 6 ? { big: '+' + num(state.runPts), small: 'đang rê ' + num(state.slideRun) + ' m', t: 1 } : state.pop, key = run ? run.big + run.small : ''; if (P.dataset.k !== key) { P.dataset.k = key; P.textContent = run ? run.big : ''; if (run && run.small) { const s = document.createElement('small'); s.textContent = run.small; P.append(s); } } P.style.opacity = run ? Math.min(1, run.t * 3) : 0;
  $('hint').hidden = !state.hint; text($('hint'), state.hint || ''); bendMap();
}
let ALPHA = 1; const tv = new THREE.Vector3();
function drawFrame() {
  if (!built || !ready) return; const m = state.me, f = state.foe, A = ALPHA, lp = (a, b) => a + (b - a) * A;
  if (scene === 'figures') return drawFigures(); names.hidden = true;
  const ms = lp(m.ps, m.s), mn = lp(m.pn, m.n), p = place(hero.root, ms, mn, lp(m.ppsi || 0, m.psi)); if (m.down > 0) hero.root.rotation.y += m.downDir * (1 - m.down / tune.crash_time) * 2.6;
  place(foe.root, lp(f.ps, f.s), lp(f.pn, f.n), f.psi); foe.root.visible = Math.abs(f.s - m.s) < 320; hero.pose(); if (foe.root.visible && f.s - m.s > -8) foe.pose();
  cars.forEach(c => { c.visible = false; }); for (const c of state.cars) if (c.live) { const g = cars[c.kind]; g.visible = true; place(g, lp(c.ps ?? c.s, c.s), c.n, c.dir > 0 ? 0 : Math.PI); g.rotation.y += Math.PI; if (c.dir < 0) g.rotation.x *= -1; g.rotation.x *= -1; g.position.y += 0.02; }
  if (camP) { camera.position.lerpVectors(camP.pp, camP.p, A); tv.lerpVectors(camP.pl, camP.l, A); const gy = W3.at(ms - tune.cam_back, 0, o1).y + 0.45; camera.position.y = Math.max(camera.position.y, gy); camera.up.set(0, 1, 0); camera.lookAt(tv); const vv = clamp(m.v / 34, 0, 1), T = state.t * 1 + (state.idle || 0), z = (0.0012 * vv + 0.012 * shake + (m.off ? 0.004 : 0)); camera.rotateZ(lp(camP.pr, camP.roll) + z * Math.sin(T * 41)); camera.rotateX(z * Math.sin(T * 37 + 1)); fovNow = lp(camP.pf, camP.fov); fitCam(); }
  camera.updateMatrixWorld(); shade(p); const L = view.last.uniforms; tv.set(p.x + Math.sin(p.h) * 60, p.y - p.slope * 60 + 1, p.z - Math.cos(p.h) * 60).project(camera); L.mid.value.set(clamp(tv.x * 0.5 + 0.5, 0.2, 0.8), clamp(tv.y * 0.5 + 0.5, 0.3, 0.75)); tv.set(p.x, p.y + 0.62, p.z).project(camera); const sz = 1 / (Math.tan(camera.fov * Math.PI / 360) * tune.cam_back); L.me.value.set(tv.x * 0.5 + 0.5, tv.y * 0.5 + 0.5, 0.85 * sz / camera.aspect, 0.80 * sz); L.blur.value = tune.blur * 1.15 * smooth(8, 34, m.v) * (scene === 'pause' ? 0 : 1);
  dust.m.material.uniforms.h.value = renderer.domElement.height; W3.look(camera); view.render(world, camera); if (scene === 'play' || scene === 'pause') hud();
}
function shade(p) { tv.set(p.x + Math.sin(p.h) * 9, p.y, p.z - Math.cos(p.h) * 9); light.target.position.copy(tv); light.position.copy(tv).addScaledVector(W3.SUN, 120); light.target.updateMatrixWorld(); }
const names = document.createElement('div'); names.id = 'names'; names.className = 'layer'; names.hidden = true; document.body.append(names);
function drawFigures() {
  const s = 520, p = W3.at(s, 0), o = {}; place(hero.root, s, -2.6, -0.9, o); place(foe.root, s, 0, -0.9, o); hero.pose(); foe.pose(); cars.forEach((c, i) => { c.visible = i === 0; }); const c = cars[0]; place(c, s + 1.5, 3.3, 0.5); foe.root.visible = true;
  camera.position.set(p.x - Math.sin(p.h) * 5.4, p.y + 1.7, p.z + Math.cos(p.h) * 5.4); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + 0.75, p.z); fovNow = 60; fitCam(); shade(p); view.last.uniforms.blur.value = 0; W3.look(camera); view.render(world, camera);
  names.hidden = false; if (!names.children.length) for (const n of ['Bạn', 'Đối thủ', 'Xe trên đèo']) { const e = document.createElement('span'); e.textContent = n; names.append(e); } [hero.root, foe.root, c].forEach((g, i) => { tv.copy(g.position).project(camera); names.children[i].style.left = (tv.x * 50 + 50) + '%'; });
}

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
function step() { if (pressed('KeyM')) { mute(!save.mute); hit.delete('KeyM'); } if (settings) { hit.clear(); return; } if (scenes[scene].update) scenes[scene].update(STEP); hit.clear(); }
let last, acc = 0;
function tick(paint = true) { const now = clock.now(); acc += Math.min(now - last, 0.1); last = now; while (acc >= STEP) { step(); acc -= STEP; } ALPHA = acc / STEP; if (paint) drawFrame(); }
function frame() { if (view.due(performance.now())) tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (scene === 'play' && ready && !CHECK) go('pause'); down.clear(); keep(); } else last = clock.now(); });

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
window.game = {
  get scene() { return scene; }, get state() { return state; }, press(code) { hit.add(code); }, hold(code, on) { on ? down.add(code) : down.delete(code); }, get events() { return events; },
  step(n = 1, draw = true, alpha = 1) { for (let i = 0; i < n; i++) step(); if (draw) { ALPHA = alpha; drawFrame(); } },
  get info() { return { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, ready }; }, jump(s) { const m = state.me; m.s = m.ps = s; state.foe.s = state.foe.ps = s + 14; camP = null; }, set alpha(a) { ALPHA = a; }, draw: drawFrame,
};
const fail = e => { $('sLoad').hidden = false; $('lMsg').textContent = 'Không tải được game: ' + (e && e.message || e); console.error(e); };
function boot() {
  const pics = W3.loadTextures(x => { $('lBar').style.width = Math.round(x * 100) + '%'; }); build(); reset(); view.set(view.level); go(params.get('scene') || 'title'); if (params.get('at')) window.game.jump(+params.get('at')); last = clock.now();
  if (params.get('manual') !== '1' && CHECK) { requestAnimationFrame(frame); setInterval(timer, 50); }
  pics.then(async () => { if (!CHECK) { await Save.ready; if (Save.data) save = { ...blank(), ...Save.data }; apply(); go('title'); } ready = true; show(); if (params.get('manual') === '1') { drawFrame(); return; } if (!CHECK) { last = clock.now(); requestAnimationFrame(frame); setInterval(timer, 50); } }).catch(fail);
}
if (CHECK) boot(); else requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { fail(e); } }, 30));
