// PROTOTYPE - NOT FOR PRODUCTION
import { G, V, clamp, rnd, angDiff, hyp, dist2D, TAU } from './core.js';
import { TUNE } from './config.js';
import { lead, diff } from './sim.js';

const DIRS = 20;
/** True when an island blocks the straight line between two points. */
export function blocked(a, b) { for (const i of G.islands) { const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = clamp(((i.x - a.x) * dx + (i.z - a.z) * dz) / l2, 0, 1); if (hyp(a.x + dx * t - i.x, a.z + dz * t - i.z) < i.r0 * 0.85) return true; } return false; }
const inSmoke = (o) => G.smokes.some((s) => hyp(o.pos.x - s.x, o.pos.z - s.z) < s.r * 1.1);

/** Turns a wished heading into steering that respects rocks, hulls, mines and the storm wall. */
function navigate(b, want, dt, urgency = 1) {
  const p = b.pos, sp = hyp(b.vel.x, b.vel.z), look = 26 + sp * 1.7; let best = -9, dir = want;
  for (let k = 0; k < DIRS; k++) {
    const a = want + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / DIRS, s = Math.sin(a), c = Math.cos(a); let sc = Math.cos(angDiff(a, want)) * urgency + Math.cos(angDiff(a, b.heading)) * 0.16;
    for (const i of G.islands) { const dx = i.x - p.x, dz = i.z - p.z, d = (hyp(dx, dz) || 0.01); if (d > i.r + look + 20) continue; const t = clamp(dx * s + dz * c, 0, look), q = hyp(dx - s * t, dz - c * t), R = i.r0 * 1.28 + 9; if (q < R) sc -= 3.2 * (1 - q / R + 0.35) * (1.2 - t / (look * 1.4)); }
    for (const o of G.boats) { if (o === b || !o.alive) continue; const dx = o.pos.x + o.vel.x * 0.5 - p.x, dz = o.pos.z + o.vel.z * 0.5 - p.z, d = (hyp(dx, dz) || 0.01); if (d > 48 || (b.ramT > 0 && o === b.ai.target)) continue; const dot = (dx * s + dz * c) / (d || 1); if (dot > 0.55) sc -= (1 - d / 48) * 1.3 * dot; }
    for (const a2 of G.armor) if (a2.solid) for (const e of [a2.a, a2.b, { x: (a2.a.x + a2.b.x) / 2, z: (a2.a.z + a2.b.z) / 2 }]) { const dx = e.x - p.x, dz = e.z - p.z, d = (hyp(dx, dz) || 0.01); if (d < a2.r + 60) { const dot = (dx * s + dz * c) / (d || 1); if (dot > 0.3) sc -= dot * 1.6 * (1 - Math.max(0, d - a2.r) / 60); } }
    for (const m of G.mines) if (m.team !== b.team) { const dx = m.pos.x - p.x, dz = m.pos.z - p.z, d = (hyp(dx, dz) || 0.01); if (d < 55 && (dx * s + dz * c) / d > 0.86) sc -= 1.3; } for (const v of G.vortices) if (v.owner !== b) { const dx = v.x - p.x, dz = v.z - p.z, d = (hyp(dx, dz) || 0.01); if (d < v.r * 1.4) sc -= (1.6 * (dx * s + dz * c)) / (d || 1); }
    const R = (G.stormR || G.arenaR) - 35, fx = p.x + s * look, fz = p.z + c * look, f = hyp(fx - (G.cx || 0), fz - (G.cz || 0)); if (f > R) sc -= Math.min(3, (f - R) / 28);
    if (sc > best) { best = sc; dir = a; }
  }
  const e = angDiff(dir, b.heading); b.steer = clamp(-e * 2.3, -1, 1); return Math.abs(e);
}
/** Aim with lead, a drifting error and burst discipline so incoming fire comes in readable volleys. */
function gunnery(b, tg, dt, rangeMul = 1) {
  const a = b.ai, d = dist2D(tg.pos, b.pos), sk = b.captain ? b.captain.skill : 0.55; a.errT -= dt; if (a.errT <= 0) { a.errT = rnd(0.5, 1.1); const lat = tg.vel ? hyp(tg.vel.x, tg.vel.z) / 45 : 0, amt = d * (0.052 - 0.036 * sk) * (0.45 + lat) * diff().err * (inSmoke(tg) || inSmoke(b) ? 7 : 1) * (tg.isPlayer && G.modeT < 12 ? 1.8 : 1); a.ex = rnd(-amt, amt); a.ez = rnd(-amt, amt); a.ey = rnd(-0.6, 0.9); }
  let t = tg; for (const q of G.decoys) if (q.team !== b.team && dist2D(q.pos, b.pos) < d + 50 && dist2D(q.pos, tg.pos) < 130) { t = { pos: q.pos }; break; }
  lead(b.pos, t, b.gun.speed, b.aim); b.aim.x += a.ex; b.aim.z += a.ez; b.aim.y += a.ey; a.burst -= dt; if (a.burst < -a.pause) { a.burst = rnd(0.9, 1.9); a.pause = rnd(0.45, 1.2) * (1.5 - sk * 0.7); a.los = !blocked(b.pos, tg.pos); } b.fireHeld = a.burst > 0 && a.los && d < b.gun.range * 0.92 * rangeMul; return d;
}
export function initAI(b) { b.ai = { target: null, think: rnd(0.3), side: Math.random() < 0.5 ? 1 : -1, sideT: rnd(4, 8), errT: 0, ex: 0, ez: 0, ey: 0, burst: rnd(-1, 1), pause: 1, los: true, weave: 1, weaveT: 0, lane: rnd(-9, 9), state: 'hunt' }; }

