// PROTOTYPE - NOT FOR PRODUCTION
import * as THREE from 'three';
import { TUNE, BOATS, UPGRADE_MAX, upgradeCost, PAINTS, CONTRACTS, GUNS } from './config.js';
import { G, V, clamp, lerp, damp, rnd, angDiff, hyp, dist2D, save, persist, upLvl, paintOf, input, bindInput } from './core.js';
import { Ocean, waterH, SUN } from './ocean.js';
import { FX } from './fx.js';
import { audio } from './audio.js';
import { initMaterials, makeBoat } from './models.js';
import { stepWorld, drawWorld, clearWorld, lead, diff } from './sim.js';
import { MODE_CLASS } from './modes.js';
import { ui } from './ui.js';

const canvas = document.getElementById('gl'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !new URLSearchParams(location.search).has('cheap'), powerPreference: 'high-performance' }); } catch { document.getElementById('nogl').style.display = 'grid'; throw new Error('WebGL unavailable'); }
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.autoClear = false;
const scene = (G.scene = new THREE.Scene()), cam = new THREE.PerspectiveCamera(TUNE.fov, 1, 0.5, 6000); G.camPos = cam.position; initMaterials(); const ocean = new Ocean(renderer, scene); G.fx = new FX(scene, ocean); scene.fog = new THREE.FogExp2(0x6d3f34, 0.00042);
const sun = new THREE.DirectionalLight(0xffa866, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 260 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; const hemi = new THREE.HemisphereLight(0x8f8fc0, 0x3c4c50, 1.5); const fill = new THREE.DirectionalLight(0xffcdb0, 1.7); scene.add(sun, sun.target, hemi, fill, fill.target);
let ratio = Math.min(devicePixelRatio || 1, 1.75);
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ui.resize(); } addEventListener('resize', () => resize());

// ---------- match flow ----------
let attract = 0, camYaw = 0, camP = V(), look = V(), camInit = true, freeze = 0;
function load(id) { G.mode?.dispose?.(); clearWorld(); G.modeId = id; G.mode = new MODE_CLASS[id](); G.stats = {}; G.result = null; G.modeT = 0; G.warn = ''; G.lockNote = -9; G.mode.setup(); camYaw = G.player.heading; camInit = true; stepBare(); ui.slots(G.player); }
const stepBare = () => { for (const b of G.boats) b.sync(0.016); };
function begin() { audio.init(); if (G.state !== 'title' || G.result) load(G.modeId); G.state = 'play'; G.modeT = 0; input.release(); input.clear(); ui.feed.length = 0; ui.drawFeed(); ui.show(null); save.played = (save.played || 0) + 1; persist(); audio.play('horn', null, 0.35); }
function toTitle(id) { G.state = 'title'; load(id || G.modeId); ui.title(); }
G.note = (t) => ui.note(t);
G.onFinish = (r) => {
  const s = G.stats, d = diff(); const pay = [...r.rows.filter((q) => q[1] > 0)]; if (s.kills) pay.push(['Thuyền đã đánh chìm', s.kills * 45]); const dm = Math.round((s.damage || 0) / 30); if (dm) pay.push(['Sát thương gây ra', dm]); if (s.crates) pay.push(['Hàng vớt được', s.crates * 40]); if (G.modeId === 'race' && s.gates) pay.push(['Cổng đã vượt', s.gates * 4]); let total = pay.reduce((a, q) => a + q[1], 0); if (d.scrap !== 1) { const b = Math.round(total * (d.scrap - 1)); pay.push(['Độ khó ' + d.name, b]); total += b; }
  r.done = []; save.contracts.forEach((c, i) => { const k = CONTRACTS[c.i]; if (c.p >= k.n) { r.done.push(`${k.text}, ${k.pay} phế liệu`); pay.push(['Hợp đồng', k.pay]); total += k.pay; save.contracts[i] = nextContract(); } }); save.scrap += total; persist(); r.pay = pay; r.total = total; G.state = 'results'; input.release(); ui.results(r); audio.play(r.win ? 'coin' : 'far', null, 0.7);
};
function nextContract() { let n = save.next % CONTRACTS.length; while (save.contracts.some((c) => c.i === n)) n = (n + 1) % CONTRACTS.length; save.next = n + 1; return { i: n, p: 0 }; }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; input.release(); ui.show('pause'); }
function resume() { if (G.state !== 'pause') return; G.state = 'play'; input.clear(); ui.show(null); }
function rebuild() { const p = G.player; p.remove(); const at = G.boats.indexOf(p); const n = new p.constructor({ kind: save.boat, name: 'Bạn', player: true, paint: paintOf(save.boat), gadgets: [...save.gadgets], x: p.pos.x, z: p.pos.z, h: p.heading, team: 'you' }); n.gate = p.gate; n.prog = p.prog; n.lapT = 0; if (G.modeId === 'race') n.speed = Math.max(n.speed, 40); n.aim.copy(p.aim); G.boats[at] = n; G.player = n; ui.slots(n); }
document.addEventListener('visibilitychange', () => document.hidden && pause());
const acts = {
  mode: (v) => { if (v !== G.modeId) toTitle(v); }, diff: (v) => { save.set.diff = v; persist(); ui.title(); }, start: begin, resume, pause, restart: () => { G.state = 'x'; begin(); }, again: () => { G.state = 'x'; begin(); }, quit: () => toTitle(), title: () => ui.title(),
  garage: () => { if (G.state !== 'title') { G.state = 'title'; load(G.modeId); } ui.garage(); }, boat: (v) => { save.boat = v; persist(); rebuild(); ui.garage(); },
  up: (v) => { const l = upLvl(save.boat, v), c = upgradeCost(l); if (l >= UPGRADE_MAX || save.scrap < c) return; save.scrap -= c; (save.up[save.boat] = save.up[save.boat] || {})[v] = l + 1; persist(); rebuild(); audio.play('coin', null, 0.5); ui.garage(); },
  paint: (v) => { if (!save.paints.includes(v)) { if (save.scrap < PAINTS[v].cost) return; save.scrap -= PAINTS[v].cost; save.paints.push(v); audio.play('coin', null, 0.5); } save.paint[save.boat] = v; persist(); rebuild(); ui.garage(); },
  gad: (v) => { ui.gadHover = v; if (!save.gadgets.includes(v)) { save.gadgets.shift(); save.gadgets.push(v); persist(); rebuild(); } ui.garage(); }, swap: (v) => { if (save.scrap < 40) return; save.scrap -= 40; save.contracts[+v] = nextContract(); persist(); ui.garage(); },
};

