// PROTOTYPE - NOT FOR PRODUCTION
// Âm thanh: tiếng thao tác, nhạc nền theo vùng, tiếng kêu của khách, giọng đọc. Mọi tiếng đều tự tổng hợp, không có tệp âm thanh.
// Đường đi: từng tiếng -> bus (tiếng bếp hoặc nhạc) -> lọc bớt tiếng chói -> nén -> chặn đỉnh -> out (âm lượng, tắt tiếng) -> loa.
// Đọc steps, scene, state, order, cur, save, tune, A, COUNTRIES, ANIMALS của trò chơi lúc được gọi. Không ghi gì vào trò chơi.
'use strict';
let audio = null, muted = false, noise = null;
// Mọi tên phụ nằm kín trong hàm này; bên ngoài chỉ thấy các tên trả về ở cuối tệp.
const { startAudio, setMuted, tone, hiss, SFX, sfx, music, say } = (() => {
// ---- Số chỉnh khác nằm trong config.js, mục Âm thanh ----
const BAKE_RATE = 22050;      // Hz, tần số mẫu của tiếng dựng sẵn

// ---- Ngẫu nhiên riêng: không đụng rng() của trò chơi -------------------------------------------
let ear = 20261227; // hạt giống cố định
function rnd() { ear = (ear + 0x6D2B79F5) | 0; let t = Math.imul(ear ^ (ear >>> 15), ear | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const vary = (n = tune.pitchVary) => 1 + (rnd() * 2 - 1) * n;

// ---- Bật, tắt, âm lượng ------------------------------------------------------------------------
const stepNow = () => typeof steps === 'undefined' ? 0 : steps;
function wake() { const ac = audio && audio.ac; if (ac && ac.state !== 'running' && ac.state !== 'closed' && !ac.startRendering) { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } }
function startAudio() {
  if (!audio) {
    const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(), clip = ac.createWaveShaper(), comp = ac.createDynamicsCompressor(), cut = ac.createBiquadFilter(), sfxBus = ac.createGain(), musicBus = ac.createGain();
    const curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3)); } // không bao giờ quá 0.9
    clip.curve = curve; cut.type = 'lowpass'; cut.frequency.value = tune.highCut; cut.Q.value = 0.5;
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
    sfxBus.gain.value = tune.sfxGain; musicBus.gain.value = 0; out.gain.value = muted ? 0 : tune.volume;
    sfxBus.connect(cut); musicBus.connect(cut); cut.connect(comp).connect(clip).connect(out).connect(ac.destination);
    audio = { ac, out, sfxBus, musicBus, voices: [], beds: {}, duckM: 0, duckS: tune.sfxGain };
  }
  wake();
}
function setMuted(m) { muted = m; save.mute = m; store(); if (audio) { audio.out.gain.value = m ? 0 : tune.volume; if (m) hush(); else wake(); } if (m && window.speechSynthesis) speechSynthesis.cancel(); }
addEventListener('tune', () => { if (audio) audio.out.gain.value = muted ? 0 : tune.volume; });
for (const n of ['focus', 'pageshow']) addEventListener(n, wake);
document.addEventListener('visibilitychange', () => { // rời trang thì im ngay, quay lại thì kêu tiếp
  if (document.visibilityState === 'visible') return wake();
  if (window.speechSynthesis) speechSynthesis.cancel(); if (audio && !audio.ac.startRendering && audio.ac.state === 'running') { const p = audio.ac.suspend(); if (p && p.catch) p.catch(() => {}); }
});
// Chưa được phép kêu (trình duyệt đợi bé chạm) thì bỏ qua, để không dồn tiếng lại rồi nổ ra một lúc.
const silent = () => !audio || muted || (audio.ac.state !== 'running' && !audio.ac.startRendering);

// ---- Quản lý từng tiếng: tối đa tune.maxVoices, xong thì tháo dây ------------------------------------
function cutVoice(v, t) { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.012); v.s.stop(t + 0.08); } catch (_) { /* tiếng đã tắt */ } }
function hush(kind) { const t = audio.ac.currentTime; audio.voices = audio.voices.filter(v => kind && v.kind !== kind || cutVoice(v, t)); if (!kind) { for (const k in audio.beds) cutVoice(audio.beds[k], t); audio.beds = {}; } }
function room(kind) {
  const t = audio.ac.currentTime; audio.voices = audio.voices.filter(v => v.end > t); for (const k in audio.beds) if (audio.beds[k].end <= t) delete audio.beds[k];
  if (audio.voices.length + Object.keys(audio.beds).length < tune.maxVoices) return true; if (kind === 'm') return false;
  const i = Math.max(0, audio.voices.findIndex(v => v.kind === 'm')); if (!audio.voices.length) return false; cutVoice(audio.voices.splice(i, 1)[0], t); return true;
}
function track(s, chain, g, kind, end) { audio.voices.push({ s, g, kind, end }); s.onended = () => { s.disconnect(); for (const n of chain) n.disconnect(); }; }

function tone(freq, dur, type = 'sine', vol = 0.3, delay = 0, to = 0) {
  if (silent()) return; const n = stepNow(), l = tone.last, same = l && l.dur === dur && l.type === type && n - l.n <= 10 && l.f !== freq && Math.abs(freq / l.f - 1) < 0.12; tone.last = { dur, type, n, f: freq };
  if (same && !delay && !to) return bed('keo', vol * 1.1, 0.16, freq / 262); // gọi dồn dập, cao độ nhích dần (rót, nặn): một tiếng liền thay cho nhiều tiếng tách
  if (!room('s')) return; const t = audio.ac.currentTime + delay, o = audio.ac.createOscillator(), a = audio.ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(audio.sfxBus); o.start(t); o.stop(t + dur + 0.02); track(o, [a], a, 's', t + dur + 0.02);
}
function hiss(freq, q, dur, vol, type = 'bandpass') {
  if (silent() || !room('s')) return; const ac = audio.ac, t = ac.currentTime;
  if (!noise) { noise = ac.createBuffer(1, BAKE_RATE, BAKE_RATE); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005); a.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.01, dur)); s.connect(f).connect(a).connect(audio.sfxBus); s.start(t, rnd()); s.stop(t + dur + 0.02); track(s, [f, a], a, 's', t + dur + 0.02);
}