function pickTarget(b) {
  let best = null, bs = 1e9; for (const o of G.boats) { if (!o.alive || o === b || o.team === b.team || o.invuln > 0) continue; const d = dist2D(o.pos, b.pos); let sc = d / 190; for (const q of G.boats) if (q !== b && q.alive && q.ai && q.ai.target === o) sc += 0.7; sc -= (1 - o.hp / o.maxHp) * 0.7 * (b.captain ? b.captain.aggr : 0.5); const g = b.hurtBy.get(o) || 0; if (g) sc -= Math.min(0.9, g / 170); if (o === b.ai.target) sc -= 0.35; if (inSmoke(o)) sc += 0.6; if (sc < bs) { bs = sc; best = o; } } for (const [k, v] of b.hurtBy) b.hurtBy.set(k, v * 0.93); return best;
}
/** Uses special and gadgets when the situation suits them. */
function tricks(b, tg, d, threat, chased) {
  const s = b.def.special, sp = b.spec, front = Math.abs(angDiff(Math.atan2(tg.pos.x - b.pos.x, tg.pos.z - b.pos.z), b.heading)); if (b.cd.special <= 0 && d > sp.min && d < sp.max && !b.emp) { if ((s === 'torpedo' && front < 0.28) || (s === 'ram' && front < 0.22) || (s === 'rockets' && b.ai.los) || (s === 'arc' && d < 95) || (s === 'flame' && d < 48)) b.useSpecial(); }
  const hp = b.hp / b.maxHp; b.gadgets.forEach((id, i) => { if (b.cd['g' + i] > 0) return; let go = false; if (id === 'patch') go = hp < 0.6; else if (id === 'mines') go = chased && chased.d < 85; else if (id === 'smoke') go = G.time - b.lastHitT < 0.8 && hp < 0.7; else if (id === 'nitro') go = (threat && threat.eta < 2.2) || (hp < 0.3 && d < 120) || (d > 260 && front < 0.3) || (b.kind === 'ironhog' && d < 130 && d > 70 && front < 0.25); else if (id === 'decoy') go = !!threat || (hp < 0.4 && d < 180); else if (id === 'emp') go = d < 72; else if (id === 'drones') go = d < 170; else if (id === 'harpoon') go = d < 120 && d > 35; else if (id === 'vortex') go = d < 170 && d > 70; if (go) b.useGadget(i); });
}
function torpThreat(b) { let w = null; for (const t of G.torps) { if (t.team === b.team) continue; const d = dist2D(t.pos, b.pos); if (d > 190) continue; const a = Math.abs(angDiff(Math.atan2(b.pos.x - t.pos.x, b.pos.z - t.pos.z), t.h)); if (a < 0.6 && (!w || d / t.speed < w.eta)) w = { t, eta: d / t.speed }; } for (const t of G.telegraphs) if (!t.lane && b.team !== 'titan' && b.team !== 'navy' && dist2D(t, b.pos) < t.r + 10 && !w) w = { c: t, eta: t.t }; return w; }

