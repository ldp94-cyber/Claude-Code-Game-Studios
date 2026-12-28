// PROTOTYPE - NOT FOR PRODUCTION
import * as THREE from 'three';
import { CONTRACTS } from './config.js';

/** Shared game state. Modules read and write this instead of importing each other in circles. */
export const G = {
  state: 'title', time: 0, modeId: 'ffa', mode: null, player: null,
  boats: [], projs: [], torps: [], mines: [], drones: [], vortices: [], smokes: [], decoys: [], crates: [],
  tethers: [], islands: [], parts: [], armor: [], telegraphs: [], delayed: [], arenaR: 800,
  stats: {}, sea: 1, shake: 0, flash: 0,
};

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const hyp = (x, z) => Math.sqrt(x * x + z * z);
export const dist2D = (a, b) => hyp(a.x - b.x, a.z - b.z);
export function mulberry(s) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Squared distance between segments p0-p1 and q0-q1; writes the parameter on p into out.s. */
const _u = V(), _v = V(), _w = V();
export function segSeg2(p0, p1, q0, q1, out) {
  _u.subVectors(p1, p0); _v.subVectors(q1, q0); _w.subVectors(p0, q0);
  const a = _u.dot(_u) || 1e-9, b = _u.dot(_v), c = _v.dot(_v), d = _u.dot(_w), e = _v.dot(_w);
  let s, t;
  if (c < 1e-9) { t = 0; s = clamp(-d / a, 0, 1); } else {
    const D = a * c - b * b;
    s = D < 1e-6 ? 0 : clamp((b * e - c * d) / D, 0, 1);
    t = (b * s + e) / c;
    if (t < 0) { t = 0; s = clamp(-d / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - d) / a, 0, 1); }
  }
  out.s = s;
  const x = _w.x + s * _u.x - t * _v.x, y = _w.y + s * _u.y - t * _v.y, z = _w.z + s * _u.z - t * _v.z;
  return x * x + y * y + z * z;
}

/** Runs fn after `t` seconds of simulated time. */
export const later = (t, fn) => G.delayed.push({ t, fn });

// ---------- save ----------
const KEY = 'tide-raiders-v1';
const fresh = () => ({
  scrap: 250, boat: 'razorjaw', paints: ['rust', 'bilge'], paint: {}, gadgets: ['mines', 'harpoon'], up: {},
  contracts: [0, 1, 2].map((i) => ({ i, p: 0 })), next: 3, best: {}, played: 0,
  set: { vol: 0.8, diff: 'raider', shake: true, auto: true },
});
export let save = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.set) save = { ...fresh(), ...s, set: { ...fresh().set, ...s.set } }; } catch { /* storage blocked: play without it */ }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } }
export function wipeSave() { save = fresh(); persist(); }
export const upLvl = (boat, k) => (save.up[boat] && save.up[boat][k]) || 0;
export const paintOf = (boat) => save.paint[boat] || 'rust';

/** Adds to a match stat and to any active contract that watches it. */
export function stat(key, n = 1) {
  G.stats[key] = (G.stats[key] || 0) + n;
  for (const c of save.contracts) if (CONTRACTS[c.i].stat === key) c.p = Math.min(CONTRACTS[c.i].n, c.p + n);
}

// ---------- input ----------
export const input = {
  keys: new Set(), hit: new Set(), mx: 0, my: -0.05, lmb: false, rmb: false, scheme: 'mouse', lastMouse: 0,
  touch: { on: false, x: 0, y: 0, fire: false, boost: false }, tapped: new Set(),
  down(...c) { return c.some((k) => this.keys.has(k)); },
  pressed(...c) { return c.some((k) => this.hit.has(k)); },
  clear() { this.hit.clear(); this.tapped.clear(); },
  release() { this.keys.clear(); this.lmb = this.rmb = false; Object.assign(this.touch, { x: 0, y: 0, fire: false, boost: false }); },
};
export function bindInput(canvas) {
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code) && G.state === 'play') e.preventDefault();
    if (!e.repeat) input.hit.add(e.code);
    input.keys.add(e.code);
    if (e.code.startsWith('Arrow') && performance.now() - input.lastMouse > 2500 && !input.touch.on) input.scheme = 'keys';
  });
  addEventListener('keyup', (e) => input.keys.delete(e.code));
  addEventListener('blur', () => input.release());
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    input.mx = (e.clientX / innerWidth) * 2 - 1; input.my = -((e.clientY / innerHeight) * 2 - 1);
    input.lastMouse = performance.now(); input.scheme = 'mouse';
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.button === 0) input.lmb = true; if (e.button === 2) { input.rmb = true; input.hit.add('RMB'); }
  });
  addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return; if (e.button === 0) input.lmb = false; if (e.button === 2) input.rmb = false; });
  addEventListener('contextmenu', (e) => e.preventDefault());
}