// ---- Dựng tiếng sẵn: mỗi tiếng là một hàm theo thời gian, tính một lần rồi phát lại --------------------
const PI2 = Math.PI * 2, wn = () => rnd() * 2 - 1, dec = (t, k) => t < 0 ? 0 : Math.exp(-t / k), rise = (t, a) => t < 0 ? 0 : Math.min(1, t / a), mid = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
const osc = () => { let p = 0; return f => Math.sin(p += PI2 * f / BAKE_RATE); };
const saw = () => { let p = 0; return f => { p = (p + f / BAKE_RATE) % 1; return p * 2 - 1; }; };
const lp = () => { let y = 0, was = 0, k = 0; return (x, f) => { if (f !== was) { was = f; k = 1 - Math.exp(-PI2 * f / BAKE_RATE); } return y += (x - y) * k; }; };
const bp = (q = 2) => { let l = 0, b = 0, was = 0, k = 0; return (x, f) => { if (f !== was) { was = f; k = 2 * Math.sin(Math.PI * Math.min(f, 3500) / BAKE_RATE); } l += k * b; b += k * (x - l - b / q); return b / q; }; };
const knock = (...m) => { const o = m.map(osc); return t => t < 0 ? 0 : m.reduce((s, [f, a, k], i) => s + o[i](f) * a * dec(t, k), 0); }; // gỗ, đá, kim loại: vài nốt tắt nhanh
const blob = (at, f, a = 1, k = 0.03) => { const o = osc(); return t => t < at || t > at + k * 9 ? 0 : o(f * (1 + (t - at) * 9)) * a * rise(t - at, 0.003) * dec(t - at, k); }; // một giọt nước, một bọt sôi
const many = fs => t => fs.reduce((s, f) => s + f(t), 0);
const blobs = (n, len, lo, hi, a, k) => many(Array.from({ length: n }, () => blob(rnd() * len, lo + rnd() * (hi - lo), a * (0.5 + rnd() * 0.5), k)));
const pluck = (f, soft, keep) => () => { const n = Math.round(BAKE_RATE / f), r = new Float32Array(n), a = lp(); for (let i = 0; i < n; i++) r[i] = a(wn(), soft); let j = 0; return t => { const y = r[j], k = (j + 1) % n; r[j] = (y + r[k]) * 0.5 * keep; j = k; return y * rise(t, 0.002); }; };
const bell = (f, ...m) => () => { const o = m.map(osc); return t => rise(t, 0.003) * m.reduce((s, [r, a, k], i) => s + o[i](f * r) * a * dec(t, k), 0); };
const cry = (pitch, mouth, env, q = 2.2, src = saw) => () => { const o = src(), a = bp(q), b = bp(q), c = lp(); return t => { const f = pitch(t), x = o(f), m = mouth(t); return c(a(x, m) + b(x, m * 2.1) * 0.35 + x * 0.12, 3200) * env(t); }; }; // miệng con vật: cổ họng rồi hai khoang vang
const hump = (t, a, d, r) => t < 0 ? 0 : Math.min(1, t / a) * Math.max(0, Math.min(1, (d - t) / r));
const BAKE = { // tên: [số giây, lặp liền?, hàm dựng]
  // Dao thớt, cối, đập trứng, bột, gọt, trộn, đánh
  thai: [0.16, 0, () => { const k = knock([210, 1, 0.03], [540, 0.6, 0.018], [980, 0.3, 0.01]), b = bp(1), c = bp(1.2); return t => c(wn(), 1700) * hump(t, 0.004, 0.032, 0.01) * 0.9 + k(t - 0.028) * 0.8 + b(wn(), 2300) * dec(t - 0.028, 0.006); }],
  vo: [0.14, 0, () => { const k = knock([720, 1, 0.012], [1500, 0.5, 0.008]), b = bp(1); return t => k(t) + b(wn(), 2600) * (dec(t, 0.005) + 0.6 * dec(t - 0.022, 0.006) + 0.4 * dec(t - 0.045, 0.008)); }],
  gia: [0.32, 0, () => { const o = osc(), k = knock([460, 0.8, 0.035], [810, 0.5, 0.025], [1330, 0.14, 0.02]), l = lp(); return t => o(mid(130, 72, t / 0.08)) * dec(t, 0.07) + k(t) + l(wn(), 900) * (dec(t, 0.03) * 1.2 + hump(t - 0.09, 0.03, 0.16, 0.08) * 0.5); }],
  got: [0.17, 0, () => { const b = bp(1.6); return t => b(wn(), mid(1700, 3300, t / 0.15)) * hump(t, 0.02, 0.16, 0.07) * (0.7 + 0.3 * Math.sin(t * PI2 * 85)); }],
  bot: [0.26, 0, () => { const o = osc(), l = lp(), b = bp(1); return t => o(mid(190, 95, t / 0.07)) * dec(t, 0.06) * rise(t, 0.003) + l(wn(), 320) * dec(t, 0.05) * 1.6 + b(wn(), 850) * dec(t, 0.022) * 1.5; }],
  danh: [0.17, 0, () => { const ks = [0, 0.032, 0.06, 0.092].map((d, i) => { const k = knock([1150 + i * 90, 0.5, 0.022], [2050 + i * 120, 0.2, 0.014]); return t => k(t - d) * (1 - i * 0.15); }), b = bp(1); return t => many(ks)(t) * 0.7 + b(wn(), 1500) * hump(t, 0.03, 0.16, 0.08); }],
  tron: [0.2, 0, () => { const b = bp(0.9), c = lp(); return t => b(wn(), 1900) * hump(t, 0.03, 0.19, 0.1) * (0.35 + Math.abs(c(wn(), 45)) * 9); }],
  // Nước
  nuoc: [0.3, 0, () => { const b = bp(1.3), d = blobs(5, 0.16, 420, 1100, 0.7, 0.028); return t => b(wn(), mid(1500, 700, t / 0.2)) * hump(t, 0.012, 0.26, 0.2) * 0.8 + d(t); }],
  nuoc2: [0.3, 0, () => { const b = bp(1.1), d = blobs(6, 0.18, 350, 900, 0.8, 0.034); return t => b(wn(), mid(900, 1300, t / 0.2)) * hump(t, 0.03, 0.28, 0.2) * 0.7 + d(t); }],
  khuay: [0.34, 0, () => { const b = bp(1.4), d = blobs(3, 0.2, 260, 520, 0.7, 0.04), k = knock([390, 0.5, 0.02], [860, 0.2, 0.012]); return t => b(wn(), mid(420, 760, t / 0.25)) * hump(t, 0.09, 0.32, 0.18) + d(t) + k(t - 0.05); }],
  // Chảo, hơi, rắc, lắc, ép, nhai
  xeoto: [0.6, 0, () => { const l = lp(), b = bp(0.7); return t => { const x = wn(); return (b(x, 2600) + (x - l(x, 2500)) * 0.35) * rise(t, 0.012) * dec(t, 0.17); }; }],
  tach: [0.05, 0, () => { const b = bp(1.5); return t => b(wn(), 2900) * dec(t, 0.005) * rise(t, 0.0006); }],
  xi: [0.55, 0, () => { const b = bp(0.8); return t => b(wn(), mid(1900, 3000, t / 0.4)) * hump(t, 0.09, 0.54, 0.38); }],
  vut: [0.28, 0, () => { const b = bp(1.5); return t => b(wn(), t < 0.1 ? mid(450, 1500, t / 0.1) : mid(1500, 520, (t - 0.1) / 0.16)) * hump(t, 0.08, 0.27, 0.15); }],
  rac: [0.13, 0, () => { const g = Array.from({ length: 9 }, () => rnd() * 0.09), b = bp(1); return t => b(wn(), 3300) * g.reduce((s, d) => s + dec(t - d, 0.004), 0); }],
  lac: [0.2, 0, () => { const ks = [0, 0.035, 0.065].map((d, i) => { const k = knock([1420 + i * 260, 0.6, 0.014], [2330 + i * 210, 0.35, 0.01]); return t => k(t - d) * (1 - i * 0.2); }), b = bp(1.2); return t => many(ks)(t) + b(wn(), mid(900, 600, t / 0.15)) * hump(t, 0.02, 0.19, 0.12) * 0.9; }],
  ep: [0.46, 0, () => { const b = bp(2), o = saw(), c = bp(3), d = blobs(6, 0.26, 380, 900, 0.5, 0.03); return t => b(wn(), mid(1300, 480, t / 0.35)) * hump(t, 0.04, 0.42, 0.25) * 1.3 + c(o(mid(150, 95, t / 0.3)), 620) * hump(t, 0.05, 0.3, 0.12) * 0.5 + (t > 0.12 ? d(t - 0.12) : 0); }],
  nham: [0.24, 0, () => { const v = cry(t => mid(210, 150, t / 0.18), t => mid(420, 800, t / 0.1), t => hump(t, 0.02, 0.2, 0.09))(), b = bp(1.2); return t => v(t) * 1.3 + b(wn(), 1500) * (dec(t, 0.02) + 0.7 * dec(t - 0.075, 0.025)); }],
  // Tiếng nhỏ vui tai
  tung: [0.24, 0, () => { const o = osc(); return t => o(300 + 420 * (1 - dec(t, 0.06))) * rise(t, 0.005) * dec(t, 0.065); }],
  cham: [0.11, 0, () => { const o = osc(), p = osc(); return t => (o(mid(480, 700, t / 0.03)) + p(1400) * 0.15 * dec(t, 0.01)) * rise(t, 0.003) * dec(t, 0.022); }],
  tich: [0.07, 0, () => knock([880, 1, 0.01], [1760, 0.3, 0.006])], chan: [0.12, 0, () => { const o = osc(), l = lp(); return t => (o(mid(170, 95, t / 0.05)) + l(wn(), 700)) * rise(t, 0.004) * dec(t, 0.03); }],
  // Nền liền tiếng, lặp không thấy mối nối: dầu, hơi nước, vòi nước, nồi sôi, máy xay, tiếng trượt
  dau: [3, 1, () => { const l = lp(), b = bp(0.7), c = bp(1.4), slow = lp(); let p = 0; return () => { const x = wn(); if (rnd() < 26 / BAKE_RATE) p = 0.6 + rnd() * 1.6; p *= 0.991; return (b(x, 2500) + (x - l(x, 3000)) * 0.22) * (0.42 + slow(wn(), 6) * 3) + c(x * p, 2000 + p * 700) * 1.5; }; }],
  hoi: [3, 1, () => { const b = bp(0.8), slow = lp(); return () => b(wn(), 2300) * (0.6 + slow(wn(), 3) * 7); }],
  suoi: [2, 1, () => { const b = bp(1.6), c = bp(1), d = many(Array.from({ length: 26 }, () => blob(0.12 + rnd() * 1.75, 420 + rnd() * 600, 0.3 + rnd() * 0.4, 0.024))); return t => b(wn(), 780) * 0.9 + c(wn(), 1900) * 0.25 + (t < 2 ? d(t) * 0.5 : 0); }],
  soi: [3, 1, () => { const l = lp(), d = many(Array.from({ length: 40 }, () => blob(0.12 + rnd() * 2.7, 190 + rnd() * 330, 0.4 + rnd() * 0.6, 0.04))); return t => l(wn(), 260) * 0.8 + (t < 3 ? d(t) : 0); }],
  may: [1, 1, () => { const a = saw(), b = saw(), o = osc(), l = lp(), m = lp(), n = bp(1); return t => { const g = 0.85 + 0.15 * Math.sin(t * PI2 * 13); return m(l(a(118) + b(121) * 0.8 + o(236) * 0.5, 850), 1500) * g + n(wn(), 1300) * 0.35 * g; }; }],
  keo: [1, 1, () => { const a = osc(), b = osc(); return () => a(262) + b(524) * 0.12; }],
  // Nhạc cụ, cao độ gốc 262 Hz (trầm: 131 Hz)
  tranh: [1.5, 0, pluck(262, 4200, 0.9975)], dan: [1.1, 0, pluck(262, 1700, 0.993)], go: [0.6, 0, bell(262, [1, 1, 0.16], [3.95, 0.22, 0.04], [9, 0.05, 0.015])], chuong: [1.4, 0, bell(262, [1, 1, 0.42], [2, 0.35, 0.28], [3.01, 0.12, 0.12], [5.4, 0.05, 0.05])],
  sao: [1, 1, () => { const a = osc(), b = osc(), c = osc(), n = bp(3); return t => { const f = 262 + 1.8 * Math.sin(t * PI2 * 5); return a(f) + b(f * 2) * 0.22 + c(f * 3) * 0.07 + n(wn(), 700) * 0.1; }; }],
  xep: [1, 1, () => { const o = [1, 2, 3, 4, 5].map(k => [osc(), osc(), k, 0.8 / k ** 1.3]); return () => o.reduce((s, [a, b, k, v]) => s + (a(262 * k) + b(264 * k) * 0.6) * v, 0); }],
  bass: [0.9, 0, bell(131, [1, 1, 0.3], [2, 0.4, 0.16], [3, 0.12, 0.07])],
  trong: [0.3, 0, () => { const o = osc(), l = lp(); return t => o(mid(135, 82, t / 0.06)) * rise(t, 0.004) * dec(t, 0.075) + l(wn(), 500) * dec(t, 0.012) * 0.6; }], tek: [0.1, 0, () => { const k = knock([410, 0.6, 0.02], [730, 0.3, 0.014]), b = bp(1); return t => k(t) + b(wn(), 1500) * dec(t, 0.014) * 0.9; }], moc: [0.12, 0, () => knock([760, 1, 0.022], [1160, 0.4, 0.014])], xoc: [0.1, 0, () => { const b = bp(0.9); return t => b(wn(), 3200) * hump(t, 0.02, 0.09, 0.06); }],
  // Mười vị khách, mỗi bạn một giọng ngắn
  k_gautruc: [0.6, 0, cry(t => t < 0.2 ? 205 : mid(250, 195, (t - 0.24) / 0.3), t => t < 0.22 ? 380 : 560, t => hump(t, 0.04, 0.2, 0.08) * 0.8 + hump(t - 0.24, 0.05, 0.34, 0.18))],
  k_tho: [0.34, 0, cry(t => t < 0.14 ? mid(720, 980, t / 0.09) : mid(800, 1120, (t - 0.16) / 0.1), () => 1050, t => hump(t, 0.01, 0.1, 0.05) + hump(t - 0.16, 0.01, 0.13, 0.08), 1.5, osc)],
  k_meo: [0.62, 0, cry(t => t < 0.18 ? mid(430, 640, t / 0.18) : mid(640, 400, (t - 0.18) / 0.4), t => t < 0.2 ? mid(650, 1500, t / 0.2) : mid(1500, 700, (t - 0.2) / 0.36), t => hump(t, 0.06, 0.6, 0.3))],
  k_voi: [0.62, 0, cry(t => (t < 0.14 ? mid(300, 470, t / 0.14) : mid(470, 420, (t - 0.14) / 0.4)) * (1 + 0.02 * Math.sin(t * PI2 * 22)), t => mid(700, 1100, t / 0.2), t => hump(t, 0.04, 0.58, 0.24), 1.6)],
  k_huou: [0.62, 0, cry(t => t < 0.26 ? 262 : 349, t => t < 0.26 ? 420 : 560, t => hump(t, 0.05, 0.24, 0.1) + hump(t - 0.28, 0.05, 0.32, 0.18), 1.5, osc)],
  k_ech: [0.5, 0, cry(t => (t < 0.22 ? 170 : 205), t => t < 0.22 ? mid(480, 760, t / 0.18) : mid(520, 900, (t - 0.24) / 0.2), t => (hump(t, 0.015, 0.18, 0.06) + hump(t - 0.24, 0.015, 0.22, 0.09)) * (0.55 + 0.45 * Math.sin(t * PI2 * 34)))],
  k_vit: [0.44, 0, cry(t => (t < 0.2 ? mid(330, 270, t / 0.16) : mid(345, 260, (t - 0.21) / 0.18)), t => t < 0.2 ? mid(1300, 950, t / 0.16) : mid(1300, 900, (t - 0.21) / 0.18), t => hump(t, 0.012, 0.17, 0.06) + hump(t - 0.21, 0.012, 0.2, 0.08), 3.5)],
  k_cao: [0.46, 0, cry(t => { const u = t % 0.15; return u < 0.05 ? mid(520, 780, u / 0.05) : mid(780, 520, (u - 0.05) / 0.06); }, () => 1050, t => hump(t % 0.15, 0.01, 0.11, 0.05) * (t < 0.44 ? 1 : 0), 1.8)],
  k_cuu: [0.66, 0, cry(t => 350 * (1 + 0.035 * Math.sin(t * PI2 * 9)), t => mid(700, 1050, t / 0.12), t => hump(t, 0.04, 0.64, 0.22) * (0.7 + 0.3 * Math.sin(t * PI2 * 9)))],
  k_sutu: [0.68, 0, () => { const v = cry(t => t < 0.25 ? mid(140, 225, t / 0.25) : mid(225, 150, (t - 0.25) / 0.38), t => t < 0.28 ? mid(420, 880, t / 0.28) : mid(880, 480, (t - 0.28) / 0.35), t => hump(t, 0.09, 0.66, 0.3))(), l = lp(); return t => v(t) * (0.8 + 0.2 * Math.sin(t * PI2 * 27)) + l(wn(), 600) * hump(t, 0.1, 0.6, 0.3) * 0.12; }],
};
const baked = {};
function sample(k) { // mọi tiếng được đưa về cùng độ to: khung 30 ms to nhất có RMS 0.25, đỉnh không quá 0.95
  if (baked[k]) return baked[k]; const [secs, loop, make] = BAKE[k], n = Math.round(secs * BAKE_RATE), x = loop ? BAKE_RATE / 10 | 0 : 0, f = make(), d = new Float32Array(n + x);
  for (let i = 0; i < n + x; i++) d[i] = f(i / BAKE_RATE); for (let i = 0; i < x; i++) d[i] = d[i] * i / x + d[n + i] * (1 - i / x); // nối đuôi vào đầu
  if (!loop) for (let i = 0; i < 110; i++) d[n - 1 - i] *= i / 110;
  let peak = 1e-6, loud = 1e-6; for (let i = 0; i < n; i += 661) { let s = 0; for (let j = i; j < i + 661 && j < n; j++) { s += d[j] * d[j]; peak = Math.max(peak, Math.abs(d[j])); } loud = Math.max(loud, Math.sqrt(s / 661)); }
  const v = Math.min(0.25 / loud, 0.95 / peak), b = audio.ac.createBuffer(1, n, BAKE_RATE), o = b.getChannelData(0); for (let i = 0; i < n; i++) o[i] = d[i] * v; return baked[k] = b;
}
function play(k, vol = 1, { rate = 1, delay = 0, kind = 's', at = 0, len = 0, bend = 0 } = {}) { // len: nốt ngân dài bằng tiếng lặp; bend: nhấn dây từ thấp hơn lên
  if (silent() || !room(kind)) return; const ac = audio.ac, b = sample(k), t = Math.max(ac.currentTime, at || ac.currentTime + delay), s = ac.createBufferSource(), a = ac.createGain(), end = t + (len ? len + 0.12 : b.duration / rate / (bend || 1));
  s.buffer = b; s.loop = !!BAKE[k][1]; s.playbackRate.setValueAtTime(rate * (bend || 1), t); if (bend) s.playbackRate.linearRampToValueAtTime(rate, t + 0.07);
  if (len) { a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + 0.04); a.gain.setTargetAtTime(0, t + Math.max(0.05, len - 0.04), 0.035); } else a.gain.setValueAtTime(vol, t);
  s.connect(a).connect(kind === 'm' ? audio.musicBus : audio.sfxBus); s.start(t); s.stop(end); track(s, [a], a, kind, end);
}
function bed(k, vol, hold, rate = 1) { // tiếng liền: mỗi lần gọi giữ thêm hold giây, ngừng gọi thì tắt dần
  if (silent()) return; const ac = audio.ac, t = ac.currentTime; let b = audio.beds[k];
  if (!b || b.end <= t + 0.02) { if (!room('s')) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = sample(k); s.loop = true; s.playbackRate.setValueAtTime(rate * (k === 'may' ? 0.6 : 1), t); g.gain.setValueAtTime(0, t); s.connect(g).connect(audio.sfxBus); s.start(t, k === 'keo' ? 0 : rnd() * s.buffer.duration); s.onended = () => { s.disconnect(); g.disconnect(); }; b = audio.beds[k] = { s, g }; }
  b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(vol, t, 0.04); b.g.gain.setTargetAtTime(0, t + hold, 0.07); b.s.playbackRate.setTargetAtTime(rate, t, 0.09); b.end = t + hold + 0.5; b.s.stop(b.end);
}