// ---------- player control ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = V();
function autoTarget(p) { let best = null, bs = 1e9; p.eachFoe((o, d) => { if (d > p.gun.range * 1.1) return; const a = Math.abs(angDiff(Math.atan2(o.pos.x - p.pos.x, o.pos.z - p.pos.z), p.heading)); if (a > 1.7) return; const s = d + a * 130 - (o === G.lock ? 60 : 0); if (s < bs) { bs = s; best = o; } }); return best; }
function control(p, dt) {
  const T = input.touch; p.throttle = clamp((input.down('KeyW', 'ArrowUp') ? 1 : 0) - (input.down('KeyS', 'ArrowDown') ? 0.6 : 0) + (T.on ? T.y * 1.25 : 0), -0.6, 1); if (T.on && Math.hypot(T.x, T.y) > 0.4 && T.y > -0.45) p.throttle = Math.max(p.throttle, 0.75); p.steer = clamp((input.down('KeyD', 'ArrowRight') ? 1 : 0) - (input.down('KeyA', 'ArrowLeft') ? 1 : 0) + (T.on ? T.x * 1.3 : 0), -1, 1); p.boosting = input.down('ShiftLeft', 'ShiftRight') || T.boost; p.fireHeld = input.lmb || input.down('Space') || T.fire;
  if (input.pressed('KeyF', 'RMB') || input.tapped.has('special')) p.useSpecial(); if (input.pressed('KeyQ') || input.tapped.has('g0')) p.useGadget(0); if (input.pressed('KeyE') || input.tapped.has('g1')) p.useGadget(1);
  if (input.scheme === 'mouse') {
    let best = null, bs = TUNE.assistPx * (innerHeight / 900); const mx = (input.mx * 0.5 + 0.5) * innerWidth, my = (-input.my * 0.5 + 0.5) * innerHeight; p.eachFoe((o, d) => { if (d > p.gun.range * 1.25 || o.invuln > 0) return; tmp.copy(o.pos); tmp.y += o.isBoat ? 1.5 : 0; tmp.project(cam); if (tmp.z > 1) return; const q = Math.hypot((tmp.x * 0.5 + 0.5) * innerWidth - mx, (-tmp.y * 0.5 + 0.5) * innerHeight - my) - (o === G.lock ? 14 : 0) - Math.min(40, (o.r * innerHeight) / d * 0.6); if (q < bs) { bs = q; best = o; } }); G.lock = best;
    if (best) lead(p.pos, best, p.gun.speed, p.aim); else { ndc.set(input.mx, input.my); ray.setFromCamera(ndc, cam); const r = ray.ray, R = p.gun.range; let t = r.direction.y < -0.004 ? (1 - r.origin.y) / r.direction.y : 1e5; t = Math.min(t, R); p.aim.copy(r.origin).addScaledVector(r.direction, t); if (p.aim.y > 1 && r.direction.y < 0.02) p.aim.y = lerp(p.aim.y, 1.5, 0.8); }
  } else { G.lock = autoTarget(p); if (G.lock) lead(p.pos, G.lock, p.gun.speed, p.aim); else p.aim.set(p.pos.x + Math.sin(p.heading) * 160, p.pos.y + 1, p.pos.z + Math.cos(p.heading) * 160); }
  G.torpWarn = G.torps.some((t) => t.team !== p.team && dist2D(t.pos, p.pos) < 170 && Math.abs(angDiff(Math.atan2(p.pos.x - t.pos.x, p.pos.z - t.pos.z), t.h)) < 0.7); if (G.torpWarn) audio.play('warn', null, 0.3, 1, 0.24);
}

