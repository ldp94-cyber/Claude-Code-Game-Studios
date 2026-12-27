// PROTOTYPE - NOT FOR PRODUCTION
// Hiệu ứng: hạt, tia sáng, khói mềm, lửa, vệt ngón tay, chuyển cảnh. Chỉ để nhìn:
// dùng bộ ngẫu nhiên riêng (vr) nên không đổi luật chơi, và tự giảm bớt khi máy chậm.
'use strict';
let fxT = 0, fxAuto = 1, parts = [], shk = 0, zoom = 0, wipe = null, vet = [];
const vr = rnd(20261227), V = (a, b) => a + vr() * (b - a);
const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; // máy đặt giảm chuyển động
const FXL = () => tune.fxLevel * fxAuto * (calm ? 0.35 : 1);

// ---- Khối sáng và khói mềm: vẽ sẵn thành ảnh nhỏ ---------------------------------------------
const glowOf = memo(c => { const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64), [r, v, b] = hex(c); q.addColorStop(0, `rgba(${r},${v},${b},1)`); q.addColorStop(0.22, `rgba(${r},${v},${b},.6)`); q.addColorStop(0.55, `rgba(${r},${v},${b},.16)`); q.addColorStop(1, `rgba(${r},${v},${b},0)`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return s; });
function glow(x, y, r, c = '#fff2b0', a = 1) { if (a <= 0) return; const k = g.globalAlpha; g.globalAlpha = k * Math.min(1, a); g.drawImage(glowOf(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = k; }
const cloudOf = memo(c => { const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), r = rnd(5), [a, b, d] = hex(c); for (let i = 0; i < 16; i++) { const w = i * 2.4, q = Math.sqrt(i / 16) * 32, u = 64 + Math.cos(w) * q, v = 64 + Math.sin(w) * q, m = 18 + r() * 12, z = x.createRadialGradient(u, v, 0, u, v, m); z.addColorStop(0, `rgba(${a},${b},${d},.34)`); z.addColorStop(1, `rgba(${a},${b},${d},0)`); x.fillStyle = z; x.fillRect(0, 0, 128, 128); } return s; });
function smoke(x, y, r, a, rot = 0, c = '#ffffff') { if (a <= 0) return; const k = g.globalAlpha, w = r * (1.3 + 0.12 * Math.sin(rot * 2)); g.globalAlpha = k * Math.min(1, a); g.drawImage(cloudOf(c), x - w, y - w, w * 2, w * 2); g.globalAlpha = k; }
function steam(x, y, w, t, a = 0.5) { // hơi nóng: khói mềm bốc lên, kèm vài sợi uốn lượn
  const n = FXL() > 0.7 ? 6 : 3; for (let i = 0; i < n; i++) { const u = (t * 0.3 + i / n) % 1; smoke(x + ((i * 5) % 7 / 3 - 1) * w * 0.4 + Math.sin(t * 1.7 + i * 2 + u * 3) * 18, y - u * 175, 22 + u * 44, a * 1.25 * (1 - u) * Math.min(1, u * 5), i + t * 0.3); }
  if (FXL() > 0.5) for (let i = -1; i < 2; i++) { const u = (t * 0.42 + i * 0.37 + 1) % 1; g.save(); g.globalAlpha *= a * 0.85 * Math.sin(u * Math.PI); g.beginPath(); for (let k = 0; k <= 10; k++) g.lineTo(x + i * w * 0.27 + Math.sin(k * 0.75 + t * 2.4 + i) * (5 + k * 1.3), y + 6 - u * 90 - k * 9); g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); g.restore(); }
}
function fire(x, y, w, t, h, n = 9) { // lửa ba lớp: đỏ cam, vàng, lõi sáng; quầng sáng hắt ra xung quanh
  g.save(); g.globalCompositeOperation = 'lighter'; const fl = 0.8 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17); g.globalAlpha *= 0.5 * fl; g.drawImage(glowOf('#ff8a2a'), x - w * 0.85, y - h * 2.6, w * 1.7, h * 4.2); g.restore();
  for (const [k, c0, c1, wk, sp] of [[1, '#ff5a24', '#ffa52e', 1, 8], [0.72, '#ff9a24', '#ffd23e', 0.94, 10], [0.42, '#ffe25a', '#fffbe0', 0.86, 13]]) {
    const W2 = w * wk, d = W2 / n; g.beginPath(); g.moveTo(x - W2 / 2, y);
    for (let i = 0; i < n; i++) { const u = x - W2 / 2 + i * d, v = h * k * (0.86 + 0.3 * Math.sin(t * sp + i * 2.1) + 0.14 * Math.sin(t * 19 + i * 5)), q = Math.sin(t * 7 + i * 1.7) * d * 0.24; g.quadraticCurveTo(u - d * 0.1, y - v * 0.6, u + d / 2 + q, y - v); g.quadraticCurveTo(u + d * 1.1, y - v * 0.6, u + d, y - (i === n - 1 ? 0 : v * 0.24)); }
    g.closePath(); const q = g.createLinearGradient(0, y - h * k * 1.15, 0, y); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); if (k === 1) { g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = '#b83a1a'; g.stroke(); }
  }
}
const raysOf = memo(key => { // chùm tia vẽ sẵn cỡ nhỏ rồi phóng lên: nhẹ máy, mép tia lại mềm
  const [c, m] = key.split('|'), n = +m, s = document.createElement('canvas'); s.width = s.height = 320; const x = s.getContext('2d'); x.translate(160, 160); const q = x.createRadialGradient(0, 0, 8, 0, 0, 160), [u, v, b] = hex(c); q.addColorStop(0, `rgba(${u},${v},${b},1)`); q.addColorStop(0.5, `rgba(${u},${v},${b},.5)`); q.addColorStop(1, `rgba(${u},${v},${b},0)`); x.fillStyle = q; x.beginPath();
  for (let i = 0; i < n; i++) { const w = i * TAU / n, d = Math.PI / n * (i % 2 ? 0.62 : 0.4); x.moveTo(0, 0); x.lineTo(Math.cos(w - d) * 160, Math.sin(w - d) * 160); x.lineTo(Math.cos(w + d) * 160, Math.sin(w + d) * 160); } x.fill(); return s; });