/** Free-for-all and escort captain brain. */
export function captain(b, dt) {
  const a = b.ai; if (!b.alive) return; a.think -= dt; a.sideT -= dt; if (a.think <= 0) { a.think = rnd(0.45, 0.8); a.target = pickTarget(b); a.los = a.target ? !blocked(b.pos, a.target.pos) : false; } if (a.sideT <= 0) { a.sideT = rnd(5, 10); a.side *= -1; } const tg = a.target; b.boosting = false; b.throttle = 1;
  const threat = torpThreat(b); if (!tg || !tg.alive) { b.fireHeld = false; navigate(b, a.home ? Math.atan2(a.home.x - b.pos.x, a.home.z - b.pos.z) : b.heading, dt); if (!tg || !tg.alive) a.target = null; b.throttle = 0.6; return; }
  const cp = b.captain || { aggr: 0.6, skill: 0.55, pref: 130 }, dx = tg.pos.x - b.pos.x, dz = tg.pos.z - b.pos.z, d = (hyp(dx, dz) || 0.01), to = Math.atan2(dx, dz), hp = b.hp / b.maxHp;
  let chased = null; if (G.time - b.lastHitT < 2.5) for (const o of G.boats) { if (o === b || !o.alive || o.team === b.team) continue; const q = dist2D(o.pos, b.pos); if (q > 190) continue; const back = Math.abs(angDiff(Math.atan2(o.pos.x - b.pos.x, o.pos.z - b.pos.z), b.heading)), face = Math.abs(angDiff(Math.atan2(b.pos.x - o.pos.x, b.pos.z - o.pos.z), o.heading)); if (back > 2.1 && face < 0.6 && (!chased || q < chased.d)) chased = { o, d: q }; }
  let want = to; if (threat) { a.state = 'dodge'; if (threat.t) { const th = threat.t.h, rel = angDiff(Math.atan2(b.pos.x - threat.t.pos.x, b.pos.z - threat.t.pos.z), th), l = th + 1.45 * (Math.abs(rel) < 0.05 ? (Math.abs(angDiff(th + 1.45, b.heading)) < 1.57 ? 1 : -1) : Math.sign(rel)); want = l; } else want = Math.atan2(b.pos.x - threat.c.x, b.pos.z - threat.c.z); b.boosting = threat.eta < 2.6; }
  else if (hp < 0.28 && cp.aggr < 0.85 && d < 230) { a.state = 'flee'; let c = null, cd = 260; for (const k of G.crates) { const q = dist2D(k.pos, b.pos); if (q < cd) { cd = q; c = k; } } want = c ? Math.atan2(c.pos.x - b.pos.x, c.pos.z - b.pos.z) : to + Math.PI + 0.5 * a.side; b.boosting = d < 140; }
  else if (chased) { a.state = 'break'; a.weaveT -= dt; if (a.weaveT <= 0) { a.weaveT = rnd(1.1, 2.1); a.weave *= -1; } want = Math.atan2(chased.o.pos.x - b.pos.x, chased.o.pos.z - b.pos.z) + a.weave * 1.35; b.boosting = chased.d < 90 && b.boost > 0.4; }
  else if (d > cp.pref * 1.45) { a.state = 'flank'; const o = cp.pref * 0.85 * a.side, fx = tg.pos.x + tg.vel.x * 1.2 + (dz / d) * o, fz = tg.pos.z + tg.vel.z * 1.2 - (dx / d) * o; want = Math.atan2(fx - b.pos.x, fz - b.pos.z); b.boosting = d > cp.pref * 2.6 && b.boost > 0.6; }
  else if (d < cp.pref * 0.5 && b.def.special !== 'ram') { a.state = 'open'; want = to + a.side * 2.1; }
  else { a.state = 'orbit'; const r = clamp((d - cp.pref) / cp.pref, -0.7, 0.7); want = to + a.side * (1.45 - r * 0.9); if (b.cd.special <= 0 && (b.def.special === 'torpedo' || b.def.special === 'ram') && !b.emp) want = to; }
  if (b.ramT > 0) want = Math.atan2(dx + tg.vel.x * d * 0.012, dz + tg.vel.z * d * 0.012); const e = navigate(b, want, dt, threat ? 1.5 : 1); if (e > 1.4) b.throttle = 0.7; gunnery(b, tg, dt); tricks(b, tg, d, threat, chased);
}
/** Racing brain: cuts for the gate after next, shoots whoever is ahead, rubber-bands gently. */
export function racer(b, dt) {
  if (!b.alive) return; const gs = G.mode.gates, g = gs[b.gate % gs.length], n = gs[(b.gate + 1) % gs.length], d = dist2D(g, b.pos), k = clamp(1 - d / 150, 0, 1), off = clamp(b.ai.lane + ((n.x - g.x) * g.rx + (n.z - g.z) * g.rz) * 0.05, -11, 11), tx = g.x + g.rx * off + (n.x - g.x) * k * 0.08, tz = g.z + g.rz * off + (n.z - g.z) * k * 0.08, past = (b.pos.x - g.x) * g.dx + (b.pos.z - g.z) * g.dz, sd = (b.pos.x - g.x) * g.rx + (b.pos.z - g.z) * g.rz, miss = past > -3 && b.agate === b.gate, th = torpThreat(b), want = miss ? Math.atan2(g.x - g.dx * 55 + g.rx * Math.sign(sd) * (past > -30 && Math.abs(sd) < 40 ? 45 : 0) - b.pos.x, g.z - g.dz * 55 + g.rz * Math.sign(sd) * (past > -30 && Math.abs(sd) < 40 ? 45 : 0) - b.pos.z) : Math.atan2(tx - b.pos.x, tz - b.pos.z); const e = navigate(b, want, dt, 1.7); b.throttle = e > 0.9 ? 0.45 : e > 0.5 ? 0.8 : 1; b.boosting = e < 0.15 && b.boost > 0.5 + b.ai.lane * 0.02 ? true : b.boosting && e < 0.4 && b.boost > 0.08;
  const p = G.player; if (p) { const gap = (b.prog || 0) - (p.prog || 0); b.speedBand = clamp(1.0 - gap * 0.045, 0.88, 1.09); } b.ai.think -= dt; if (b.ai.think <= 0) { b.ai.think = rnd(0.6, 1.2); b.ai.target = null; let bd = 170; for (const o of G.boats) if (o !== b && o.alive && !o.invuln && (o.prog || 0) >= (b.prog || 0) - 0.15) { const q = dist2D(o.pos, b.pos) * (o.isPlayer ? 1.25 : 1); if (q < bd) { bd = q; b.ai.target = o; } } if (b.ai.target) b.ai.los = !blocked(b.pos, b.ai.target.pos); }
  const tg = b.ai.target; if (tg && tg.alive) { const q = gunnery(b, tg, dt, 0.5); if (G.modeT > 12) tricks(b, tg, q, th, null); } else b.fireHeld = false; b.gadgets.forEach((id, i) => { if (id === 'nitro' && e < 0.12 && d > 90 && b.cd['g' + i] <= 0 && Math.random() < dt * 0.4) b.useGadget(i); });
}
export { navigate, gunnery };