// ---------- camera ----------
function chase(p, dt) {
  const back = input.down('KeyC') ? Math.PI : 0, m = input.scheme === 'mouse' && p.alive ? Math.sign(input.mx) * Math.max(0, Math.abs(input.mx) - 0.1) / 0.9 : 0; const want = p.heading - m * 1.25 + back; camYaw += angDiff(want, camYaw) * (1 - Math.exp(-(back ? 14 : 4.6) * dt)); G.camYaw = camYaw; const sp = hyp(p.vel.x, p.vel.z), f = clamp(sp / 45, 0, 1.6), D = TUNE.camBack + f * 2.2 + (G.modeId === 'titan' ? 4 : 0), up = TUNE.camUp + (G.modeId === 'titan' ? 1.5 : 0) - (input.scheme === 'mouse' ? input.my * 2.2 : 0), s = Math.sin(camYaw), c = Math.cos(camYaw); const by = Math.max(p.pos.y, waterH(p.pos.x, p.pos.z) - 1); tmp.set(p.pos.x - s * D, by + up, p.pos.z - c * D); if (camInit) { camP.copy(tmp); look.set(p.pos.x, by + 3, p.pos.z); camInit = false; } camP.x = tmp.x; camP.z = tmp.z; camP.y = damp(camP.y, tmp.y, 3.4, dt); camP.y = Math.max(camP.y, waterH(camP.x, camP.z) + 1.8); for (const i of G.islands) { const dx = camP.x - i.x, dz = camP.z - i.z; if (dx * dx + dz * dz < i.r * i.r) camP.y = Math.max(camP.y, i.hAt(dx, dz) + 2.5); }
  look.x = p.pos.x + s * 26; look.z = p.pos.z + c * 26; look.y = damp(look.y, by + 2.6 + (input.scheme === 'mouse' ? input.my * 7 : 0), 4, dt); cam.position.copy(camP); const k = save.set.shake ? G.shake * G.shake * 0.9 : 0; cam.position.x += rnd(-k, k); cam.position.y += rnd(-k, k) * 0.7; cam.position.z += rnd(-k, k); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(-p.steer * f * 0.018 + rnd(-k, k) * 0.02); const fv = TUNE.fov + f * 5 + (p.burn ? 9 : 0); cam.fov = damp(cam.fov, innerWidth < innerHeight ? fv + 12 : fv, 4, dt); cam.updateProjectionMatrix(); G.shake = Math.max(0, G.shake - dt * 2.1);
}
function orbit(p, dt) { attract += dt; const gar = document.body.dataset.screen === 'garage', a = gar ? 2.5 + attract * 0.32 : p.heading + 2.62 + Math.sin(attract * 0.16) * 0.28, D = gar ? 17 : 19; const nar = innerWidth < innerHeight; cam.position.set(p.pos.x + Math.sin(a) * D, waterH(p.pos.x, p.pos.z) + (gar ? 5.6 : 4.4), p.pos.z + Math.cos(a) * D); cam.up.set(0, 1, 0); const sh = nar ? 0 : gar ? 0 : 5.2; look.set(p.pos.x - Math.cos(a) * sh * -1, p.pos.y + (nar && gar ? -3 : 2.2), p.pos.z + Math.sin(a) * sh * -1); cam.lookAt(look); cam.fov = nar ? 68 : 50; cam.updateProjectionMatrix(); G.camYaw = a + Math.PI; camInit = true; }