function rays(x, y, r, a, c, k = 0.5, n = 12) { if (r < 1 || FXL() < 0.3 && !calm) return; g.save(); g.globalAlpha *= k; g.translate(x, y); g.rotate(a); g.drawImage(raysOf(c + '|' + n), -r, -r, r * 2, r * 2); g.restore(); }
function lap(x, y, r, c = '#ffffff', rot = 0) { // tia lấp lánh bốn cánh
  glow(x, y, r * 1.5, c === '#ffffff' ? '#fff0a0' : c, 0.7); g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2; g.lineTo(Math.cos(w) * r, Math.sin(w) * r); g.quadraticCurveTo(0, 0, Math.cos(w + Math.PI / 2) * r, Math.sin(w + Math.PI / 2) * r); } g.fill(); g.restore();
}

// ---- Hạt ------------------------------------------------------------------------------------------
const shake = n => { shk = Math.max(shk, calm ? 0 : n * tune.shakeAmount); };
const punch = n => { zoom = Math.max(zoom, calm ? 0 : n * tune.shakeAmount); };
function hat(p) { p.L = p.l; p.r = p.r ?? 0; p.vx = p.vx ?? 0; p.vy = p.vy ?? 0; parts.push(p); return p; }
const many = n => Math.max(1, Math.round(n * Math.max(0.25, FXL())));
const ring = (x, y, r, c = '#ffffff', flat = 0.42, l = 0.5, w = 9) => hat({ x, y, k: 'vong', r1: r, c, flat, l, w, f: 1 });
const twinkle = (x, y, r = 12, l = 0.55, c) => hat({ x, y, k: 'lap', s: r, l, c, r: V(0, 1.5), vy: -20, f: 1 });
const juice = (x, y, c, n, v = 300) => { for (let i = 0; i < many(n); i++) { const a = V(-Math.PI, 0) * 0.86 - 0.2, q = V(0.35, 1) * v; hat({ x: x + V(-14, 14), y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 60, k: 'giot', c, s: V(4, 9), l: V(0.5, 0.85) }); } };
function burst(x, y, k) {
  if (k === 'lua') { ring(x, y, 190, '#ffe27a', 0.8, 0.55, 14); hat({ x, y, k: 'chop', c: '#fff0a0', s: 210, l: 0.3, f: 1 }); for (let i = 0; i < many(16); i++) { const a = i / 16 * TAU + V(-0.2, 0.2), v = V(190, 460); hat({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, k: i % 3 ? 'sao5' : 'lap', c: ['#ffcb2e', '#ff9a3a', '#ff7aa0', '#7ad0f0'][i % 4], s: i % 3 ? V(7, 14) : V(12, 20), l: V(0.6, 1.05), d: 1.6, r: V(0, 6), w: V(-6, 6) }); } return; }
  if (k === 'tim') { for (let i = 0; i < many(11); i++) hat({ x: x + V(-130, 130), y: y + V(-10, 50), vx: V(-40, 40), vy: V(-250, -110), k: 'tim', c: ['#ff5c7a', '#ff8fb0', '#ffb04a'][i % 3], s: V(0.55, 1.15), l: V(0.9, 1.5), f: 1, w: V(2, 5), r: V(0, 6) }); return; }
  if (k === 'nuoc') { ring(x, y, 80, '#e2f9ff', 0.4, 0.5); ring(x, y, 46, '#ffffff', 0.4, 0.36, 6); juice(x, y, '#7fd6f2', 15, 420); for (let i = 0; i < many(4); i++) twinkle(x + V(-46, 46), y + V(-46, 24), V(9, 16)); return; }
  if (k === 'bot' || k === 'hoi') { const b = k === 'bot' ? '#fff3dc' : '#ffffff'; for (let i = 0; i < many(9); i++) { const a = V(0, TAU), v = V(40, 190); hat({ x: x + V(-20, 20), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - (k === 'hoi' ? 150 : 45), k: 'khoi', c: b, s: V(22, 46), l: V(0.6, 1.15), f: 1, d: 2.2, r: V(0, 6), w: V(-1, 1) }); } if (k === 'bot') for (let i = 0; i < many(12); i++) hat({ x, y, vx: V(-230, 230), vy: V(-270, -50), k: 'cham', c: '#fffaf0', s: V(2, 4.5), l: V(0.5, 0.9) }); else ring(x, y, 210, '#ffffff', 0.3, 0.5); return; }
  const i = ING[k] || GIA[k], c = i ? i.a : '#ffcb2e'; ring(x, y, 95, light(c, 0.55), 0.5, 0.36, 8); juice(x, y, light(c, 0.12), 10, 330); if (i) for (let q = 0; q < many(9); q++) { const a = V(-Math.PI, 0.3), v = V(150, 390); hat({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, k, s: V(0.5, 1), l: V(0.6, 1), r: V(0, 6), w: V(-9, 9) }); } twinkle(x + V(-30, 30), y - 24, 17, 0.4);
}
const bubble = (x, y) => { hat({ x: x + V(-28, 28), y, vx: V(-26, 26), vy: V(-130, -60), k: 'bong', s: V(6, 19), l: V(0.8, 1.6), f: 1, w: V(2, 5), r: V(0, 6) }); if (vr() < 0.4 * FXL()) hat({ x: x + V(-30, 30), y, vx: V(-190, 190), vy: V(-250, -70), k: 'giot', c: '#8fdcf4', s: V(3, 6), l: 0.6 }); };
const drop = (x, y, c) => { juice(x, y, c, 4, 270); if (vr() < 0.5) ring(x, y, V(24, 46), light(c, 0.5), 0.34, 0.42, 4); };
const puff = (x, y) => { for (let i = 0; i < many(12); i++) hat({ x: x + V(-20, 20), y: y + V(-6, 6), vx: V(-250, 250), vy: V(-120, -20), k: 'khoi', c: '#fff3dc', s: V(18, 40), l: V(0.5, 0.95), f: 1, d: 2.6, r: V(0, 6), w: V(-1, 1) }); };
const confetti = n => { for (let i = 0; i < many(n * 1.5); i++) hat({ x: V(0, W), y: V(-260, -20), vx: V(-60, 60), vy: V(110, 240), k: i % 6 === 0 ? 'ruy' : 'giay', c: ['#ff5c7a', '#ffcb2e', '#5fc0f0', '#7ad06a', '#b48af0', '#ff9a3a'][i % 6 === 0 ? (i / 6 | 0) % 6 : i % 6], s: V(0.7, 1.4), l: V(3, 4.6), r: V(0, 6), w: V(4, 10), f: 1 }); };
const cannon = (x, y, d) => { for (let i = 0; i < many(30); i++) { const a = -Math.PI / 2 + d * V(0.1, 0.75), v = V(520, 1150); hat({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: i % 5 ? 'giay' : 'ruy', c: ['#ff5c7a', '#ffcb2e', '#5fc0f0', '#7ad06a', '#b48af0', '#ff9a3a'][i % 6], s: V(0.7, 1.5), l: V(1.8, 3), r: V(0, 6), w: V(5, 12), d: 1.5, gr: 430 }); } };
const ember = (x, y, w) => hat({ x: x + V(-w, w), y, vx: V(-30, 30), vy: V(-250, -110), k: 'tan', c: vr() < 0.5 ? '#ffb03a' : '#ff7a2a', s: V(3, 7), l: V(0.6, 1.3), f: 1, w: V(3, 7), r: V(0, 6) });