// ---- Tiếng thao tác và tiếng mừng ----------------------------------------------------------------
const doing = () => typeof cur !== 'undefined' && cur && cur.s ? cur.s : null, act = () => typeof scene !== 'undefined' && scene === 'play' && state.mode === 'nau' && doing() && order && order.r.steps[cur.i] ? order.r.steps[cur.i].a : ''; // không đọc s.a: vài thao tác dùng nó làm góc quay
const hitS = (k, vol, n) => play(k, vol, { rate: vary(n) });
const note = (k, semi, vol, delay = 0) => play(k, vol, { rate: 2 ** ((semi + songKey()) / 12), delay });
let cheer = 0;
const SFX = {
  thai: v => act() === 'trung' ? hitS('vo', 0.85 * v) : hitS('thai', 0.95 * v), gia: v => hitS('gia', 1.5 * v), got: v => hitS('got', 0.7 * v), bot: v => hitS('bot', 1.45 * v), danh: v => hitS('danh', 0.6 * v, 0.1), tron: v => hitS('tron', 0.7 * v, 0.1), khuay: v => hitS('khuay', 0.75 * v, 0.12),
  nuoc: v => { const a = act(); if (a === 'rot') return bed('suoi', 1.5 * v, 0.2, 0.75 + 0.75 * Math.min(1, doing().v || 0)); if (a === 'phin' || a === 'rua') bed('suoi', 0.4 * v, 0.25, 1); if (a !== 'phin' || rnd() < 0.5) hitS(rnd() < 0.5 ? 'nuoc' : 'nuoc2', 0.7 * v, 0.14); }, // rót: ly càng đầy tiếng càng cao
  tung: v => hitS('tung', 1.1 * v), cham: v => hitS('cham', 1.0 * v), vut: v => hitS('vut', 0.8 * v), rac: v => hitS('rac', 1.5 * v, 0.12), lac: v => hitS('lac', 0.9 * v, 0.1), ep: v => hitS('ep', 0.95 * v), nham: v => hitS('nham', 0.9 * v, 0.1),
  xeo: v => { if (v > 0.8) { hitS('xeoto', 0.8 * v); bed('dau', 0.5 * v, 0.5); } else bed('dau', 0.2 + 1.2 * v, 0.34); if (rnd() < 0.6) play('tach', 0.25 + 0.45 * rnd(), { rate: 0.6 + rnd() * 0.6, delay: rnd() * 0.18 }); },
  hoi: v => { if (v > 0.8) hitS('xi', 0.8 * v); bed('hoi', 0.1 + 0.55 * v, 0.8, 0.85 + 0.3 * v); }, may: v => bed('may', 0.5 + 0.4 * v, 0.2, act() === 'xay' ? 0.95 + 0.35 * (doing().v || 0) : 1.1),
  ding: v => { note('chuong', 24, 0.5 * v); note('chuong', 31, 0.32 * v, 0.07); },
  gioi: v => { const l = [[0, 4, 7, 12], [7, 4, 7, 12], [0, 7, 9, 12]][cheer++ % 3]; l.forEach((n, i) => note('go', n + 12, 0.62 * v, i * 0.085)); note('chuong', 24, 0.35 * v, 0.34); note('chuong', 16, 0.25 * v, 0.34); },
  vui: v => { [0, 4, 7, 4, 7, 12, 16].forEach((n, i) => note('go', n + 12, 0.62 * v, i * 0.105)); [0, 7, 12].forEach((n, i) => note('tranh', n, 0.45 * v, i * 0.21)); [12, 16, 19].forEach(n => note('chuong', n, 0.3 * v, 0.74)); note('bass', 0, 0.5 * v, 0.63); },
  sao: v => { const i = act() || !order ? 0 : Math.max(0, Math.min(2, Math.round((state.t - 3.2) / 0.35))), n = [12, 16, 19][i]; note('chuong', n + 12, 0.6 * v); note('chuong', n + 19, 0.25 * v, 0.06); note('go', n, 0.4 * v); },
  khach: v => { [12, 7].forEach((n, i) => note('chuong', n + 12, 0.42 * v, i * 0.2)); for (let i = 0; i < 4; i++) play('chan', 0.4 * v, { rate: vary(0.1), delay: 0.1 + i * 0.22 }); },               // chuông cửa, bước chân
  toi: v => { [0, 7, 12, 14, 19].forEach((n, i) => note('tranh', n, 0.55 * v, i * 0.1)); for (let i = 0; i < 4; i++) play('chan', 0.4 * v, { rate: vary(0.1), delay: 0.1 + i * 0.22 }); },                        // tới bếp của một nước khác
  mon: v => { note('chuong', 19, 0.55 * v); note('chuong', 19, 0.4 * v, 0.16); note('chuong', 24, 0.4 * v, 0.34); },                                                                                          // món dọn ra
  moi: v => { [[0, 0], [0, 0.13], [0, 0.26], [7, 0.4], [4, 0.66], [7, 0.8], [12, 0.94]].forEach(([n, d]) => { note('go', n + 12, 0.62 * v, d); note('dan', n, 0.45 * v, d); }); [12, 16, 19, 24].forEach((n, i) => note('chuong', n, 0.28 * v, 0.96 + i * 0.05)); }, // mở nước mới
  tich: v => hitS('tich', 0.6 * v, 0.02), kheu: v => hitS('k_' + guestKey(), tune.animalVol * v, 0.05),
};
const CHEERS = new Set(['gioi', 'vui', 'khach', 'toi', 'mon', 'moi']); // gọi lặp trong nháy mắt thì chỉ kêu một lần
const lastSfx = {};
function sfx(k, gap = 0, v = 1) { const f = Object.prototype.hasOwnProperty.call(SFX, k) && SFX[k], n = stepNow(), d = n - (lastSfx[k] ?? -999); if (!f || (gap && d < gap * 60) || (d < 12 && d >= 0 && CHEERS.has(k))) return; lastSfx[k] = n; if (!silent()) f(v); }
let partyGuest = 0;
function guestKey() { const l = typeof ANIMALS === 'undefined' ? [['gautruc']] : ANIMALS, i = scene === 'results' ? partyGuest : order ? order.who : 0, k = (l[i % l.length] || l[0])[0]; return BAKE['k_' + k] ? k : 'gautruc'; }

