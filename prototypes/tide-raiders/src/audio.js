// PROTOTYPE - NOT FOR PRODUCTION
import { G, clamp, rnd, save } from './core.js';

/** Procedural sound. One-shots are synthesised into buffers at start; engines run as live oscillators. */
export const audio = {
  ctx: null, buf: {}, last: {}, right: [1, 0],
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC()); this.master = c.createGain(); this.master.gain.value = save.set.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.synth(); this.engine = this.makeEngine(0.0); this.other = this.makeEngine(0);
    const n = c.createBufferSource(); n.buffer = this.buf.noise; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = (this.sea = c.createGain()); g.gain.value = 0.10; n.connect(f); f.connect(g); g.connect(this.master); n.start();
  },
  make(name, secs, fn) { const sr = this.ctx.sampleRate, n = (secs * sr) | 0, b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, n, sr); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); if (m > 0) for (let i = 0; i < n; i++) d[i] = (d[i] / m) * 0.9 * Math.min(1, (n - i) / 200); this.buf[name] = b; },
  synth() {
    const T = Math.PI * 2, N = () => Math.random() * 2 - 1, sat = (x) => Math.tanh(x);
    const lp = (k) => { let y = 0; return (x) => (y += (x - y) * k); };
    // mechanical clatter: struck-metal ticks of the bolt, belt and ejected brass
    const tick = (d, sr, at, amp, f, len = 0.02) => { const s = (at * sr) | 0, n = (len * sr) | 0; for (let i = 0; i < n && s + i < d.length; i++) { const t = i / sr, e = Math.exp(-t * 230); d[s + i] += amp * e * (Math.sin(T * f * t) * 0.6 + Math.sin(T * f * 1.73 * t) * 0.4 + N() * 0.55); } };
    const gun = (len, f0, f1, crack, body, clat) => (d, n, sr) => { let ph = 0; const l1 = lp(0.45), l2 = lp(0.07); for (let i = 0; i < n; i++) { const t = i / sr; ph += (T * (f1 + (f0 - f1) * Math.exp(-t * 42))) / sr; const w = N(); d[i] = sat(2.6 * (Math.sin(ph) * Math.exp(-t * 26) * 1.1 + l1(w) * Math.exp(-t * crack) * 1.3 + l2(w) * 3 * Math.exp(-t * body) * 0.8)); } for (const c of clat) tick(d, sr, c[0], c[1], c[2]); };
    this.make('noise', 2, (d, n) => { const l = lp(0.5); for (let i = 0; i < n; i++) d[i] = l(N()); });
    this.make('mg', 0.3, gun(0.3, 210, 52, 75, 14, [[0.028, 0.5, 2900], [0.047, 0.36, 4100], [0.071, 0.22, 2300]]));
    this.make('mg2', 0.3, gun(0.3, 190, 48, 66, 13, [[0.031, 0.5, 2600], [0.052, 0.4, 3700], [0.083, 0.2, 5200]]));
    this.make('gatling', 0.2, gun(0.2, 240, 70, 95, 22, [[0.012, 0.55, 3500], [0.027, 0.45, 4700]]));
    this.make('flak', 0.75, gun(0.75, 150, 34, 30, 6, [[0.12, 0.42, 1500], [0.19, 0.3, 2100], [0.24, 0.2, 1100]]));
    this.make('spike', 1.0, (d, n, sr) => { const l = lp(0.12); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = sat(3 * (Math.sin(T * (900 * t * Math.exp(-t * 14) + 55 * t)) * Math.exp(-t * 9) + N() * Math.exp(-t * 60) + l(N()) * 2.4 * Math.exp(-t * 4.5))); } tick(d, sr, 0.3, 0.3, 1300, 0.06); tick(d, sr, 0.42, 0.34, 1750, 0.06); });
    this.make('carronade', 0.95, gun(0.95, 125, 28, 22, 4.5, [[0.2, 0.3, 900], [0.29, 0.25, 1400]]));
    const boom = (len, k, f, dec) => (d, n, sr) => { const a = lp(k), b = lp(k * 0.3); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); ph += (T * (f * 0.45 + f * Math.exp(-t * 7))) / sr; const rum = 0.75 + 0.25 * Math.sin(t * 23 + Math.sin(t * 9) * 3); d[i] = sat(3 * ((a(w) * 1.6 * Math.exp(-t * dec * 2.2) + b(w) * 5 * Math.exp(-t * dec) * rum) + Math.sin(ph) * Math.exp(-t * 5))) * Math.min(1, t * 400); } };
    this.make('boom', 2.0, boom(2, 0.34, 85, 2.1)); this.make('bigboom', 3.6, boom(3.6, 0.22, 60, 1.05)); this.make('far', 3.0, boom(3, 0.035, 38, 1.3)); this.make('thunder', 5, (d, n, sr) => { const a = lp(0.03), b = lp(0.2); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = a(N()) * 4 * Math.exp(-t * 0.8) * (0.5 + 0.5 * Math.abs(Math.sin(t * 3.1 + Math.sin(t * 7)))) + b(N()) * 0.8 * Math.exp(-t * 9); } });
    [1, 2, 3].forEach((v) => this.make('clang' + v, 0.55, (d, n, sr) => { const f = [310, 420, 250][v - 1], m = [1, 1.52, 2.37, 3.11, 4.73, 6.2]; for (let i = 0; i < n; i++) { const t = i / sr; let s = N() * Math.exp(-t * 130) * 1.8; m.forEach((q, j) => { s += Math.sin(T * f * q * t + j) * Math.exp(-t * (8 + j * 7)) / (1 + j * 0.45); }); d[i] = sat(s); } }));
    this.make('splash', 0.6, (d, n, sr) => { const l = lp(0.3); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = l(N()) * Math.exp(-t * 8) * Math.min(1, t * 60); } });
    this.make('launch', 0.9, (d, n, sr) => { const l = lp(0.2); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (l(N()) * 2 + Math.sin(T * (90 - 40 * t) * t) * 0.6) * Math.exp(-t * 3.4) * Math.min(1, t * 40); } });
    this.make('zap', 0.7, (d, n, sr) => { let h = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (Math.random() < 0.02) h = N(); d[i] = sat(4 * (h * 0.5 + N() * 0.3) * (Math.sin(T * 120 * t) > 0 ? 1 : 0.35)) * Math.exp(-t * 5); } });
    this.make('flame', 0.5, (d, n, sr) => { const l = lp(0.12); for (let i = 0; i < n; i++) { const t = i / n; d[i] = l(N()) * Math.sin(Math.PI * t); } });
    const beep = (f, l, sq) => (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; const s = Math.sin(T * f * t); d[i] = (sq ? Math.sign(s) * 0.5 : s) * Math.exp((-t * 3) / l); } };
    this.make('warn', 0.13, beep(980, 0.13, true)); this.make('ui', 0.07, (d, n, sr) => { tick(d, sr, 0, 1, 1800, 0.06); tick(d, sr, 0.018, 0.6, 2600, 0.04); }); this.make('gate', 0.5, (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (Math.sin(T * 620 * t) + (t > 0.09 ? Math.sin(T * 930 * t) : 0)) * Math.exp(-t * 8); } });
    this.make('coin', 0.6, (d, n, sr) => { [0, 0.07, 0.15, 0.2].forEach((a, i) => tick(d, sr, a, 0.7, 2100 + i * 430, 0.2)); }); this.make('horn', 1.3, (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = sat(Math.sin(T * 146 * t) + Math.sin(T * 185 * t) + 0.6 * Math.sin(T * 293 * t)) * Math.min(1, t * 12) * Math.exp(-Math.max(0, t - 0.8) * 9); } });
    this.make('roar', 2.6, (d, n, sr) => { const l = lp(0.1); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += (T * (62 + 26 * Math.sin(t * 2.4) + 9 * N())) / sr; d[i] = sat(3 * (Math.sin(ph) + 0.6 * Math.sin(ph * 2.02) + l(N()) * 1.5)) * Math.min(1, t * 5) * Math.exp(-Math.max(0, t - 1.4) * 2.6); } });
  },
  makeEngine() {
    const c = this.ctx, o = [0, 1, 2].map((i) => { const s = c.createOscillator(); s.type = i === 2 ? 'square' : 'sawtooth'; s.start(); return s; }), sh = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh(((i - 128) / 128) * 3.2); sh.curve = cv;
    const am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'square'; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(am.gain); lfo.start(); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2; const g = c.createGain(); g.gain.value = 0;
    const ns = c.createBufferSource(), ng = c.createGain(); ns.buffer = this.buf.noise; ns.loop = true; ng.gain.value = 0.3; ns.connect(ng); ng.connect(sh); ns.start();
    o.forEach((s) => s.connect(sh)); sh.connect(am); am.connect(f); f.connect(g); g.connect(this.master); return { o, lfo, f, g };
  },
  setEngine(e, rpm, vol) { const t = this.ctx.currentTime, k = 0.07, b = 34 + rpm * 62; e.o[0].frequency.setTargetAtTime(b, t, k); e.o[1].frequency.setTargetAtTime(b * 1.507, t, k); e.o[2].frequency.setTargetAtTime(b * 0.5, t, k); e.lfo.frequency.setTargetAtTime(9 + rpm * 24, t, k); e.f.frequency.setTargetAtTime(190 + rpm * rpm * 1150, t, k); e.g.gain.setTargetAtTime(vol, t, 0.08); },
  /** Plays a buffer at a world position (or centred when pos is null). gap = min seconds between plays. */
  play(name, pos, vol = 1, rate = 1, gap = 0) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const now = c.currentTime; if (gap && now - (this.last[name] || 0) < gap) return; this.last[name] = now;
    let d = 0, pan = 0; if (pos && G.camPos) { const dx = pos.x - G.camPos.x, dz = pos.z - G.camPos.z; d = Math.hypot(dx, dz); pan = clamp((dx * this.right[0] + dz * this.right[1]) / (d + 20), -0.85, 0.85); }
    const g = vol / (1 + d * 0.021); if (g < 0.012) return;
    const s = c.createBufferSource(); s.buffer = this.buf[name]; s.playbackRate.value = rate * rnd(0.94, 1.06); const a = c.createGain(); a.gain.value = g; let n = s;
    if (d > 25) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + 15000 * Math.exp(-d / 130); s.connect(f); n = f; }
    n.connect(a); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; a.connect(p); p.connect(this.sfx); } else a.connect(this.sfx); s.start(now + Math.min(d / 340, 2));
  },
  /** Near and far layers of an explosion. */
  boom(pos, s = 1) { const d = G.camPos ? Math.hypot(pos.x - G.camPos.x, pos.z - G.camPos.z) : 0; if (d < 170) this.play(s > 1.6 ? 'bigboom' : 'boom', pos, 0.95 * Math.min(1.6, 0.6 + s * 0.4), 1.15 - s * 0.12, 0.03); if (d > 60) this.play('far', pos, 1.7, 1, 0.05); },
  clang(pos, v = 0.5) { this.play('clang' + (1 + ((Math.random() * 3) | 0)), pos, v, rnd(0.85, 1.3), 0.035); },
  tick() {
    if (!this.ctx) return; const p = G.player, on = G.state === 'play' && p && p.alive; this.sfx.gain.value = G.state === 'pause' ? 0.15 : 1; this.master.gain.value = save.set.vol;
    this.setEngine(this.engine, on ? clamp(Math.abs(p.rpm), 0.08, 1.35) : 0.1, on ? 0.085 + 0.075 * Math.abs(p.rpm) : 0);
    let best = null, bd = 160; if (on) for (const b of G.boats) if (b !== p && b.alive) { const d = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z); if (d < bd) { bd = d; best = b; } }
    this.setEngine(this.other, best ? clamp(best.rpm, 0.1, 1.3) * 1.12 : 0.1, best ? 0.11 * (1 - bd / 160) ** 1.5 : 0);
  },
};