function stepFx() {
  fxT += STEP; shk = Math.max(0, shk - STEP * 40); zoom = Math.max(0, zoom - STEP * 0.16);
  for (const p of parts) { p.x += p.vx * STEP; p.y += p.vy * STEP; if (p.d) { const q = 1 - p.d * STEP; p.vx *= q; p.vy *= q; } if (!p.f) p.vy += (p.gr || 700) * STEP; p.l -= STEP; }
  parts = parts.filter(p => p.l > 0 && p.y < H + 60).slice(-Math.round(tune.fxParticles * Math.max(0.3, FXL())));
  if (P.down && !P.key) { const q = vet[0]; if (!q || Math.hypot(q.x - P.x, q.y - P.y) > 3 || q.t < 0.12) vet.unshift({ x: P.x, y: P.y, t: 0.3 }); if (P.just) ring(P.x, P.y, 46, '#ffffff', 1, 0.34, 6); if (steps % 5 === 0 && Math.hypot(P.x - P.px, P.y - P.py) > 5) twinkle(P.x + V(-18, 18), P.y + V(-18, 18), V(7, 13), 0.45); }
  for (const q of vet) q.t -= STEP; vet = vet.filter(q => q.t > 0).slice(0, 22);
  if (wipe && (wipe.t += STEP) > tune.wipeTime) wipe = null;
}
function drawParts() {
  if (vet.length > 2 && FXL() > 0.3) { g.save(); g.lineCap = 'round'; for (const [w, c, a] of [[20, '#fff0a0', 0.3], [9, '#ffffff', 0.75]]) for (let i = 1; i < vet.length; i++) { const p = vet[i - 1], q = vet[i], u = q.t / 0.3; g.globalAlpha = a * u; g.lineWidth = w * u + 1; g.strokeStyle = c; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.restore(); }
  for (const p of parts) {
    const u = 1 - p.l / p.L, a = Math.min(1, p.l * 3.4), k = p.k; g.globalAlpha = a;
    if (k === 'vong') { const e = 1 - (1 - u) ** 3; g.globalAlpha = 1 - u; g.beginPath(); g.ellipse(p.x, p.y, Math.max(1, p.r1 * e), Math.max(1, p.r1 * e * p.flat), 0, 0, TAU); g.lineWidth = Math.max(0.5, p.w * (1 - u)); g.strokeStyle = p.c; g.stroke(); }
    else if (k === 'chop') { g.globalAlpha = 1; glow(p.x, p.y, p.s * (0.6 + u * 0.7), p.c, 1 - u); }
    else if (k === 'lap') { g.globalAlpha = 1; lap(p.x, p.y, p.s * Math.sin(Math.min(1, u * 1.05) * Math.PI), p.c || '#ffffff', p.r + u); }
    else if (k === 'sao5') { if (FXL() > 0.6) glow(p.x, p.y, p.s * 2, p.c, 0.55); at(p.x, p.y, 1, p.r + p.w * u, () => star(0, 0, p.s, p.c, 2)); }
    else if (k === 'giot') { const v = Math.hypot(p.vx, p.vy), s = p.s * (1 - u * 0.35), q = Math.min(1.9, 1 + v / 420); at(p.x, p.y, 1, Math.atan2(p.vy, p.vx), () => { E(0, 0, s * q, s / Math.sqrt(q), p.c, 2); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-s * 0.2, -s * 0.28, s * 0.36, s * 0.16, 0, 0, TAU); g.fill(); }); }
    else if (k === 'cham') { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); }
    else if (k === 'khoi') { g.globalAlpha = 1; smoke(p.x, p.y, p.s * (0.7 + u * 1.1), (1 - u) * Math.min(1, u * 9) * (p.a || 1), p.r + p.w * u, p.c); }
    else if (k === 'tan') { g.globalAlpha = 1; const x = p.x + Math.sin(fxT * p.w + p.r) * 9; glow(x, p.y, p.s * 3, p.c, a); g.globalAlpha = a; g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(x, p.y, p.s * 0.45 * (1 - u * 0.5), 0, TAU); g.fill(); }
    else if (k === 'bong') { const x = p.x + Math.sin(fxT * p.w + p.r) * 7, s = p.s * Math.min(1, u * 6); g.globalAlpha = Math.min(1, p.l * 9); g.fillStyle = 'rgba(214,246,255,.34)'; g.beginPath(); g.arc(x, p.y, s, 0, TAU); g.fill(); g.lineWidth = 2.2; for (const [c, q] of [['#8fd4f0', 0], ['#ffb8dc', 2.1], ['#fff3a8', 4.2]]) { g.strokeStyle = c; g.beginPath(); g.arc(x, p.y, s, q + p.r, q + p.r + 2.1); g.stroke(); } g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - s * 0.36, p.y - s * 0.4, s * 0.26, s * 0.16, -0.7, 0, TAU); g.fill(); }
    else if (k === 'giay') { const f = Math.cos(fxT * p.w + p.r); at(p.x + Math.sin(fxT * 2 + p.r) * 14, p.y, p.s, p.r + fxT * 1.3, () => { g.scale(1, Math.abs(f) + 0.08); g.fillStyle = f > 0 ? p.c : shadeOf(p.c); g.fillRect(-9, -6, 18, 12); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-9, -6, 18, 4); }); }
    else if (k === 'ruy') { g.lineCap = 'round'; for (const [w, c] of [[7, shadeOf(p.c)], [4, p.c]]) { g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(p.x + Math.sin(i * 1.2 + fxT * p.w * 0.7) * 8 * p.s, p.y - i * 6 * p.s); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }
    else if (k === 'tim') { at(p.x + Math.sin(fxT * p.w + p.r) * 12, p.y, p.s * Math.min(1, u * 8), Math.sin(fxT * p.w + p.r) * 0.25, () => { heart(0, 0, 1, p.c); shine(-9, -11, 5, 3); }); }
    else piece(k, p.x, p.y, p.s || 0.8, p.r + (p.w || 5) * u);
  }
  g.globalAlpha = 1;
}