// ---------- loop ----------
let last = performance.now(), slow = 0, lightning = 9, frames = 0;
function simulate(dt) {
  const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { const p = G.player; if (G.state === 'play') { G.modeT += h; if (p.alive && !G.result) control(p, h); else if (p.alive) { p.fireHeld = false; p.throttle = 0.3; p.steer = 0; } input.clear(); G.mode.step(h); } else for (const b of G.boats) { b.throttle = 0; b.steer = 0; b.fireHeld = false; b.vel.multiplyScalar(Math.exp(-h)); } stepWorld(h); G.fx.update(h); }
}
function frame(dt) {
  if (G.state === 'pause') dt = 0; else { G.flash = Math.max(0, G.flash - dt * 2.4); lightning -= dt; if (lightning <= 0) { lightning = rnd(7, 18); G.flash = rnd(0.4, 1); setTimeout(() => audio.play('thunder', null, 0.3), 900); } simulate(dt); }
  const p = G.player; if (G.state === 'title') orbit(p, dt); else if (dt > 0) chase(p, dt); cam.updateMatrixWorld(); audio.right = [-Math.cos(G.camYaw), Math.sin(G.camYaw)];
  drawWorld(); G.fx.draw(renderer.domElement.height, cam.fov); sun.target.position.copy(p.pos); sun.position.copy(p.pos).addScaledVector(SUN, 120); sun.position.y += 26; fill.target.position.copy(p.pos); fill.position.copy(cam.position); fill.position.y += 14; const s = Math.sin(G.camYaw), c = Math.cos(G.camYaw); ocean.update(renderer, cam, { x: p.pos.x + s * 180, z: p.pos.z + c * 180 }, dt); renderer.setClearColor(0x2a1c1c, 1); renderer.clear(); renderer.render(scene, cam); if (G.state === 'play') ui.hud(dt, cam); else if (G.state !== 'pause') ui.x.clearRect(0, 0, 1e4, 1e4); const v = document.getElementById('hurt'); G.hurt = Math.max(0, (G.hurt || 0) - dt * 1.6); v.style.opacity = G.hurt; audio.tick();
}
function loop(now) {
  requestAnimationFrame(loop); let dt = clamp((now - last) / 1000, 0.001, 0.1); last = now; if (freeze) return; if (input.pressed('Escape', 'KeyP') || input.tapped.has('pause')) { if (G.state === 'play') pause(); else if (G.state === 'pause') resume(); input.clear(); } if (G.state === 'title' && document.body.dataset.screen === 'garage' && input.pressed('Escape')) ui.title(); frame(dt); if (G.state !== 'play') input.clear();
  // keep the frame rate up by trading resolution, then particles
  frames++; if (frames > 60) { slow = damp(slow, dt, 0.8, dt); if (frames % 90 === 0) { const min = 0.6; if (slow > 0.023 && ratio > min) { ratio = Math.max(min, ratio * 0.85); resize(); if (ratio < 0.9) G.fx.density = 0.6; } else if (slow < 0.0125 && ratio < Math.min(devicePixelRatio || 1, 1.75)) { ratio = Math.min(devicePixelRatio || 1, 1.75, ratio * 1.08); resize(); } } }
}
document.fonts.load('700 13px "TR Body"', 'Hộ tống Đ').catch(() => {}); document.fonts.load('400 36px "TR Head"', 'CỔNG Đ 1').catch(() => {}); bindInput(canvas); ui.init((a, v) => acts[a] && acts[a](v)); resize(); load('ffa'); ui.title(); requestAnimationFrame(loop);
/** Test hook: step the simulation without waiting on real time. */
window.game = { G, input, save, get scene() { return G.state; }, get state() { return { mode: G.modeId, t: G.modeT, hp: G.player.hp }; }, step(secs, h = 0.02, draw = true) { freeze = 1; for (let t = 0; t < secs; t += h) simulate(h); if (draw) frame(0.016); }, render() { frame(0.0001); }, resumeClock() { freeze = 0; }, freeze() { freeze = 1; }, act: (a, v) => acts[a](v), cam, renderer, ratio: (r) => { ratio = r; resize(); } };