// ---- Nhạc nền: năm bản tự sáng tác và bản tiệc, mỗi bản 32 ô nhịp A B A' B' -----------------------------
// Giai điệu: mỗi ký tự là một nửa phách. Số là bậc trong thang âm, "-" là ngân, "." là nghỉ. ch: nốt trầm của từng ô (nửa cung tính từ chủ âm).
const PENT = [0, 2, 4, 7, 9], BAC = [0, 2, 5, 7, 9], MAJOR = [0, 2, 4, 5, 7, 9, 11], HIJAZ = [0, 1, 4, 5, 7, 8, 10], MIXO = [0, 2, 4, 5, 7, 9, 10];
const SONGS = {
  dna: { pulse: 17, bar: 8, scale: PENT, lead: ['tranh', 'sao', 'go', 'sao'], bend: 0.891, bass: 'r..f..r.', acc: '..a.b.a.', perc: { trong: 'x.....x.', moc: '..x.xx..', xoc: 'x.x.x.x.' },
    mel: ['3-453-1- 0-1-3--- 4-564-3- 1-3-1--- 3-453-5- 6-5-4-34 3-1-0-13 0---..34', '5-5-6-5- 4-3-4--- 3-4-5-4- 3-1-3--- 8-7-6-5- 6-5-4--- 3-4-3-1- 0-1-0---', '3-453-1- 0-103--- 4-564-6- 5-4-3--- 8-6-5-6- 5-4-3-4- 3-1-3-1- 0---....', '6-6-5-4- 5---4-3- 4-5-4-3- 1---3--- 5-6-8-6- 5-4-5--- 3-4-1-3- 0-----..'],
    ch: [[0, 0, 9, 7, 0, 2, 7, 0], [5, 2, 0, 7, 7, 9, 7, 0], [0, 0, 9, 7, 7, 0, 7, 0], [2, 0, 2, 7, 9, 0, 7, 0]] },
  da: { pulse: 19, bar: 8, scale: PENT, lead: ['dan', 'sao', 'tranh', 'sao'], bend: 0, bass: 'r...f...', acc: '.a.b.a.b', perc: { trong: 'x.......', moc: '....x..x', xoc: '..x...x.' },
    mel: ['2-3-4-32 1-2-0--- 3-4-5-43 2---1--- 2-3-4-5- 7-6-5-4- 3-2-1-21 0-----..', '7--67-5- 6-5-4--- 5--45-3- 4-3-2--- 1-2-3-4- 5-4-3-2- 1-3-2-1- 0---0-..', '2-3-4-3- 5---4-3- 4-5-6-54 3------- 7-6-7-5- 4-6-5-4- 3-4-3-1- 0-----..', '8-7-6-5- 7---6--- 6-5-4-3- 5---4--- 3-4-3-2- 1-2-4-3- 2-1-2-1- 0-------'],
    ch: [[0, 9, 5, 7, 0, 9, 7, 0], [9, 2, 5, 0, 7, 9, 7, 0], [0, 5, 2, 7, 9, 2, 7, 0], [0, 9, 2, 5, 0, 7, 7, 0]] },
  tna: { pulse: 15, bar: 8, scale: HIJAZ, lead: ['dan', 'sao', 'tranh', 'sao'], bend: 0.944, bass: 'r...r.f.', acc: '..a...b.', perc: { trong: 'x...x...', tek: '.xx..xx.', xoc: 'x.x.x.x.' },
    mel: ['0-234-32 3-212--- 4-567-65 4-5-4--- 7-6-5-4- 5-4-3-2- 3-21-2-1 0---0-..', '4-4-5-4- 3-4-2--- 5-5-6-5- 4-5-3--- 7-87-6-5 6-5-4--- 3-2-3-1- 0-4-0---', '0-234-54 3-2-3--- 4-567-87 6-5-4--- 7-7-6-56 5-4-3-4- 3-2-1-21 0-----..', '7-6-7-4- 5-4-5-2- 3-4-5-6- 7---4--- 9-87-8-6 7-5-4-3- 2-3-2-1- 0-------'],
    ch: [[0, 0, 0, 0, 5, 5, 10, 0], [0, 0, 5, 5, 0, 0, 10, 0], [0, 5, 0, 0, 5, 5, 10, 0], [0, 5, 5, 0, 0, 0, 10, 0]] },
  au: { pulse: 15, bar: 8, scale: MAJOR, triad: 1, lead: ['xep', 'go', 'xep', 'chuong'], bend: 0, bass: 'r...f...', acc: '..c...c.', perc: { trong: 'x...x...', tek: '..x...x.', xoc: 'x.xxx.xx' },
    mel: ['4-2-4-5- 4-3-2--- 3-1-3-4- 3-2-1--- 2-4-7-4- 5-6-5-3- 4-3-2-1- 0-2-0-..', '5-5-7-5- 4-4-2--- 3-3-5-3- 2-3-4--- 5-7-8-7- 7-6-5-4- 3-5-4-1- 0---0-..', '4-2-4-7- 8-7-4--- 6-4-6-8- 7-6-4--- 9-8-7-5- 7-5-4-2- 3-4-3-1- 0-4-0-..', '5-6-7-8- 9---7--- 8-7-6-5- 4---2--- 5-4-5-7- 4-2-4--- 3-4-6-8- 7-------'],
    ch: [[0, 0, 7, 7, 0, 5, 7, 0], [5, 0, 2, 0, 5, 9, 7, 0], [0, 0, 7, 0, 9, 0, 7, 0], [5, 0, 7, 0, 5, 0, 7, 0]] },
  diu: { pulse: 21, bar: 6, scale: MAJOR, triad: 1, calm: 1, lead: ['chuong', 'sao', 'chuong', 'sao'], bend: 0, bass: 'r.....', acc: '..a.b.', perc: {},
    mel: ['4---5- 4---2- 3---4- 2----- 2---4- 5---7- 6---4- 4-----', '5---4- 5---7- 4---2- 4----- 3---2- 3---5- 4-2-1- 0-----', '4-5-7- 4---2- 3-4-5- 2----- 2-4-7- 8---7- 6-5-4- 4-----', '7---5- 5-4-5- 4---7- 4----- 3-4-5- 4---3- 2---1- 0-----'],
    ch: [[0, 0, 7, 0, 9, 5, 7, 7], [5, 5, 0, 0, 2, 2, 7, 0], [0, 0, 7, 0, 9, 5, 7, 7], [5, 5, 0, 0, 2, 2, 7, 0]] },
  tiec: { pulse: 13, bar: 8, scale: MAJOR, triad: 1, lead: ['go', 'xep', 'tranh', 'chuong'], bend: 0, bass: 'r.f.r.f.', acc: '..c...cc', perc: { trong: 'x...x...', tek: '..x..xx.', xoc: 'x.x.x.x.', moc: '......x.' },
    mel: ['0-2-4-2- 5-4-2--- 3-5-7-5- 6-5-4--- 7-7-5-7- 8-7-4--- 5-4-3-1- 0-4-7-..', '7--67-9- 8-7-5--- 6--56-8- 7-6-4--- 5--45-7- 4-5-7-4- 3-4-3-1- 0-0-0-..', '0-2-4-7- 5-7-4--- 3-5-7-8- 6-8-4--- 9-8-7-5- 7-5-4-2- 3-1-3-4- 2-1-0-..', '9--89-7- 8-5-7--- 8--78-6- 7-4-5--- 7--57-8- 9-7-4--- 3-4-6-8- 7-4-7-..'],
    ch: [[0, 0, 5, 7, 5, 0, 7, 0], [0, 5, 7, 0, 5, 0, 7, 0], [0, 0, 5, 7, 9, 0, 7, 0], [0, 5, 7, 9, 5, 0, 7, 0]] },
};
for (const k in SONGS) SONGS[k].mel = SONGS[k].mel.map(s => s.split(' '));
const LEAD_VOL = { tranh: 0.62, dan: 0.7, go: 0.6, chuong: 0.42, sao: 0.3, xep: 0.26 }, PERC_VOL = { trong: 0.5, tek: 0.24, moc: 0.2, xoc: 0.12 }, KEYS = [0, 2, -2, 3, 1, -3, 4]; // mỗi nước một giọng cao thấp
const land = () => { const n = scene === 'play' && order && order.r ? order.r.c : typeof save === 'undefined' ? 0 : save.at; return n || 0; };
const songKey = () => typeof scene === 'undefined' || (scene !== 'play' && scene !== 'pause' && scene !== 'title') ? 0 : KEYS[land() % 7];
function songFor() { if (scene === 'map' || scene === 'book' || scene === 'parents') return 'diu'; if (scene === 'results') return 'tiec'; const c = land(); return c < 7 ? 'dna' : c < 10 ? 'da' : c < 15 ? 'tna' : 'au'; } // Thổ Nhĩ Kỳ (14) chơi nhạc Tây Á
const scaleFor = (k, s) => k === 'dna' && land() === 0 ? BAC : k === 'tna' && land() < 12 ? MIXO : s.scale; // Việt Nam điệu Bắc; Ấn Độ, Uzbekistan thang sáng hơn
const song = { k: '', wait: 0, at: 0, spot: {} };
function pulse(k, s, t) { // một nửa phách của bản nhạc
  const i = song.spot[k] || 0, n = Math.floor(i / s.bar) % 32, p = i % s.bar, part = n >> 3, b = n % 8, len = s.pulse / 60, sc = scaleFor(k, s), key = songKey(), happy = k === 'tiec' || (scene === 'play' && state.mode === 'an' && state.t > 3);
  song.spot[k] = (i + 1) % (32 * s.bar); if (p === 0) song.key = key;
  const put = (inst, semi, vol, o = {}) => play(inst, vol * vary(0.08), { rate: 2 ** ((semi + song.key) / 12), at: t, kind: 'm', ...o }), deg = d => sc[(d + sc.length * 2) % sc.length] + 12 * Math.floor(d / sc.length);
  const line = s.mel[part][b], c = line[p], root = s.ch[part][b], low = root > 7 ? root - 12 : root;
  if (c >= '0' && c <= '9') {
    let h = 1; while (line[p + h] === '-') h++; const inst = s.lead[part], long = BAKE[inst][1] ? h * len : 0, d = +c, up = inst === 'go' || inst === 'chuong' ? 12 : 0, vol = LEAD_VOL[inst] * (p === 0 ? 1.1 : 0.95);
    put(inst, deg(d) + up, vol, { len: long, bend: s.bend && !long && h > 1 && inst !== 'go' && rnd() < 0.35 ? s.bend : 0 });
    if (part > 1 && h > 1 && d > 1) put(s.triad ? 'dan' : 'go', deg(d - 2), 0.24); // bè hai ở A' và B'
    if (happy && h > 1) put('chuong', deg(d) + 12, 0.16);
  }
  const bs = s.bass[p]; if (bs === 'r' || bs === 'f') put('bass', low + (bs === 'f' ? (low > 2 ? -5 : 7) : 0) + 12, s.calm ? 0.36 : 0.5);
  const third = [2, 4, 9].includes(root) ? 3 : 4, a = s.acc[p], av = s.calm ? 0.24 : 0.2; if (a === 'a') put('dan', low + (s.triad ? third : 7), av); else if (a === 'b') put('dan', low + (s.triad ? 7 : 12), av); else if (a === 'c') { put('dan', low + third, av); put('dan', low + 7, av); }
  for (const q in s.perc) if (s.perc[q][p] === 'x' && (q === 'trong' || part > 0 || happy || (q !== 'xoc' && b > 3))) play(q, PERC_VOL[q] * vary(0.15) * (happy ? 1.25 : 1), { rate: vary(0.03), at: t, kind: 'm' });
  if (b === 7 && p >= s.bar - 3 && s.perc.trong) play(s.perc.tek ? 'tek' : 'moc', 0.2 + (p - s.bar + 3) * 0.05, { rate: 0.8 + (s.bar - p) * 0.1, at: t, kind: 'm' }); // câu báo hết đoạn
}