// ---- Hiệu ứng riêng của từng thao tác, chạy trong lúc nấu ------------------------------------------
const TIA = {
  rua(m, s) { if (m && steps % 3 === 0) bubble(P.x, P.y); if (steps % 7 === 0) hat({ x: CX + V(-26, 26), y: 366, vx: V(-130, 130), vy: V(-130, -40), k: 'giot', c: '#a8e6f8', s: V(3, 6), l: 0.5 }); if (steps % 34 === 0) twinkle(CX + V(-250, 250), CY + V(-60, 90), V(9, 17)); },
  thai(m, s) { if (m && steps % 9 === 0) twinkle(P.x + 20, P.y - V(30, 130), V(7, 12), 0.3); },
  danh(m, s) { const c = s.tron ? '#8fd08a' : light(batter(r0()), 0.3); if (m && steps % 6 === 0) juice(P.x, CY + 20, c, 2, 260); if (m && steps % 14 === 0) ring(P.x, CY + 36, 70, light(c, 0.4), 0.3, 0.4, 5); },
  nhao(m) { if (P.down && steps % 5 === 0) hat({ x: P.x + V(-50, 50), y: P.y, vx: V(-60, 60), vy: V(-90, -20), k: 'khoi', c: '#fff3dc', s: V(12, 24), l: 0.7, f: 1, w: 1, a: 0.8 }); },
  can(m) { TIA.nhao(m); }, nan(m) { if (P.down && steps % 8 === 0) twinkle(P.x + V(-90, 90), P.y + V(-70, 50), V(7, 13)); }, cuon(m) { if (m && steps % 6 === 0) twinkle(P.x + V(-120, 120), P.y, V(7, 13)); },
  tha(m, s) { if (s.g && steps % 5 === 0) twinkle(P.x + V(-46, 46), P.y + V(-40, 40), V(7, 13), 0.4); if (/noi|chao/.test(s.noi) && steps % 8 === 0) ember(CX, CY + 176, 190); },
  khuay(m, s) { if (steps % 7 === 0) ember(CX, CY + 176, 200); const c = s.luoc ? '#fff6d8' : light(tint(r0()), 0.3); if (m && steps % 7 === 0) juice(CX + clamp(P.x - CX, -150, 150), CY - 10, c, 1, 260); if (steps % 13 === 0) hat({ x: CX + V(-130, 130), y: CY - 12, vy: -34, k: 'bong', s: V(5, 12), l: 0.6, f: 1, w: 3 }); },
  xao(m, s) { if (steps % 4 === 0) ember(CX, CY + 196, 180); if (s.air && steps % 2 === 0) { hat({ x: CX + V(-170, 170), y: CY + V(-160, 30), vx: V(-60, 60), vy: V(-160, 20), k: 'tan', c: '#ffc24a', s: V(3, 7), l: 0.5 }); if (steps % 6 === 0) twinkle(CX + V(-170, 170), CY - V(20, 200), V(8, 16), 0.4); } },
  chien() { if (steps % 3 === 0) hat({ x: CX + V(-220, 220), y: CY + V(-30, 90), vx: V(-90, 90), vy: V(-300, -120), k: 'giot', c: '#ffd24a', s: V(2, 4.5), l: V(0.3, 0.6) }); if (steps % 11 === 0) ring(CX + V(-210, 210), CY + V(-20, 90), V(12, 26), '#fff3c0', 0.5, 0.4, 3); },
  hap(m, s) { if (steps % 5 === 0) { const d = vr() < 0.5 ? -1 : 1; hat({ x: CX + d * 224, y: CY + 26, vx: d * V(50, 170), vy: V(-110, -20), k: 'khoi', c: '#ffffff', s: V(16, 32), l: V(0.5, 1), f: 1, d: 1.6, w: 1, a: 0.4 + s.v }); } },
  nuong(m, s) { if (vr() < 0.25 + s.h * 0.75) ember(CX, CY + 20, 280); if (m && steps % 5 === 0) hat({ x: CX + V(-260, 260), y: CY + 10, vx: V(-170, 170), vy: V(-60, 0), k: 'khoi', c: '#efe6de', s: V(16, 30), l: 0.6, f: 1, w: 1, a: 0.7 }); if (steps % 9 === 0) hat({ x: CX + V(-200, 200), y: CY - 50, vx: V(-50, 50), vy: V(-200, -90), k: 'giot', c: '#ffc24a', s: V(2, 4), l: 0.4 }); },
  lo(m, s) { if (s.ph && steps % 6 === 0) ember(CX - 110, CY + 110, 240); if (!s.ph && m && steps % 6 === 0) twinkle(s.kx + V(-70, 70), s.ky + V(-70, 70), V(8, 14), 0.4); },
  rac(m, s) { if (P.down && steps % 3 === 0) hat({ x: P.x + V(-24, 24), y: P.y + 30, vx: V(-30, 30), vy: V(20, 80), k: vr() < 0.3 ? 'lap' : 'cham', c: light(ING[s.k].a, 0.25), s: vr() < 0.3 ? 9 : V(2.5, 5), l: 0.6 }); },
  rot(m, s) { if (s.pour > 0.4 && steps % 10 === 0) hat({ x: CX - 32 + V(-34, 34), y: CY + 60, vy: -50, k: 'bong', s: V(4, 10), l: 0.6, f: 1, w: 3 }); },
  lac(m, s) { const c = liquid(r0()); if (m && steps % 4 === 0) { hat({ x: CX + V(-90, 90), y: s.y - 150, vx: V(-190, 190), vy: V(-190, -20), k: vr() < 0.5 ? 'giot' : 'lap', c: light(c, 0.2), s: V(4, 9), l: 0.5 }); } if (m && steps % 8 === 0) for (const d of [-1, 1]) hat({ x: CX + d * 130, y: s.y + 60, vx: d * 150, vy: -30, k: 'khoi', c: '#ffffff', s: 20, l: 0.4, f: 1, w: 1, a: 0.7 }); },
  ep(m, s) { if (s.y > 0.4 && steps % 4 === 0) juice(CX - 30, CY + 20, LIQ[s.k] || ING[s.k].a, 2, 330); },
  xay(m, s) { if (s.on > 0.3 && steps % 4 === 0) { const c = r0().kind === 'uong' ? liquid(r0()) : mainColor(r0()); juice(CX, CY - 60, light(c, 0.2), 1, 200); hat({ x: CX + V(-70, 70), y: CY + V(-60, 50), vy: V(-90, -30), k: 'bong', s: V(4, 9), l: 0.45, f: 1, w: 4 }); } },
  pha(m, s) { if (m && P.y > CY - 90 && steps % 7 === 0) { ring(CX, CY - 36, 120, '#ffffff', 0.18, 0.6, 5); juice(CX, CY - 40, liquid(r0()), 1, 200); } },
  phin(m) { if (P.down && steps % 5 === 0) hat({ x: CX + V(-70, 70), y: CY - 110, vx: V(-20, 20), vy: V(-90, -40), k: 'khoi', c: '#f6e6d4', s: V(14, 28), l: 0.9, f: 1, w: 1, a: 0.8 }); },
};
function fxCook(s) { if (s.done || FXL() < 0.3 && steps % 3) return; const f = TIA[s.a]; if (f) f(Math.hypot(P.x - P.px, P.y - P.py) > 4 && P.down, s); }