// ---- Nghe ngóng trò chơi mỗi bước 1/60 giây: khách tới, dọn món, nước mới, tiệc, nồi sôi ----------------------
const seen = { order: null, t: -1, mode: '', c: -1, scene: '', due: 0 };
function watch() {
  if (typeof scene === 'undefined' || typeof state === 'undefined' || !state) return; const t = state.t, moved = t !== seen.t, past = x => moved && t >= x && seen.t < x;
  if (scene === 'play' && order) {
    if (order !== seen.order) { const c = order.r.c, far = seen.c >= 0 && c !== seen.c; if (state.mode === 'goi') { if (t < 0.5) { sfx(far ? 'toi' : 'khach'); seen.due = stepNow() + 57; } else seen.due = stepNow() + 6; } seen.order = order; seen.c = c; } // khách bước vào xong thì cất tiếng chào
    if (seen.due && stepNow() >= seen.due) { seen.due = 0; if (state.mode === 'goi') sfx('kheu', 0.5); }
    if (state.mode === 'an') { if (seen.mode !== 'an') sfx('mon'); else { if (past(4.4)) sfx('kheu'); if (past(5.1) && order.open > 0) sfx('moi'); } }
    const s = doing(), a = act(), n = stepNow(); if (state.mode === 'nau' && s && !s.done) { if (n % 12 === 0 && a === 'khuay') bed('soi', tune.ambientVol, 0.4, s.luoc ? 1.15 : 1); if (n % 12 === 0 && a === 'hap') bed('soi', tune.ambientVol * 0.8, 0.4, 0.9); if (a === 'lo' && s.ph && !s.open && n % 30 === 0) play('tich', tune.ambientVol, { rate: n % 60 ? 0.85 : 1 }); }
    seen.mode = state.mode;
  }
  if (scene === 'results') { if (seen.scene !== 'results') { partyGuest = 0; seen.next = stepNow() + 80; } else if (stepNow() >= seen.next) { sfx('kheu', 0, 0.8); partyGuest++; seen.next = stepNow() + (partyGuest < 10 ? 42 : 200); } } // tiệc: lần lượt mười bạn
  seen.t = t; seen.scene = scene;
}
let talking = false;
function mix() { // nhạc nhường chỗ cho lời đọc và cho lúc nấu
  if (stepNow() % 6 === 0) talking = !!(window.speechSynthesis && speechSynthesis.speaking); const t = audio.ac.currentTime;
  const m = tune.musicVolume * tune.musicGain * (talking ? tune.duckSay : scene === 'pause' ? tune.duckPause : scene === 'play' && state.mode === 'nau' ? tune.duckCook : 1), s = tune.sfxGain * (talking ? tune.duckSaySfx : 1);
  if (m !== audio.duckM) { audio.duckM = m; audio.musicBus.gain.setTargetAtTime(m, t, 0.12); } if (s !== audio.duckS) { audio.duckS = s; audio.sfxBus.gain.setTargetAtTime(s, t, 0.08); }
}
const larder = Object.keys(BAKE);
function music() { // gọi mỗi bước: nhạc chạy theo bước của trò chơi, không dùng hẹn giờ
  watch(); if (silent() || typeof scene === 'undefined') return; mix(); if (larder.length && stepNow() % 3 === 0) sample(larder.shift()); // dựng tiếng dần, mỗi lần một tiếng, để không khựng hình
  if (!tune.musicVolume) return; const k = songFor(), s = SONGS[k];
  if (k !== song.k) { if (song.k) hush('m'); song.k = k; song.wait = 18; song.at = 0; song.spot[k] = Math.floor((song.spot[k] || 0) / (8 * s.bar)) * 8 * s.bar; } // đổi bản: quay về đầu đoạn đang dở
  if (--song.wait > 0) return; song.wait = s.pulse; const now = audio.ac.currentTime; song.at += s.pulse / 60; if (song.at < now + 0.01 || song.at > now + 0.15) song.at = now + 0.06; pulse(k, s, song.at); // nhịp đều dù khung hình giật
}
function say(s) { // chỉ đọc khi máy có giọng tiếng Việt
  if (!save.voice || muted || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return; const v = speechSynthesis.getVoices().find(v => /^vi/i.test(v.lang)); if (!v) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.voice = v; u.lang = v.lang; u.rate = 0.92; u.pitch = 1.15; speechSynthesis.speak(u);
}
return { startAudio, setMuted, tone, hiss, SFX, sfx, music, say };
})();