// ---- Lời khen bật từng chữ, nắp đậy món, chuyển cảnh ------------------------------------------------
function drawPraise(w, c, u, e) {
  const k = Math.min(1, u * 5); rays(CX, 250, 430 * k, e * 1.2, '#fff3a8', 0.85, 14); glow(CX, 250, 330 * k, '#fffbe0', 0.9);
  g.font = `900 96px ${FONT}`; const cs = w.split(''), ws = cs.map(q => g.measureText(q).width), wid = ws.reduce((a, b) => a + b, 0); for (const pass of [0, 1, 2]) { let x = CX - wid / 2; cs.forEach((q, i) => { const v = clamp(u * 6 - i * 0.16), s = v < 1 ? v * (1 + Math.sin(v * Math.PI) * 0.6) : 1 + Math.sin(e * 7 - i * 0.6) * 0.03, y = 250 - Math.sin(v * Math.PI) * 46 + Math.sin(e * 6 + i * 0.7) * 4; at(x + ws[i] / 2, y, Math.max(0.01, s), Math.sin(i * 2.1) * 0.05, () => { g.font = `900 96px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (pass < 2) { g.lineWidth = pass ? 20 : 34; g.strokeStyle = pass ? '#fffdf4' : shadeOf(shadeOf(c)); g.strokeText(q, 0, pass ? 0 : 4); } else { const z = g.createLinearGradient(0, -44, 0, 44); z.addColorStop(0, light(c, 0.45)); z.addColorStop(0.5, c); z.addColorStop(1, shadeOf(c)); g.fillStyle = z; g.fillText(q, 0, 0); } }); x += ws[i]; }); }
}
function drawCloche(x, y, u, wob) { // nắp bạc mở ra, khói thơm tràn theo
  if (u >= 1) return; const e = u * u, k = g.globalAlpha; g.globalAlpha = k * clamp((1 - u) * 3); at(x + e * 190, y - e * 420, 1, e * 0.7 + wob, () => { C('M-196 34 C-196 -190 196 -190 196 34 C120 62 -120 62 -196 34Z', '#cfdbe6', 6); C('M-150 6 C-146 -78 -110 -116 -62 -130 C-104 -84 -114 -40 -114 12Z', '#ffffff', 0); g.save(); g.globalAlpha *= 0.4; C('M120 20 C126 -50 104 -88 70 -112 C140 -84 168 -30 164 14Z', '#ffffff', 0); g.restore(); C('M-206 30 C-120 66 120 66 206 30 L206 44 C120 82 -120 82 -206 44Z', '#eef4f8', 5); E(0, -146, 19, 19, '#ffcb2e', 5); L([[0, -128], [0, -124]], LINE, 5); }); g.globalAlpha = k;
}
function placemat(x, y, c) { shadow(x, y + 8, 216, 66, 0.2); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; E(x + Math.cos(a) * 200, y + Math.sin(a) * 60, 17, 10, '#fffaf0', 2.5); } E(x, y, 202, 61, '#fffaf0', 0); E(x, y, 184, 53, c[2], 3); E(x, y, 168, 47, mix(c[3], '#fffaf0', 0.35), 0); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.fillStyle = c[2]; g.beginPath(); g.ellipse(x + Math.cos(a) * 158, y + Math.sin(a) * 43, 6, 3.6, 0, 0, TAU); g.fill(); } E(x, y, 138, 36, light(c[3], 0.6), 0); }
function drawWipe() { // cảnh mới hiện ra qua một bông hoa nở
  if (!wipe) return; const u = wipe.t / tune.wipeTime, r = 40 + u * u * 1000, c = wipe.c; for (const [k, a] of [[c[3], 0], [c[2], 34]]) { g.beginPath(); g.rect(-20, -20, W + 40, H + 40); const n = 14, q = r + a * (1 + u); for (let i = 0; i <= n * 8; i++) { const w = -i / (n * 8) * TAU + u, v = q * (1 + 0.07 * Math.abs(Math.sin(w * n / 2))); g[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(w) * v, H / 2 + Math.sin(w) * v); } g.closePath(); g.fillStyle = k; g.fill('evenodd'); }
}
const openWipe = () => { if (FXL() > 0.3 && tune.wipeTime > 0.05) wipe = { t: 0, c: CANH[COUNTRIES[save.at].id] }; };

// ---- Máy chậm: đo thời gian vẽ thật, giảm dần hiệu ứng ----------------------------------------------
let slowN = 0, frN = 0, dprCap = 2;
function watchSpeed(ms) { frN++; if (ms > 24) slowN++; if (frN >= 120) { if (slowN > 50 && fxAuto > 0.3) { fxAuto = fxAuto > 0.7 ? 0.6 : 0.28; if (fxAuto < 0.3) { dprCap = 1; fit(); } } frN = slowN = 0; } }
