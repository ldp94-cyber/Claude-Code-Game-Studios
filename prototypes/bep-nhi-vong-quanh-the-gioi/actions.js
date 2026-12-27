// PROTOTYPE - NOT FOR PRODUCTION
// 25 thao tác nấu. Mỗi thao tác: init (chuẩn bị), up (mỗi bước 1/60 giây), draw (vẽ), hand (đường đi của bàn tay mẫu).
// s = trạng thái của bước, P = ngón tay/chuột, r = công thức. Xong thì gọi finish(s, điểm 0..1).
'use strict';
const CX = 640, CY = 430;                                         // tâm vùng nấu
const near = (x, y, r) => Math.hypot(P.x - x, P.y - y) < r;
const tol = () => tune.tolerance;
function finish(s, q) { if (s.done) return; s.done = true; s.q = clamp(q, 0.2, 1); }
function tint(r) { return r.kind === 'uong' ? liquid(r) : r.arch === 'canh' || r.arch === 'pho' || r.arch === 'kho' || r.arch === 'che' ? soupColor(r) : mainColor(r); }
const batter = r => mix('#ffe9b0', mainColor(r), /^(bot|trung|sua|bobeo|kem)$/.test(r.ing[0]) ? 0.05 : 0.45);

// ---- Đồ dùng lớn ----------------------------------------------------------------------------
function potBack(x, y, w = 1, lit = false) { at(x, y, w, 0, () => { if (!lit) shadow(0, 190, 210, 26); for (const d of [-1, 1]) { R(d * 214 - 26, 34, 52, 34, 14, '#d9614c'); } E(0, 0, 200, 66, '#ffb7a4'); }); }
const bob = t => Math.sin(t * 2.4) * 1.6;                          // nhịp thở nhẹ của các khuôn mặt
// Mặt trên nền tối (cà phê, sô cô la): lót một mảng sáng để bé vẫn thấy mắt miệng
function faceOn(x, y, s, mood, t, col) { if (lum(col) < 120) { g.globalAlpha *= 0.85; E(x, y + 8 * s, 62 * s, 36 * s, light(col, 0.62), 0); g.globalAlpha /= 0.85; } face(x, y, s, mood, t); }
function potFront(x, y, mood, t, w = 1) { at(x, y, w, 0, () => { C('M-200 0 C-200 70 -190 130 -172 168 C-150 198 150 198 172 168 C190 130 200 70 200 0 C176 50 90 72 0 72 C-90 72 -176 50 -200 0Z', '#ff8f7a'); g.globalAlpha *= 0.4; L([[-172, 60], [-158, 140]], '#fff', 14); g.globalAlpha /= 0.4; face(0, 118 + bob(t), 1.35, mood, t); }); }
// Dải lửa liền: một viền ngoài cam, một lõi vàng. h = chiều cao lưỡi lửa, n = số lưỡi
function fire(x, y, w, t, h, n = 9) {
  for (const [k, c] of [[1, '#ff8630'], [0.58, '#ffd64a']]) {
    const W2 = w * (k === 1 ? 1 : 0.94), d = W2 / n; g.beginPath(); g.moveTo(x - W2 / 2, y);
    for (let i = 0; i < n; i++) { const u = x - W2 / 2 + i * d, v = h * k * (0.8 + 0.24 * Math.sin(t * 9 + i * 2.1)), q = Math.sin(t * 6 + i * 1.7) * d * 0.14; g.quadraticCurveTo(u - d * 0.06, y - v * 0.62, u + d / 2 + q, y - v); g.quadraticCurveTo(u + d * 1.06, y - v * 0.62, u + d, y - (i === n - 1 ? 0 : v * 0.26)); }
    g.closePath(); paint(c, k === 1 ? 4 : 0);
  }
}
// Bếp ga: vẽ TRƯỚC nồi chảo để lửa nằm dưới đáy và liếm lên hai bên. y = mặt bếp
function flames(x, y, w, t, pow = 1) {
  g.globalAlpha *= 0.35; E(x, y - 14, w * 0.6, 52, '#ffc24a', 0); g.globalAlpha /= 0.35; shadow(x, y + 50, w * 0.72, 15, 0.22); R(x - w * 0.64, y + 4, w * 1.28, 44, 18, '#fff3dc', 6); for (const d of [-1, 1]) { E(x + d * w * 0.5, y + 27, 12, 12, '#ff8f7a', 4); L([[x + d * w * 0.5, y + 27], [x + d * w * 0.5 + 5, y + 20]], '#fff', 4); }
  for (const d of [-1, 1]) R(x + d * w * 0.34 - 8, y - 56, 16, 62, 5, '#4c5260', 4);
  fire(x, y, w, t, 60 * pow); R(x - w / 2 - 12, y - 7, w + 24, 18, 9, '#5a6072', 5);
}
function steam(x, y, w, t, a = 0.5) { const ga = g.globalAlpha; for (let i = 0; i < 6; i++) { const u = (t * 0.35 + i / 6) % 1; g.globalAlpha = ga * a * (1 - u) * Math.min(1, u * 5); E(x + (i % 3 - 1) * w * 0.4 + Math.sin(t * 2 + i * 2) * 14, y - u * 150, 16 + u * 26, 14 + u * 22, '#ffffff', 0); } g.globalAlpha = ga; }
function bigBowl(x, y, c = '#6cc4e0', w = 1) { at(x, y, w, 0, () => { shadow(0, 150, 170, 24); E(0, 0, 210, 74, light(c, 0.45)); }); }
function bigBowlFront(x, y, c = '#6cc4e0', w = 1, mood, t) { at(x, y, w, 0, () => { C('M-210 0 C-200 110 -110 158 0 158 C110 158 200 110 210 0 C180 56 90 78 0 78 C-90 78 -180 56 -210 0Z', c); if (mood) face(0, 110 + bob(t), 1.1, mood, t); }); }
function board(x, y, w = 560, h = 250) { shadow(x, y + h / 2 + 8, w * 0.52, 22); R(x - w / 2, y - h / 2, w, h, 38, '#f0c27a', 6); g.globalAlpha *= 0.5; for (const d of [-0.28, 0, 0.28]) L([[x - w * 0.42, y + d * h], [x - w * 0.1, y + d * h + 5], [x + w * 0.4, y + d * h - 3]], '#d9a05a', 4); g.globalAlpha /= 0.5; E(x + w / 2 - 34, y, 11, 11, '#c78a45', 4); }
function knife(x, y, s = 1) { at(x, y, s, 0, () => { C('M-10 -150 L36 -150 C44 -90 40 -30 -10 6Z', '#e6eff4', 5); L([[-2, -140], [-2, -10]], '#fff', 5); R(-12, -238, 42, 92, 14, '#d9614c', 5); E(9, -214, 4, 4, '#fff', 0); E(9, -172, 4, 4, '#fff', 0); }); }
function gauge(x, y, w, v, a, b, col = '#6fcf5a') { R(x - w / 2, y - 17, w, 34, 17, '#fff6e4', 5); const on = v >= a && v <= b, k = on ? 1 + 0.16 * Math.sin(steps * 0.3) : 1; if (on) { g.globalAlpha *= 0.6; R(x - w / 2 + a * w - 9, y - 27, (b - a) * w + 18, 54, 22, '#fff36a', 0); g.globalAlpha /= 0.6; R(x - w / 2, y - 17, w, 34, 17, '#fff6e4', 5); } R(x - w / 2 + a * w, y - 13, (b - a) * w, 26, 10, on ? '#57d143' : col, 0); star(x - w / 2 + (a + b) / 2 * w, y, 13 * k * (on ? 1.35 : 1), on ? '#ffcb2e' : '#fff', 3); const u = x - w / 2 + clamp(v) * w; C(`M${u} ${y - 8} L${u - 15} ${y - 36} L${u + 15} ${y - 36}Z`, '#ff5a4a', 4); L([[u, y - 8], [u, y + 14]], LINE, 5); }
const zoneQ = (v, a, b) => { const w = (b - a) / 2, m = (a + b) / 2, d = Math.abs(v - m); return d <= w ? 1 : clamp(1 - (d - w) / (w * 2.2), 0.25, 0.75); };
const pop = (x, y, k) => burst(x, y, k);

const A = {
  // 1. Rửa: chà lên từng vết bẩn
  rua: {
    init(s) { s.mud = [[-120, -20], [-40, 34], [44, -34], [120, 16], [6, -4], [-86, 50]].map(([x, y]) => ({ x: CX + x, y: CY + 30 + y, d: 0 })); },
    up(s) { if (P.down) { const m = Math.hypot(P.x - P.px, P.y - P.py); if (m > 1) { sfx('nuoc', 0.09); if (rng() < 0.3) bubble(P.x, P.y); } for (const q of s.mud) if (q.d < 1 && near(q.x, q.y, 62)) { q.d += m / tune.scrubDistance; if (P.just) q.d += 0.12; if (q.d >= 1) { pop(q.x, q.y, 'nuoc'); tone(660, 0.12, 'sine', 0.2); } } } if (s.mud.every(q => q.d >= 1)) finish(s, 1); },
    draw(s, r, t) {
      shadow(CX, CY + 160, 330, 30); R(CX - 330, CY - 110, 660, 260, 70, '#c9d6de', 6); R(CX - 290, CY - 82, 580, 204, 56, '#8fdcf0', 5); g.globalAlpha *= 0.6; for (let i = 0; i < 4; i++) E(CX - 190 + i * 126 + Math.sin(t * 2 + i) * 8, CY - 40 + (i % 2) * 110, 42, 9, '#d8f5fc', 0); g.globalAlpha /= 0.6;
      for (const [c, w] of [[LINE, 46], ['#b9c7d0', 34]]) L([[CX + 200, CY - 104], [CX + 200, 176], [CX, 176], [CX, 240]], c, w); E(CX + 200, 150, 30, 16, '#d9614c', 5); g.globalAlpha *= 0.85; R(CX - 14, 266, 28, 108, 12, '#d3f4fd', 0); for (let i = 0; i < 3; i++) { const u = (t * 2.4 + i / 3) % 1; R(CX - 7 + i * 5, 268 + u * 74, 4, 24, 2, '#ffffff', 0); } g.globalAlpha /= 0.85; for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i / 2) % 1; g.globalAlpha *= 1 - u; g.beginPath(); g.ellipse(CX, 372, 26 + u * 70, 8 + u * 16, 0, 0, TAU); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha /= 1 - u; }
      g.save(); g.beginPath(); g.rect(CX - 287, 150, 574, CY - 31); g.clip(); for (const [x, y, z] of [[0, -22, 0], [-130, 4, -0.3], [130, 2, 0.3], [0, 34, 0.1]]) drawIng(s.k, CX + x, CY + 14 + y + Math.sin(t * 2.2 + x) * 3, 1.62, { rot: z + Math.sin(t * 3 + x) * 0.03 }); g.globalAlpha *= 0.42; g.beginPath(); g.moveTo(CX - 230, CY + 92); for (let i = 0; i <= 10; i++) g.lineTo(CX - 230 + i * 46, CY + 84 + Math.sin(t * 3 + i * 1.3) * 5); g.lineTo(CX + 230, CY + 118); g.lineTo(CX - 230, CY + 118); g.closePath(); paint('#8fdcf0', 0); g.globalAlpha /= 0.42; g.restore();
      for (const q of s.mud) if (q.d < 1) { g.globalAlpha *= 1 - q.d * 0.8; C(`M${q.x - 30} ${q.y} C${q.x - 26} ${q.y - 26} ${q.x + 10} ${q.y - 30} ${q.x + 28} ${q.y - 8} C${q.x + 34} ${q.y + 20} ${q.x - 18} ${q.y + 28} ${q.x - 30} ${q.y}Z`, '#8a5a35', 3); E(q.x - 6, q.y - 6, 6, 4, '#a87848', 0); g.globalAlpha /= 1 - q.d * 0.8; }
    },
    hand: (s, u) => { const q = s.mud.find(q => q.d < 1) || s.mud[0]; return [q.x + Math.sin(u * TAU * 3) * 46, q.y, 1]; },
    prog: s => s.mud.reduce((a, q) => a + Math.min(1, q.d), 0) / s.mud.length,
  },
  // 2. Thái: vuốt dao xuống ở vạch
  thai: {
    init(s) { const n = tune.cuts; s.cut = Array.from({ length: n }, (_, i) => ({ x: CX + (i - (n - 1) / 2) * (300 / n), on: false })); s.q0 = 0; s.arm = null; s.kn = 0; },
    up(s) {
      s.kn = Math.max(0, s.kn - STEP * 5);
      if (P.just) s.arm = { x: P.x, y: P.y, used: false };
      if (P.down && s.arm && P.y < s.arm.y) s.arm.y = P.y, s.arm.used = false;
      if (P.down && s.arm && !s.arm.used && P.y - s.arm.y > 55) { s.arm.used = true; s.arm.y = P.y; const c = s.cut.filter(c => !c.on).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0]; if (c && Math.abs(P.y - CY) < 260 && Math.abs(c.x - P.x) < 130) { const d = Math.abs(c.x - P.x); c.on = true; s.kn = 1; s.q0 += d < 34 * tol() ? 1 : d < 70 ? 0.8 : 0.55; sfx('thai'); pop(c.x, CY + 10, s.k); shake(4); } }
      if (P.down && s.arm && s.arm.used) s.arm.y = Math.max(s.arm.y, P.y);
      if (s.cut.every(c => c.on)) finish(s, s.q0 / s.cut.length);
    },
    draw(s, r, t) {
      board(CX, CY + 20, 640, 290); shadow(CX, CY + 138, 150 + s.cut.filter(c => c.on).length * 14, 14, 0.13); const bounds = [CX - 320, ...s.cut.filter(c => c.on).map(c => c.x), CX + 320], n = bounds.length - 2;
      for (let i = 0; i < bounds.length - 1; i++) { const off = (i - n / 2) * 20; g.save(); g.translate(off, 0); g.beginPath(); g.rect(bounds[i], CY - 200, bounds[i + 1] - bounds[i], 400); g.clip(); drawIng(s.k, CX, CY + 20, 3.1); g.restore(); if (n && i < n) { const x = bounds[i + 1] + off + 10; g.globalAlpha *= 0.75; L([[x, CY - 62], [x + 2, CY + 96]], '#c98a45', 5); g.globalAlpha /= 0.75; } }
      s.cut.forEach((c, i) => { if (!c.on) { g.setLineDash([12, 13]); L([[c.x, CY - 128], [c.x, CY + 160]], '#ffffff', 9); L([[c.x, CY - 128], [c.x, CY + 160]], '#ff5a4a', 5); g.setLineDash([]); } });
      const k = s.cut.find(c => !c.on); knife(P.down ? P.x : k ? k.x : CX, (P.down ? clamp(P.y, CY - 130, CY + 130) : CY - 105 + Math.sin(t * 3) * 7), 1);
    },
    hand: (s, u) => { const c = s.cut.find(c => !c.on) || s.cut[0]; const v = clamp(u * 1.6 - 0.2); return [c.x, CY - 130 + v * 250, v > 0 && v < 1]; },
    prog: s => s.cut.filter(c => c.on).length / s.cut.length,
  },
  // 3. Gọt vỏ: vuốt dọc theo từng dải
  got: {
    init(s) { s.b = Array(tune.peelStrips).fill(0); s.w = 330 / s.b.length; },
    up(s) { if (P.down) { const dy = Math.abs(P.y - P.py), i = Math.floor((P.x - (CX - 165)) / s.w); if (i >= 0 && i < s.b.length && Math.abs(P.y - CY) < 230 && s.b[i] < 1) { s.b[i] += dy / 230; if (dy > 1) sfx('got', 0.1); if (s.b[i] >= 1) { s.b[i] = 1; pop(CX - 165 + (i + 0.5) * s.w, CY, s.k); tone(520 + i * 90, 0.12, 'sine', 0.2); } } } if (s.b.every(v => v >= 1)) finish(s, 1); },
    draw(s, r, t) {
      board(CX, CY + 20, 640, 290); shadow(CX, CY + 140, 140, 14, 0.13); drawIng(s.k, CX, CY + 15, 3.3, { peeled: true });
      s.b.forEach((v, i) => { const x = i === 0 ? CX - 320 : CX - 165 + i * s.w, x2 = i === s.b.length - 1 ? CX + 320 : CX - 165 + (i + 1) * s.w, y = CY - 190 + v * 390; if (v < 1) { g.save(); g.beginPath(); g.rect(x, y, x2 - x, 420); g.clip(); drawIng(s.k, CX, CY + 15, 3.3); g.restore(); } if (v > 0.05 && v < 1) C(`M${CX - 165 + i * s.w + 8} ${y} q20 -34 44 -6 q10 26 -14 26 q-24 2 -30 -20Z`, ING[s.k].a, 4); });
      const i = s.b.findIndex(v => v < 1); if (i >= 0) { const x = CX - 165 + (i + 0.5) * s.w; g.globalAlpha *= 0.7 + 0.3 * Math.sin(t * 6); L([[x, CY - 165], [x, CY - 215]], '#fff', 12); L([[x, CY - 165], [x, CY - 215]], '#ff5a4a', 7); C(`M${x - 18} ${CY - 172} L${x} ${CY - 146} L${x + 18} ${CY - 172}Z`, '#ff5a4a', 3); g.globalAlpha /= 0.7 + 0.3 * Math.sin(t * 6); }
      if (P.down) at(P.x + 10, P.y - 10, 2.2, 0.2, () => toolIcon('got', 0, 0));
    },
    hand: (s, u) => { const i = Math.max(0, s.b.findIndex(v => v < 1)); return [CX - 165 + (i + 0.5) * s.w, CY - 150 + clamp(u * 1.4) * 280, 1]; },
    prog: s => s.b.reduce((a, b) => a + b, 0) / s.b.length,
  },
  // 4. Giã: chạm liên tục
  gia: {
    init(s) { s.n = 0; s.k0 = 0; },
    up(s) { s.k0 = Math.max(0, s.k0 - STEP * 6); if (P.just && P.y > 160) { s.n++; s.k0 = 1; sfx('gia'); shake(7); pop(CX, CY + 10, s.k); if (s.n >= tune.pounds) finish(s, 1); } },
    draw(s, r, t) {
      const p = clamp(s.n / tune.pounds); shadow(CX, CY + 180, 210, 26); E(CX, CY + 10, 200, 62, '#8f7d78', 6); E(CX, CY + 24, 168, 44, mix(ING[s.k].b, ING[s.k].a, 0.5), 4); const q = rnd(9); for (let i = 0; i < 9; i++) if (i / 9 >= p - 0.08) drawIng(s.k, CX + (q() - 0.5) * 230, CY + 18 + (q() - 0.5) * 40, 0.62 * (1 - p * 0.5), { rot: q() * 3 }); for (let i = 0; i < p * 26; i++) E(CX + (q() - 0.5) * 260, CY + 24 + (q() - 0.5) * 50, 7, 5, i % 2 ? ING[s.k].a : ING[s.k].b, 2);
      at(CX + 30, CY + 30 - (1 - s.k0) * 44, 1, 0.16, () => { R(-32, -260, 64, 268, 30, '#c9b8b0', 6); L([[-14, -230], [-14, -60]], '#e9ddd6', 8); });
      C(`M${CX - 200} ${CY + 10} C${CX - 196} ${CY + 130} ${CX - 120} ${CY + 190} ${CX} ${CY + 190} C${CX + 120} ${CY + 190} ${CX + 196} ${CY + 130} ${CX + 200} ${CY + 10} C${CX + 170} ${CY + 66} ${CX - 170} ${CY + 66} ${CX - 200} ${CY + 10}Z`, '#a8968f', 6); face(CX, CY + 122 + bob(t), 1.2, s.k0 > 0.4 ? 'wow' : p > 0.7 ? 'vui' : 'cho', t);
    },
    hand: (s, u) => [CX + 20, CY - 40 + Math.abs(Math.sin(u * TAU)) * 40, Math.abs(Math.sin(u * TAU)) > 0.7], prog: s => s.n / tune.pounds,
  },
  // 5. Đập trứng: ba cái là vỡ, lòng đỏ rơi vào tô
  trung: {
    init(s) { s.n = 0; s.egg = 0; s.fall = 0; s.k0 = 0; },
    up(s) { s.k0 = Math.max(0, s.k0 - STEP * 6); if (s.fall) { s.fall += STEP * 1.8; if (s.fall > 1) { s.fall = 0; s.n = 0; s.egg++; sfx('tung'); pop(CX, CY + 60, 'trung'); if (s.egg >= 2) finish(s, 1); } } else if (P.just && P.y > 160) { s.n++; s.k0 = 1; sfx('thai'); shake(3); if (s.n >= 3) { s.fall = 0.01; sfx('ding'); } } },
    draw(s, r, t) {
      bigBowl(CX, CY + 40); E(CX, CY + 58, 160, 48, '#fff4cf', s.egg ? 4 : 0); for (let i = 0; i < s.egg; i++) { E(CX - 40 + i * 80, CY + 56, 40, 24, '#ffc02e', 4); shine(CX - 52 + i * 80, CY + 48, 9, 5); }
      const y = CY - 90 + Math.sin(s.k0 * Math.PI) * 30; if (s.fall) { for (const d of [-1, 1]) at(CX + d * (30 + s.fall * 60), y - 10, 1.6, d * (0.4 + s.fall * 0.5), () => C(d < 0 ? 'M-30 -8 C-38 48 30 48 30 0 L18 -10 L6 2 L-6 -10 L-18 2Z' : 'M-30 0 C-30 48 38 48 30 -8 L18 2 L6 -10 L-6 2 L-18 -10Z', '#fff3df')); E(CX, y + 30 + s.fall * 130, 28, 32, '#fff4cf', 3); E(CX, y + 30 + s.fall * 130, 20, 19, '#ffc02e', 3); }
      else if (s.egg < 2) { drawIng('trung', CX, y, 1.9, { rot: Math.sin(t * 3) * 0.06 }); if (s.n > 0) L([[CX - 50, y + 10], [CX - 24, y - 12], [CX - 4, y + 14]], LINE, 6); if (s.n > 1) L([[CX - 4, y + 14], [CX + 20, y - 14], [CX + 52, y + 8]], LINE, 6); }
      bigBowlFront(CX, CY + 40, '#6cc4e0', 1, s.fall ? 'wow' : 'cho', t);
    },
    hand: (s, u) => [CX + 20, CY - 80, (u * 3) % 1 > 0.5], prog: s => (s.egg + s.n / 3) / 2,
  },
  // 6. Đánh hoặc trộn: kéo qua lại
  danh: {
    init(s) { s.d = 0; s.a = 0; },
    up(s) { if (P.down && P.y > 170) { const m = Math.hypot(P.x - P.px, P.y - P.py); s.d += Math.min(m, 90); s.a += m * 0.02; if (m > 2) sfx(s.tron ? 'tron' : 'danh', 0.13); if (s.d >= tune.whiskDistance) finish(s, 1); } },
    draw(s, r, t) {
      const p = clamp(s.d / tune.whiskDistance), c = s.tron ? '#8fd08a' : '#ffc94d'; bigBowl(CX, CY + 20, c, 1.15); const u = P.down ? clamp(P.x, CX - 150, CX + 150) : CX + 40, v = P.down ? clamp(P.y, CY - 10, CY + 60) : CY + 20;
      if (s.tron && r.kind === 'an') { const q = rnd(r.seed), ks = visible(r).concat('xalach'); for (let i = 0; i < 26; i++) { const w = i * 2.4, d = Math.sqrt((i + 1) / 26), k = ks[Math.floor(lerp(i / 26 * ks.length, q() * ks.length, p)) % ks.length]; piece(k, CX + Math.cos(w + s.a * 0.05) * 176 * d, CY + 28 + Math.sin(w + s.a * 0.05) * 46 * d - (P.down ? Math.abs(Math.sin(s.a + i)) * 16 : 0), 1.7, w + s.a * 0.1); } }
      else { const a = r.kind === 'uong' ? liquid(r) : batter(r), col = mix(mix(a, '#c9863a', 0.35), light(a, 0.25), p); E(CX, CY + 34, 206, 62 + p * 8, col, 5); g.beginPath(); for (let i = 0; i < 60; i++) { const w = i * 0.32 + s.a; g.lineTo(CX + Math.cos(w) * i * 2.9, CY + 34 + Math.sin(w) * i * 0.85); } g.lineWidth = 9; g.strokeStyle = light(col, 0.45); g.stroke(); if (p < 0.6) for (let i = 0; i < 6; i++) { const w = i * 1.05 + s.a * 0.4; g.globalAlpha *= 1 - p; piece(r.ing[i % r.ing.length], CX + Math.cos(w) * 110, CY + 34 + Math.sin(w) * 30, 1.2, w); g.globalAlpha /= 1 - p; } }
      at(u, v, 1, 0.35 + Math.sin(s.a) * 0.12, () => { if (s.tron) { R(-9, -230, 18, 190, 9, '#d9a05a', 5); E(0, -18, 27, 36, '#d9a05a', 5); } else { for (const w of [34, 20, 7]) E(0, -34, w, 52, null, 5); R(-11, -236, 22, 156, 10, '#d9614c', 5); } });
      bigBowlFront(CX, CY + 20, c, 1.15, P.down ? 'vui' : 'cho', t);
    },
    hand: (s, u) => [CX + Math.sin(u * TAU * 2) * 130, CY + 30, 1], prog: s => s.d / tune.whiskDistance,
  },
  // 7. Nhào bột: chạm bên trái rồi bên phải
  nhao: {
    init(s) { s.n = 0; s.k0 = 0; s.sq = 0; },
    up(s) { s.k0 = Math.max(0, s.k0 - STEP * 4); const side = s.n % 2 ? 1 : -1; if (P.just && P.y > 200) { if (near(CX + side * 120, CY + 20, 125)) { s.n++; s.k0 = 1; s.sq = side; sfx('bot'); shake(4); puff(CX + side * 120, CY + 60); if (s.n >= tune.kneads) finish(s, 1); } else tone(220, 0.08, 'sine', 0.12); } },
    draw(s, r, t) {
      const p = s.n / tune.kneads; shadow(CX, CY + 198, 350, 20); R(CX - 340, CY - 120, 680, 310, 40, '#f0c27a', 6); g.globalAlpha *= 0.7; E(CX, CY + 60, 290, 90, '#fff8ea', 0); g.globalAlpha /= 0.7; const w = 200 + Math.sin(s.k0 * Math.PI) * 26, h = 112 - Math.sin(s.k0 * Math.PI) * 26, c = mix('#f3dcae', '#fff0cd', p), x = CX + s.sq * s.k0 * -22;
      shadow(x, CY + 106, w * 1.02, 24); C(`M${x - w} ${CY + 50} C${x - w} ${CY - h + 26 * (1 - p)} ${x - 90} ${CY - h - 2} ${x} ${CY - h - 2} C${x + 90} ${CY - h - 2} ${x + w} ${CY - h + 14 * (1 - p)} ${x + w} ${CY + 50} C${x + w} ${CY + 122} ${x - w} ${CY + 122} ${x - w} ${CY + 50}Z`, c, 6); shine(x - 80, CY - 44, 40, 14, -0.3); if (p < 0.7) for (let i = 0; i < 6; i++) E(x - 120 + i * 46, CY + 10 + (i % 3) * 28, 8 * (1 - p), 6 * (1 - p), '#d9b67a', 0); face(x, CY + 40, 1.25, s.k0 > 0.4 ? 'wow' : p > 0.6 ? 'vui' : 'cho', t);
      if (!s.done) { const sx = CX + (s.n % 2 ? 1 : -1) * 120, a = 0.55 + 0.25 * Math.sin(t * 8); g.globalAlpha *= a; E(sx, CY + 20, 62 + Math.sin(t * 8) * 6, 58, '#fff36a', 6); g.globalAlpha /= a; }
    },
    hand: (s, u) => [CX + (s.n % 2 ? 1 : -1) * 120, CY + 20, u % 0.5 > 0.25], prog: s => s.n / tune.kneads,
  },
  // 8. Cán bột: lăn tới vòng nét đứt
  can: {
    init(s) { s.g = 0; s.y = CY; s.idle = 0; },
    up(s) { if (P.down) { const d = Math.abs(P.y - P.py); s.y = lerp(s.y, clamp(P.y, CY - 120, CY + 140), 0.4); s.g += Math.min(d, 60) / 1700; s.idle = 0; if (d > 2) sfx('bot', 0.18); } else s.idle += STEP; if (s.g >= 1.16) finish(s, 0.65); else if (s.g >= 0.9 && !P.down && s.idle > 0.12) finish(s, zoneQ(s.g, 0.93, 1.07)); },
    draw(s, r, t) {
      shadow(CX, CY + 226, 370, 18); R(CX - 360, CY - 150, 720, 370, 40, '#f0c27a', 6); const w = lerp(110, 250, s.g), h = lerp(74, 142, s.g); if (s.g > 0.9) { g.globalAlpha *= 0.55 + 0.25 * Math.sin(t * 8); E(CX, CY + 30, 276, 166, '#fff36a', 0); g.globalAlpha = 1; } shadow(CX, CY + 38, w + 5, h + 4, 0.16); E(CX, CY + 30, w, h, batter({ ing: ['bot'] }), 6); shine(CX - w * 0.4, CY - h * 0.25, w * 0.2, h * 0.09, -0.3, 0.7); g.setLineDash([16, 14]); g.beginPath(); g.ellipse(CX, CY + 30, 250, 142, 0, 0, TAU); g.lineWidth = 7; g.strokeStyle = s.g > 0.9 ? '#4cb944' : '#ff5a4a'; g.stroke(); g.setLineDash([]);
      shadow(CX, s.y + 44, 236, 12); R(CX - 330, s.y - 11, 660, 24, 12, '#d9614c', 5); R(CX - 230, s.y - 36, 460, 74, 26, '#eec080', 6); L([[CX - 200, s.y - 16], [CX + 200, s.y - 16]], '#fff0cf', 8);
    },
    hand: (s, u) => [CX, CY + 20 + Math.sin(u * TAU * 2) * 110, s.g < 1], prog: s => s.g,
  },
  // 9. Nặn: giữ cho lớn, thả khi vừa vòng
  nan: {
    init(s) { s.b = []; s.v = 0; s.q0 = 0; s.lock = true; },
    up(s) { if (!P.down) s.lock = false; if (s.b.length >= 3) return; if (P.down && !s.lock && P.y > 160) { s.v += STEP / tune.shapeTime; if (s.v > 1.45) { s.v = 1.45; } if (steps % 8 === 0) tone(240 + s.v * 260, 0.07, 'sine', 0.14); } else if (s.v > 0.35) { s.q0 += zoneQ(s.v, 1 - 0.16 * tol(), 1 + 0.16 * tol()); s.b.push(s.v); sfx(Math.abs(s.v - 1) < 0.2 ? 'ding' : 'tung'); pop(CX + (s.b.length - 2) * 220, CY + 30, 'bot'); s.v = 0; if (s.b.length === 3) finish(s, s.q0 / 3); } else s.v = 0; },
    draw(s, r, t) {
      board(CX, CY + 40, 760, 320); const c = r.kind === 'an' && /vien|sushi|xien/.test(r.arch) ? mix(mainColor(r), '#fff0cf', 0.25) : '#fbe6b8'; for (let i = 0; i < 3; i++) { const x = CX + (i - 1) * 220, now = i === s.b.length, v = s.b[i] ?? (now ? Math.max(0.24, s.v) : 0.24), R0 = 78; shadow(x, CY + 34 + R0 * v * 0.86, R0 * v * 0.95, 9); E(x, CY + 34, R0 * v, R0 * v * 0.92, r.arch === 'sushi' ? '#fffdf4' : c, 6); shine(x - R0 * v * 0.35, CY + 34 - R0 * v * 0.4, R0 * v * 0.22, R0 * v * 0.12); if (v > 0.6) face(x, CY + 34, 0.62 * v, now && s.v > 1.15 ? 'lo' : now ? 'cho' : 'vui', t); if (now || s.b[i] === undefined) { g.setLineDash([13, 12]); g.beginPath(); g.ellipse(x, CY + 34, R0, R0 * 0.92, 0, 0, TAU); g.lineWidth = 7; g.strokeStyle = now && Math.abs(s.v - 1) < 0.16 ? '#4cb944' : now ? '#ff5a4a' : '#d9a05a'; g.stroke(); g.setLineDash([]); } }
    },
    hand: (s, u) => [CX + (s.b.length - 1) * 220 + 10, CY + 46, s.v < 1], prog: s => s.b.length / 3,
  },
  // 10. Cuộn: kéo từ dưới lên
  cuon: {
    init(s) { s.p = 0; },
    up(s) { if (P.down && P.y < P.py) { s.p += (P.py - P.y) / 380; sfx('got', 0.14); } if (s.p >= 1) finish(s, 1); },
    draw(s, r, t) {
      const la = r.arch === 'hapla', w = la ? '#5fb055' : r.ing[0] === 'banhmi' ? '#f3cc8c' : r.ing[0] === 'banhtrang' ? '#fffaf0' : r.arch === 'cuonchien' ? '#fff0cf' : mix(mainColor(r), '#fff6e0', 0.2); board(CX, CY + 30, 760, 380); const p = clamp(s.p), y0 = CY + 180 - p * 250, top = CY - 120; if (y0 > top + 10) { C(`M${CX - 240} ${top} L${CX + 240} ${top} L${CX + 240} ${y0} L${CX - 240} ${y0}Z`, w, 6); if (la) L([[CX, top], [CX, y0]], '#93d67c', 6); }
      const q = rnd(4), ks = visible(r).length ? visible(r) : r.ing; for (let i = 0; i < 14; i++) { const x = CX - 180 + (i % 7) * 60, y = CY + 30 + (i > 6 ? 36 : 0) + q() * 10; if (y < y0 - 14) piece(ks[i % ks.length], x, y, 1.6, q() * 2); }
      const h = 22 + p * 34; R(CX - 250, y0 - h, 500, h * 2, h, w, 6); L([[CX - 220, y0 - h * 0.4], [CX + 220, y0 - h * 0.4]], light(w, 0.5), 7); for (const d of [-1, 1]) { E(CX + d * 246, y0, h * 0.55, h, light(w, 0.25), 5); E(CX + d * 246, y0, h * 0.25, h * 0.5, ING[ks[0]].a, 3); } if (p > 0.45) face(CX, y0 + 4, 0.9, 'vui', t);
    },
    hand: (s, u) => [CX, CY + 170 - clamp(u * 1.3) * 250, 1], prog: s => s.p,
  },
  // 11. Xếp lớp: chạm khi lớp nằm ngay trên chồng
  xep: {
    init(s, r) { s.l = [...r.ing.filter(k => k !== 'banhmi').slice(0, 4), 'nap']; if (s.l.length < 4) s.l.splice(1, 0, 'xalach'); s.i = 0; s.off = []; s.y = null; s.tt = 0; s.q0 = 0; },
    up(s) { s.tt += STEP; if (s.y !== null) { s.y += STEP * 5; if (s.y >= 1) { s.y = null; s.off.push(s.x * 0.45); s.q0 += zoneQ(s.x, -46 * tol(), 46 * tol()); sfx('tung'); shake(5); pop(CX + s.x * 0.45, CY + 60 - s.i * 34, 'bot'); s.i++; if (s.i >= s.l.length) finish(s, s.q0 / s.l.length); } } else if (s.i < s.l.length) { s.x = Math.sin(s.tt * TAU * tune.stackSpeed) * 230; if (P.just && P.y > 150) s.y = 0; } },
    draw(s, r, t) {
      const lay = (k, x, y) => { if (k === 'nap') { C(`M${x - 150} ${y + 14} C${x - 154} ${y - 90} ${x + 154} ${y - 90} ${x + 150} ${y + 14}Z`, '#e8a850', 6); for (const [u, v] of [[-70, -22], [-20, -42], [40, -34], [84, -14], [6, -16]]) E(x + u, y + v, 7, 4.5, '#fff4d0', 0, 0.5); face(x, y - 14, 1, s.off.length >= s.l.length ? 'sao' : 'cho', t); return; } layer(k, x, y - 4, 1.52); };
      board(CX, CY + 130, 700, 130); C(`M${CX - 152} ${CY + 76} L${CX + 152} ${CY + 76} C${CX + 160} ${CY + 132} ${CX - 160} ${CY + 132} ${CX - 152} ${CY + 76}Z`, '#e8a850', 6); E(CX, CY + 77, 146, 11, '#ffe2ae', 0); s.off.forEach((o, i) => lay(s.l[i], CX + o, CY + 70 - i * 34)); if (s.i < s.l.length) { const y1 = CY + 70 - s.i * 34; g.globalAlpha *= 0.35; L([[CX, y1 - 170], [CX, y1 - 30]], '#fff', 10); g.globalAlpha /= 0.35; lay(s.l[s.i], CX + s.x, s.y === null ? CY - 150 : lerp(CY - 150, y1, s.y * s.y)); }
    },
    hand: (s, u) => [CX + 30, CY + 30, u > 0.6 && Math.abs(s.x) < 60], prog: s => s.i / s.l.length,
  },
  // 12. Thả nguyên liệu: kéo từng thứ vào đồ đựng
  tha: {
    init(s, r) { const src = s.ks || r.ing.slice(0, 4), n = src.length; s.it = src.map((k, i) => { const side = i % 2 ? 1 : -1, row = i >> 1; return { k, hx: CX + side * 430, hy: n < 3 ? CY + 30 : CY - 60 + row * 180, x: CX + side * 430, y: n < 3 ? CY + 30 : CY - 60 + row * 180, in: 0 }; }); s.g = null; s.dp = 0; },
    up(s) {
      s.dp = Math.max(0, s.dp - STEP * 3); const T = [CX, CY - 20];
      if (P.just) s.g = s.it.filter(i => !i.in && near(i.x, i.y, 105)).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0] || null, s.g && sfx('cham');
      for (const i of s.it) { if (i === s.g && P.down) { i.x = lerp(i.x, P.x, 0.5); i.y = lerp(i.y, P.y - 16, 0.5); } else if (i.in) i.in = Math.min(1, i.in + STEP * 3); else { i.x = lerp(i.x, i.hx, 0.16); i.y = lerp(i.y, i.hy, 0.16); } }
      if (s.g && (P.up || (P.down && Math.hypot(P.x - T[0], P.y - T[1]) < 90))) { const i = s.g; if (Math.hypot(i.x - T[0], i.y - T[1]) < 230) { i.in = 0.01; i.sx = i.x; i.sy = i.y; s.dp = 1; sfx('tung'); pop(CX, CY - 10, i.k); } s.g = null; }
      if (s.it.every(i => i.in >= 1)) finish(s, 1);
    },
    draw(s, r, t) {
      const mood = s.dp > 0.3 ? 'wow' : s.g ? 'an' : 'cho', done = s.it.filter(i => i.in >= 0.8);
      const inside = (rx, ry, y) => done.forEach((d, j) => { for (let i = 0; i < 6; i++) { const w = i * 2.4 + j * 1.3, q = Math.sqrt((i + 0.7) / 6); piece(d.k, CX + Math.cos(w) * rx * q, y + Math.sin(w) * ry * q, 1.75, w); } });
      const N = s.noi; if (N === 'noi') { flames(CX, CY + 198, 400, t, 0.8); potBack(CX, CY - 20, 1, true); E(CX, CY - 6, 176, 50, '#a8def0', 4); inside(140, 34, CY - 6); potFront(CX, CY - 20, mood, t); }
      else if (N === 'chao') { flames(CX, CY + 196, 360, t, 0.6); wok(CX, CY + 10, mood, t, () => inside(150, 34, CY + 8), 96); }
      else if (N === 'to') { bigBowl(CX, CY, '#6cc4e0', 1.1); inside(150, 40, CY + 14); bigBowlFront(CX, CY, '#6cc4e0', 1.1, mood, t); }
      else if (N === 'ly') { at(CX, CY + 20, 2.1, 0, () => { drawGlass(GL[r.arch] === 'cup' ? 'tall' : GL[r.arch] || 'tall', done.length * 0.06, liquid(r), { v: VESSEL[(r.seed >> 3) % 6] }); done.forEach((d, j) => { for (let i = 0; i < 3; i++) piece(d.k, (i - 1) * 16, (GLASS[GL[r.arch] === 'cup' ? 'tall' : GL[r.arch]][2] / 2 - 20) - j * 13 - (i % 2) * 5, 0.75, i); }); const m = GLASS[GL[r.arch]] ? GL[r.arch] : 'tall'; face(0, m === 'small' ? 14 : -22, 0.55, mood, t); }); }
      else if (N === 'may') { blender(CX, CY, 0, t, mood, () => { done.forEach((d, j) => { for (let i = 0; i < 4; i++) piece(d.k, CX - 54 + i * 36, CY + 10 - j * 34, 1.5, i); }); }); }
      else if (N === 'banh') { board(CX, CY + 40, 640, 360); E(CX, CY + 30, 240, 130, '#eebf6c', 6); E(CX, CY + 26, 206, 106, '#fbe3b4', 4); if (r.arch === 'pizza' && done.length) E(CX, CY + 26, 190, 94, mix(mainColor(r), '#ffffff', 0.05), 0); inside(160, 74, CY + 26); }
      else if (N === 'khay') { shadow(CX, CY + 140, 300, 24); R(CX - 290, CY - 60, 580, 190, 46, '#6cc4e0', 6); R(CX - 254, CY - 36, 508, 130, 34, '#e4f5fb', 5); inside(200, 44, CY + 28); }
      else if (N === 'cuon' || N === 'la') { board(CX, CY + 30, 640, 380); if (N === 'la') at(CX, CY + 24, 5, 0, () => { g.lineWidth = 1; C('M-46 -28 L46 -28 L46 28 L-46 28Z', '#5fb055', 1.2); L([[-46, 0], [46, 0]], '#93d67c', 1.4); }); else R(CX - 220, CY - 120, 440, 290, 24, r.ing[0] === 'banhmi' ? '#f3cc8c' : '#fffaf0', 6); inside(150, 60, CY + 30); }
      else { shadow(CX, CY + 110, 280, 30); E(CX, CY + 20, 290, 118, '#ffc9bd', 6); E(CX, CY + 12, 226, 86, '#fffdf8', 5); inside(160, 54, CY + 8); }
      for (const i of s.it) { if (!i.in) { shadow(i.hx, i.hy + 66, 66, 13, 0.14); E(i.hx, i.hy + 52, 82, 26, '#fff6e4', 5); } } for (const i of s.it) { const u = i.in, x = u ? lerp(i.sx, CX, u) : i.x, y = u ? lerp(i.sy, CY - 6, u) - Math.sin(u * Math.PI) * 90 : i.y; if (u < 0.8) { drawIng(i.k, x, y, (i === s.g ? 1.75 : 1.5) * (1 - u * 0.4), { rot: u * 3 }); if (!u && i !== s.g) label(ING[i.k].ten, i.hx, i.hy + 94, 24); } }
    },
    hand: (s, u) => { const i = s.it.find(i => !i.in) || s.it[0], v = clamp(u * 1.5 - 0.2); return [lerp(i.hx, CX, v), lerp(i.hy, CY - 20, v) + 10, v > 0 && v < 1]; }, prog: s => s.it.filter(i => i.in).length / s.it.length,
  },
  // 13. Khuấy: xoay vòng tròn, nước đổi màu theo tay
  khuay: {
    init(s) { s.a = 0; s.t0 = 0; s.w = 0.6; },
    up(s) { if (P.down) { const a = Math.atan2((P.y - (CY - 10)) * 2.2, P.x - CX), b = Math.atan2((P.py - (CY - 10)) * 2.2, P.px - CX); let d = a - b; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; if (!P.just && Math.hypot(P.x - CX, P.y - CY) > 18) { s.t0 += Math.min(Math.abs(d), 0.5); s.w += d; if (Math.abs(d) > 0.02) sfx('khuay', 0.2); } } if (s.t0 >= tune.stirTurns * TAU) finish(s, 1); },
    draw(s, r, t) {
      const p = clamp(s.t0 / (tune.stirTurns * TAU)), c = mix(s.luoc ? '#e4f3ee' : '#e9f3e6', s.luoc ? '#fff0c0' : tint(r), Math.min(1, p * 1.25)); flames(CX, CY + 198, 400, t); potBack(CX, CY - 20, 1, true); E(CX, CY - 6, 180, 52, c, 4); g.globalAlpha *= 0.45; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(CX, CY - 6, 60 + i * 44, 16 + i * 13, 0, s.w + i, s.w + i + 1.6); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); } g.globalAlpha /= 0.45;
      const ks = s.luoc ? ['pasta'] : r.ing.filter(k => !INVIS[k] && ING[k].shape !== 'bao'); if (ks.length) for (let i = 0; i < 12; i++) { const w = i * 2.4 + s.w * (0.5 + (i % 3) * 0.12), d = Math.sqrt((i + 0.6) / 12); piece(ks[i % ks.length], CX + Math.cos(w) * 150 * d, CY - 6 + Math.sin(w) * 38 * d + Math.sin(t * 4 + i) * 2, 1.45, w, p); } for (let i = 0; i < p * 9; i++) { const u = (t * 1.6 + i * 0.37) % 1; E(CX + Math.cos(i * 4.2) * 140, CY - 6 + Math.sin(i * 4.2) * 32, 9 * u, 6 * u, light(c, 0.5), 2); }
      const lx = P.down ? CX + clamp(P.x - CX, -150, 150) : CX + Math.cos(s.w) * 90, ly = P.down ? CY - 6 + clamp((P.y - CY) * 0.35, -36, 36) : CY - 6 + Math.sin(s.w) * 24; at(lx, ly, 1, 0.3, () => { R(-10, -240, 20, 236, 10, '#d9a05a', 5); E(0, -4, 28, 17, '#d9a05a', 5); }); potFront(CX, CY - 20, p > 0.75 ? 'sao' : P.down ? 'vui' : 'cho', t); steam(CX, CY - 60, 200, t, 0.25 + p * 0.5);
    },
    hand: (s, u) => [CX + Math.cos(u * TAU * 1.5) * 130, CY + Math.sin(u * TAU * 1.5) * 60, 1], prog: s => s.t0 / (tune.stirTurns * TAU),
  },
  // 14. Xào: hất lên cho nguyên liệu bay
  xao: {
    init(s, r) { s.n = 0; s.air = 0; s.h = 0; s.base = null; const q = rnd(r.seed), ks = r.ing.filter(k => !/^(muoi|duong|xidau|mat|sua|suadac|bobeo)$/.test(k)); s.p = Array.from({ length: 16 }, (_, i) => ({ k: (ks.length ? ks : r.ing)[i % (ks.length || r.ing.length)], x: (q() - 0.5) * 270, y: (q() - 0.5) * 46, v: 0.75 + q() * 0.5, r: q() * 6 })); },
    up(s) { if (s.air) { s.air += STEP * 1.5; if (s.air >= 1) { s.air = 0; sfx('xeo'); shake(4); if (s.n >= tune.tosses) finish(s, 1); } } if (P.just) s.base = P.y; if (P.down) { s.base = Math.max(s.base ?? P.y, P.y); if (!s.air && s.base - P.y > 60) { s.air = 0.01; s.n++; s.base = P.y; sfx('vut'); } if (P.y > P.py) s.base = P.y; } if (steps % 14 === 0) sfx('xeo', 0.2, 0.35); },
    draw(s, r, t) { const p = clamp(s.n / tune.tosses), up = Math.sin(s.air * Math.PI); flames(CX, CY + 222, 360, t, 1.1); wok(CX, CY + 40 - up * 34, s.air ? 'wow' : p > 0.7 ? 'vui' : 'cho', t, () => { s.p.filter(q => !s.air).sort((a, b) => a.y - b.y).forEach(q => piece(q.k, CX + q.x, CY + 44 + q.y, 1.85, q.r, p)); }); if (s.air) s.p.forEach(q => piece(q.k, CX + q.x * (1 + up * 0.15), CY + 34 + q.y - up * 250 * q.v, 1.85, q.r + s.air * 6 * q.v, p)); steam(CX, CY - 20, 220, t, 0.3 + p * 0.3); },
    hand: (s, u) => { const v = clamp(u * 2 - 0.4); return [CX + 120, CY + 130 - v * 200, v > 0 && v < 1]; }, prog: s => s.n / tune.tosses,
  },
  // 15. Chiên: chờ vàng rồi chạm để lật, hai mặt
  chien: {
    init(s, r) { const one = s.lat === 'banh', n = one ? 1 : 3; s.one = one; s.b = Array.from({ length: n }, (_, i) => ({ x: CX + (one ? 0 : (i - 1) * 150), y: CY + 26 + (i === 1 && !one ? 34 : 0), c: -i * 0.35, side: 0, fl: 0, out: 0, col: 0 })); s.q0 = 0; },
    up(s) { for (const b of s.b) { if (b.out) { b.out = Math.min(1, b.out + STEP * 2.5); continue; } if (b.fl) { b.fl += STEP * 3; if (b.fl >= 1) b.fl = 0; continue; } b.c += STEP / tune.fryTime; const hit = P.just && near(b.x, b.y, s.one ? 230 : 86); if (b.c > 1.65 || (hit && b.c > 0.35)) { s.q0 += zoneQ(b.c, 1 - 0.2 * tol(), 1 + 0.26 * tol()); sfx(b.c < 1.35 && b.c > 0.75 ? 'ding' : 'xeo'); b.col = b.c; pop(b.x, b.y, 'lua'); b.c = 0; b.side++; if (b.side === 2) b.out = 0.01; else b.fl = 0.01; if (hit) P.just = false; } } if (steps % 12 === 0) sfx('xeo', 0.2, 0.3); if (s.b.every(b => b.out >= 1)) finish(s, s.q0 / (s.b.length * 2)); },
    draw(s, r, t) {
      const fk = r.kind === 'an' && r.arch === 'chien' ? fryKey(r) : 'bot', shaped = /^(tom|dui|ca|xucxich|trung|khoi)$/.test(fk === 'bot' ? '' : ING[fk].shape); const cook = c => { c = Math.max(0, c); const raw = s.lat === 'banh' ? batter(r) : mix(mainColor(r), '#fff0d0', 0.45); return c < 1 ? mix(raw, '#f0a733', c) : mix('#f0a733', '#6a3c22', (c - 1) * 1.2); }; shadow(CX, CY + 190, 390, 18); R(CX - 370, CY - 92, 740, 274, 44, '#fff3dc', 6); for (const d of [-1, 1]) for (const v of [-62, 150]) E(CX + d * 336, CY + v, 11, 11, '#ff8f7a', 4); g.globalAlpha *= 0.55 + 0.15 * Math.sin(t * 7); E(CX, CY + 44, 332, 134 + 22, '#ffb03a', 0); g.globalAlpha = 1; R(CX + 270, CY + 34, 250, 44, 20, '#c9743a', 6); E(CX, CY + 40, 310, 142, '#4c5260', 7); E(CX, CY + 30, 276, 116, '#6b7284', 4); E(CX, CY + 34, 262, 106, '#f2cf7a', 0); g.globalAlpha *= 0.5; E(CX - 90, CY - 20, 90, 18, '#fff2c0', 0, -0.15); g.globalAlpha /= 0.5; for (let i = 0; i < 16; i++) { const u = (t * 2.2 + i * 0.31) % 1; E(CX + Math.cos(i * 2.4) * 232, CY + 34 + Math.sin(i * 2.4) * 90, 8 * u, 6 * u, '#ffe9a6', 2); }
      for (const b of s.b) { const jump = Math.sin(b.fl * Math.PI) * 130 + (b.out ? b.out * 240 : 0), sq = b.fl ? Math.abs(Math.cos(b.fl * Math.PI)) : 1, w = s.one ? 190 : 62, h = s.one ? 78 : 44, col = cook(b.c), a = b.out ? 1 - b.out : 1; g.globalAlpha *= a; const good = b.c > 1 - 0.2 * tol() && b.c < 1 + 0.26 * tol() && !b.fl && !b.out; if (good) { g.globalAlpha *= 0.65 + 0.3 * Math.sin(t * 12); E(b.x, b.y, w + 20, h + 20, '#fff36a', 0); g.globalAlpha = a; } if (s.lat === 'vien') { E(b.x, b.y - jump, w * 0.95, w * 0.9 * (0.4 + sq * 0.6), b.fl ? cook(b.col) : col, 5); shine(b.x - 20, b.y - jump - 22, 12, 7); } else if (s.lat === 'cuon') R(b.x - w, b.y - jump - 26 * sq, w * 2, 52 * sq + 4, 26, b.fl ? cook(b.col) : col, 5); else if (!s.one && shaped) at(b.x, b.y - jump, 1.85, 0, () => { g.scale(1, Math.max(0.12, sq)); LK = 0.7; fried(fk, b.fl ? cook(b.col) : col, clamp(b.fl ? b.col : b.c, 0.01, 1.6), false); LK = 1; }); else C(`M${b.x - w} ${b.y - jump + 4} C${b.x - w} ${b.y - jump - h * 1.2 * sq} ${b.x + w} ${b.y - jump - h * 1.3 * sq} ${b.x + w} ${b.y - jump} C${b.x + w} ${b.y - jump + h * 1.2 * sq} ${b.x - w} ${b.y - jump + h * 1.3 * sq} ${b.x - w} ${b.y - jump + 4}Z`, b.fl ? cook(b.col) : col, 5); if (!b.fl && !(shaped && ING[fk].shape === 'ca')) face(b.x - (shaped && ING[fk].shape === 'tom' ? 26 : 0), b.y - jump - (shaped && ING[fk].shape === 'tom' ? 16 : 0), s.one ? 1.1 : shaped ? 0.52 : 0.6, b.c > 1.3 ? 'lo' : good ? 'wow' : 'cho', t); g.globalAlpha = 1; }
      const c = s.b.find(b => !b.out); if (c) gauge(CX, CY + 226, 420, Math.max(0, c.c) / 1.65, (1 - 0.2 * tol()) / 1.65, (1 + 0.26 * tol()) / 1.65); steam(CX, CY - 40, 260, t, 0.35);
    },
    hand: (s, u) => { const b = s.b.filter(b => !b.out && !b.fl).sort((a, b) => b.c - a.c)[0] || s.b[0]; return [b.x + 10, b.y + 10, b.c > 0.85 && u % 0.4 > 0.2]; }, prog: s => s.b.reduce((a, b) => a + b.side, 0) / (s.b.length * 2),
  },
  // 16. Hấp: kim tới vùng xanh thì mở nắp
  hap: {
    init(s) { s.v = 0; s.open = 0; s.h = 0.13 * tol(); },
    up(s) { if (s.open) { s.open += STEP * 1.6; if (s.open > 1) finish(s, s.q1); return; } s.v += STEP / tune.steamTime; if (steps % 40 === 0) sfx('hoi', 0.2, 0.3 + s.v * 0.4); if ((P.just && P.y > 150 && s.v > 0.12) || s.v >= 1) { s.q1 = zoneQ(s.v, 0.7 - s.h, 0.7 + s.h); s.open = 0.01; sfx(s.q1 === 1 ? 'ding' : 'tung'); pop(CX, CY - 40, 'hoi'); } },
    draw(s, r, t) { const o = s.open, mood = o ? (s.q1 === 1 ? 'sao' : 'vui') : s.v > 0.7 + s.h ? 'lo' : 'cho'; shadow(CX, CY + 176, 280, 24); at(CX, CY + 30, 1, 0, () => { C('M-230 0 L-218 120 C-140 160 140 160 218 120 L230 0Z', '#dba55c', 7); L([[-226, 42], [-110, 70], [0, 76], [110, 70], [226, 42]], '#b87c38', 8); E(0, 0, 230, 72, '#f0c987', 7); E(0, 0, 196, 56, '#fff2d2', 5); face(0, 112, 1.2, mood, t); }); drawDish(r, CX, CY + 2, r.arch === 'xoi' ? 0.95 : r.arch === 'banhbao' ? 1.15 : 1, { garnish: false }); steam(CX, CY - 40, 300, t, 0.3 + s.v * 0.5); if (o < 0.9) { const y = CY + 20 - o * 260 + (s.v > 0.5 && !o ? Math.sin(t * 40) * 2 : 0); g.globalAlpha *= 1 - o; at(CX + o * 160, y, 1, o * 0.5, () => { C('M-228 10 C-200 -120 200 -120 228 10 C120 60 -120 60 -228 10Z', '#eec080', 7); for (const d of [-0.5, 0, 0.5]) L([[d * 330, 22 - Math.abs(d) * 20], [d * 130, -78]], '#c98f4a', 6); R(-26, -112, 52, 30, 14, '#d9614c', 6); }); g.globalAlpha /= 1 - o; } gauge(CX, CY + 232, 460, s.v, 0.7 - s.h, 0.7 + s.h); },
    hand: (s, u) => [CX + 20, CY - 30, s.v > 0.62 && u % 0.4 > 0.2], prog: s => s.open ? 1 : s.v * 0.9,
  },
  // 17. Nướng: quạt than giữ lửa ở vùng xanh
  nuong: {
    init(s, r) { s.h = 0.3; s.c = 0; s.ok = 0; s.all = 0; s.fx = CX; s.dir = 0; },
    up(s) { s.h = Math.max(0.05, s.h - STEP * 0.2); if (P.down) { const d = P.x - P.px; s.fx = P.x; s.h = Math.min(1, s.h + Math.min(60, Math.abs(d)) * 0.00062); if (Math.abs(d) > 5) sfx('vut', 0.25, 0.4); } const a = 0.5 - 0.02, lo = 0.5 - 0.17 * tol(), hi = 0.5 + 0.2 * tol(), g1 = s.h > lo && s.h < hi; s.all += STEP; if (g1) s.ok += STEP; s.c += STEP / tune.grillTime * (g1 ? 1 : s.h > hi ? 0.9 : 0.35); if (steps % 13 === 0) sfx('xeo', 0.2, 0.15 + s.h * 0.4); if (s.c >= 1) finish(s, clamp(s.ok / s.all * 1.35)); },
    draw(s, r, t) { const ks = visible(r), p = clamp(s.c); shadow(CX, CY + 190, 330, 26); C(`M${CX - 330} ${CY + 40} L${CX + 330} ${CY + 40} L${CX + 280} ${CY + 180} L${CX - 280} ${CY + 180}Z`, '#5a5f6e', 7); R(CX - 300, CY + 20, 600, 44, 12, mix('#6a3a2a', '#ff7a35', s.h), 5); fire(CX, CY + 28, 580, t, 26 + s.h * 86, 11); R(CX - 306, CY + 22, 612, 42, 12, mix('#6a3a2a', '#ff7a35', s.h), 5); for (let i = 0; i < 9; i++) E(CX - 264 + i * 66, CY + 40, 24, 11, mix('#4a2f2a', i % 2 ? '#ffb04a' : '#ff8a3a', clamp(s.h * (0.8 + 0.25 * Math.sin(t * 5 + i)))), 3); face(CX, CY + 122 + bob(t), 1.3, s.h > 0.75 ? 'lo' : s.h > 0.33 ? 'vui' : 'cho', t); for (let i = 0; i < 9; i++) L([[CX - 288 + i * 72, CY - 60], [CX - 288 + i * 72, CY + 16]], '#3c404c', 7); if (r.arch === 'xien') for (let i = 0; i < 3; i++) { const y = CY - 82 + i * 38; L([[CX - 300, y], [CX + 300, y]], LINE, 13); L([[CX - 300, y], [CX + 300, y]], '#e6c07a', 7); for (let j = 0; j < 8; j++) piece(ks[(j + i) % ks.length], CX - 200 + j * 58, y, 1.75, 0.2, p * 1.5); } else { for (const d of [-1, 1]) drawIng(main(r), CX + d * 130, CY - 58, 2.2, { cook: p, rot: d * 0.1, marks: p }); } steam(CX, CY - 110, 340, t, 0.2 + s.h * 0.6); at(P.down ? clamp(P.x, 160, 1120) : CX + 390, CY + 70, 1, Math.sin(P.x * 0.03) * 0.3, () => { C('M-12 40 C-96 0 -84 -96 0 -104 C84 -96 96 0 12 40Z', '#f7d488', 6); for (const a of [-0.7, 0, 0.7]) L([[0, 34], [Math.sin(a) * 88, -78 + Math.abs(a) * 30]], '#d9a05a', 5); R(-12, 32, 24, 74, 10, '#c9743a', 5); }); at(172, CY + 20, 1, 0, () => { R(-22, -140, 44, 280, 22, '#fff6e4', 6); const y = v => 128 - v * 256, lo = 0.5 - 0.17 * tol(), hi = 0.5 + 0.2 * tol(); R(-16, y(hi), 32, y(lo) - y(hi), 10, '#6fcf5a', 0); C(`M-20 ${y(s.h)} L-54 ${y(s.h) - 17} L-54 ${y(s.h) + 17}Z`, '#ff5a4a', 4); L([[-20, y(s.h)], [18, y(s.h)]], LINE, 6); }); },
    hand: (s, u) => [CX + Math.sin(u * TAU * 2) * 170, CY + 90, s.h < 0.5], prog: s => s.c,
  },
  // 18. Lò nướng: xoay núm tới ngôi sao, rồi chờ vàng và chạm mở lò
  lo: {
    init(s) { s.ph = 0; s.a = -2.2; s.aim = 0.7; s.hold = 0; s.v = 0; s.open = 0; s.h = 0.14 * tol(); s.kx = CX + 330; s.ky = CY + 30; },
    up(s) {
      if (s.ph === 0) { if (P.down && !P.just) { let d = Math.atan2(P.y - s.ky, P.x - s.kx) - Math.atan2(P.py - s.ky, P.px - s.kx); if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; if (near(s.kx, s.ky, 260)) { s.a = clamp(s.a + clamp(d, -0.3, 0.3), -2.4, 2.4); if (Math.abs(d) > 0.03) sfx('cham', 0.1, 0.4); } } if (Math.abs(s.a - s.aim) < 0.26 * tol()) { s.hold += STEP; if (s.hold > 0.35 || !P.down) { s.ph = 1; s.a = s.aim; sfx('ding'); cur.lock = 0.35; say(s.t2 = 'Kim tới vùng xanh thì chạm mở lò'); } } else s.hold = 0; return; }
      if (s.open) { s.open += STEP * 1.4; if (s.open > 1) finish(s, s.q1); return; }
      s.v += STEP / tune.bakeTime; if ((P.just && P.y > 150 && s.v > 0.15) || s.v >= 1) { s.q1 = zoneQ(s.v, 0.7 - s.h, 0.7 + s.h); s.open = 0.01; sfx('ding'); pop(CX - 90, CY, 'hoi'); }
    },
    draw(s, r, t) {
      shadow(CX, CY + 190, 480, 26); R(CX - 440, CY - 180, 880, 364, 40, '#ff8f7a', 7); R(CX - 400, CY - 130, 580, 270, 26, '#5a3a34', 6); const w = clamp(s.v * 1.3), bx = CX - 110, by = CY + 26; R(CX - 386, CY - 116, 552, 242, 18, mix('#7a4a3a', '#ffb84d', s.ph ? 0.75 : 0.15), 0); for (const y of [CY + 74]) L([[CX - 380, y], [CX + 160, y]], '#d9c9c0', 7); const cr = clamp(s.v / 0.7);
      at(bx, by, 0.9 + 0.2 * w, 0, () => { g.save(); drawDish(r, 0, 0, 1.15, { garnish: false }); g.restore(); }); g.globalAlpha *= 0.62 * (1 - cr); R(CX - 386, CY - 116, 552, 242, 18, '#fff0d0', 0); g.globalAlpha = 1; if (s.v > 0.84) { g.globalAlpha *= (s.v - 0.84) * 3; R(CX - 386, CY - 116, 552, 242, 18, '#5a3020', 0); g.globalAlpha = 1; }
      g.globalAlpha *= 0.28; C(`M${CX - 340} ${CY - 110} L${CX - 250} ${CY - 110} L${CX - 350} ${CY + 110} L${CX - 384} ${CY + 110} L${CX - 384} ${CY + 20}Z`, '#fff', 0); g.globalAlpha = 1; if (s.open) { g.globalAlpha *= 1 - s.open; R(CX - 400, CY - 130 + s.open * 250, 580, 270 * (1 - s.open * 0.9), 26, null, 8); g.globalAlpha = 1; steam(bx, CY - 60, 260, t, 0.8); }
      const near0 = Math.abs(s.a - s.aim) < 0.26 * tol(); E(s.kx, s.ky, 86, 86, '#fff6e4', 6); star(s.kx + Math.sin(s.aim) * 74, s.ky - Math.cos(s.aim) * 74, 25, near0 ? '#6fcf5a' : '#ffcb2e', 4); at(s.kx, s.ky, 1, s.a, () => { E(0, 0, 52, 52, '#d9614c', 6); R(-8, -50, 16, 48, 7, '#fff', 4); }); face(s.kx, CY - 118, 0.85, s.ph ? (s.v > 0.84 ? 'lo' : 'vui') : 'cho', t); if (s.ph) gauge(CX, CY + 232, 460, s.v, 0.7 - s.h, 0.7 + s.h);
    },
    hand: (s, u) => { if (s.ph) return [CX - 90, CY + 10, s.v > 0.62 && u % 0.4 > 0.2]; const a = lerp(s.a, s.aim, clamp(u * 1.4)); return [s.kx + Math.sin(a) * 66, s.ky - Math.cos(a) * 66, u > 0.05 && u < 0.95]; }, prog: s => s.ph ? 0.4 + s.v * 0.6 : 0,
  },
  // 19. Rắc: kéo lọ lắc trên món
  rac: {
    init(s) { s.v = 0; s.p = []; },
    up(s) { if (P.down && P.y > 150) { const m = Math.hypot(P.x - P.px, P.y - P.py); s.v += STEP * (0.35 + Math.min(1, m / 8)); if (steps % 3 === 0 && s.p.length < 90) { s.p.push({ x: clamp(P.x + (rng() - 0.5) * 70, CX - 170, CX + 170), y: P.y + 30, ty: CY + 30 + (rng() - 0.5) * 60 - (r0().arch === 'com' ? 30 : 0), r: rng() * 6 }); sfx('rac', 0.09, 0.5); } } for (const q of s.p) if (q.y < q.ty) q.y = Math.min(q.ty, q.y + 13); if (s.v >= tune.sprinkleTime) finish(s, 1); },
    draw(s, r, t) { drawDish(r, CX, r.kind === 'uong' ? CY + 20 : CY + 30, r.kind === 'uong' ? 1.7 : 1.9, { garnish: s.v > tune.sprinkleTime * 0.55 }); const i = ING[s.k]; for (const q of s.p) if (r.kind === 'an' || q.y < q.ty) at(q.x, q.y, 1, q.r, () => R(-6, -3, 12, 7, 3, q.r > 3 ? i.a : i.b, 1.5)); const x = P.down ? P.x : CX + 170, y = P.down ? P.y - 20 : CY - 130; at(x, y, 1, 2.75 + (P.down ? Math.sin(t * 30) * 0.12 : 0), () => { R(-30, -44, 60, 92, 14, '#fff', 6); R(-34, -66, 68, 30, 12, '#d9614c', 6); for (const u of [-14, 0, 14]) E(u, -56, 3.5, 3.5, LINE, 0); drawIng(s.k, 0, 6, 0.5); }); },
    hand: (s, u) => [CX + Math.sin(u * TAU * 2) * 130, CY - 90, 1], prog: s => s.v / tune.sprinkleTime,
  },
  // 20. Rót: giữ để rót, thả ở vạch
  rot: {
    init(s) { s.v = 0; s.aim = 0.78; s.lock = true; s.pour = 0; },
    up(s) { if (!P.down) s.lock = false; const on = P.down && !s.lock && P.y > 120; s.pour = lerp(s.pour, on ? 1 : 0, 0.15); if (on) { s.v = Math.min(1.05, s.v + STEP * s.aim / tune.pourTime); if (steps % 5 === 0) tone(300 + s.v * 420, 0.08, 'sine', 0.1); sfx('nuoc', 0.12, 0.4); if (s.v >= 1.05) finish(s, 0.5); } else if (s.v > s.aim - 0.13 * tol() && !P.down) finish(s, zoneQ(s.v, s.aim - 0.075 * tol(), s.aim + 0.075 * tol())); },
    draw(s, r, t) {
      const c = tint(r), v = s.v, ly = s.vao === 'ly', x = CX - 40, col = s.vao === 'khuon' ? batter(r) : c; let y1, y2, mat, mood = v > s.aim + 0.1 ? 'lo' : P.down && s.pour > 0.4 ? 'wow' : 'cho';
      if (ly) { const ty = GL[r.arch], K = ty === 'cup' ? 2.5 : 2.2, gl = GLASS[ty], S0 = 0.96; y1 = CY + 40 - gl[2] / 2 * K; at(x, CY + 40, K, 0, () => { const solid = ty === 'cup' || ty === 'mug'; drawGlass(solid ? (ty === 'cup' ? 'small' : 'jar') : ty, Math.min(1, v) * S0, col, { v: VESSEL[(r.seed >> 3) % 6] }); }); const G = GLASS[ty === 'cup' ? 'small' : ty === 'mug' ? 'jar' : ty], H = G[2]; y1 = CY + 40 - H / 2 * K; const yL = CY + 40 + (H / 2 - 6 - (H - 18) * s.aim * S0) * K; y2 = CY + 40 + (H / 2 - 6 - (H - 18) * Math.min(1, v) * S0) * K; mat = [CY + 70, 1.15]; g.setLineDash([14, 10]); L([[x - G[0] * K - 36, yL], [x + G[0] * K + 36, yL]], LINE, 11); L([[x - G[0] * K - 36, yL], [x + G[0] * K + 36, yL]], '#4cb944', 6); g.setLineDash([]); star(x - G[0] * K - 58, yL, 20, '#ffcb2e', 4); }
      else { const w = 190, H = 200, by = CY + 170, tp = by - H; y1 = tp; shadow(x, by + 6, 210, 22); g.globalAlpha *= 0.55; R(x - w, tp, w * 2, H, 34, '#e6f8fc', 0); g.globalAlpha = 1; if (v > 0.01) { g.save(); g.beginPath(); g.roundRect(x - w + 6, tp + 6, w * 2 - 12, H - 12, 30); g.clip(); g.fillStyle = col; g.fillRect(x - w, by - H * v * 0.94, w * 2, H); if (s.vao === 'to') { const ks = visible(r); for (let i = 0; i < 9; i++) { const u = i < 3 ? -158 + i * 32 : i < 6 ? 94 + (i - 3) * 32 : (i - 7) * 44, sy = by - H * v * 0.94 + 14; if (i < 6 || sy < by - 118) piece(ks[i % ks.length], x + u, Math.min(by - 24, sy) + Math.sin(t * 3 + i) * 2, 1.4, i * 0.5 - 1); } } g.restore(); } y2 = by - H * v * 0.94; R(x - w, tp, w * 2, H, 34, null, 7); mat = [by - 62, 1.25]; const yL = by - H * s.aim * 0.94; g.setLineDash([14, 10]); L([[x - w - 30, yL], [x + w + 30, yL]], LINE, 11); L([[x - w - 30, yL], [x + w + 30, yL]], '#4cb944', 6); g.setLineDash([]); star(x - w - 52, yL, 20, '#ffcb2e', 4); }
      const px = x + 176, py = y1 - 74; if (s.pour > 0.3) { const ro = -0.15 - s.pour * 0.85, tx = px + 0.9 * (-96 * Math.cos(ro) + 78 * Math.sin(ro)), ty = py + 0.9 * (-96 * Math.sin(ro) - 78 * Math.cos(ro)), yb = Math.max(ty + 50, y2); for (const [c2, w2] of [[LINE, 25], [col, 17], [light(col, 0.5), 5]]) { g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(x + 10, ty + 2, x + 8, ty + 44); g.lineTo(x + 8, yb); g.lineWidth = w2 * s.pour; g.strokeStyle = c2; g.lineCap = g.lineJoin = 'round'; g.stroke(); } for (const d of [-1, 1]) E(x + 8 + d * 20, yb - 2, 11 + Math.sin(t * 14 + d) * 3, 6, light(col, 0.5), 0); if (steps % 4 === 0 && P.down) drop(x + 8, y2, col); }
      faceOn(x, mat[0], mat[1], mood, t, v > 0.35 ? col : '#ffffff'); // mặt nằm ở thành ngoài nên vẽ sau dòng nước
      at(px, py, 0.9, -0.15 - s.pour * 0.85, () => { g.beginPath(); g.arc(78, 4, 40, -1.4, 1.4); g.lineWidth = 27; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 16; g.strokeStyle = '#ffc94d'; g.stroke(); C('M-60 -70 L-104 -88 L-78 -40 L-76 74 C-70 96 70 96 76 74 L70 -70Z', '#ffc94d', 7); E(4, 12, 34, 34, col, 5); });
    },
    hand: (s, u) => [CX + 140, CY + 40, s.v < s.aim], prog: s => s.v / s.aim,
  },
  // 21. Lắc: kéo lên xuống
  lac: {
    init(s) { s.n = 0; s.dir = 0; s.y = CY + 20; s.ac = 0; },
    up(s) { if (P.down) { const d = P.y - P.py; s.y = lerp(s.y, clamp(P.y, CY - 110, CY + 100), 0.5); if (Math.abs(d) > 1) { const k = Math.sign(d); if (k !== s.dir) { if (s.ac > 40) { s.n++; sfx('lac'); } s.ac = 0; s.dir = k; } s.ac += Math.abs(d); if (s.ac > 150) { s.n++; s.ac = -150; sfx('lac'); } } } else s.y = lerp(s.y, CY + 20, 0.1); if (s.n >= tune.shakes) finish(s, 1); },
    draw(s, r, t) { const c = liquid(r), p = clamp(s.n / tune.shakes); shadow(CX, Math.max(CY + 192, s.y + 172), clamp(118 - (CY + 20 - s.y) * 0.25, 70, 124), 18); at(CX, s.y, 1, P.down ? Math.sin(s.y * 0.06) * 0.16 : 0, () => { C('M-92 -80 L92 -80 L112 150 C112 176 -112 176 -112 150Z', '#eaf7fb', 7); C('M-84 -26 L84 -26 L98 140 C90 158 -90 158 -98 140Z', mix(light(c, 0.2), c, p), 0); for (let i = 0; i < 10; i++) E(Math.cos(i * 2.3 + s.n) * 66, 50 + Math.sin(i * 1.7 + s.n * 2) * 70, 9, 9, i % 3 ? light(c, 0.5) : '#fff', 0); C('M-98 -80 L98 -80 L78 -150 L-78 -150Z', '#e8715a', 7); R(-42, -190, 84, 44, 16, '#c9553f', 7); faceOn(0, 56, 1.45, P.down ? 'wow' : p > 0.6 ? 'vui' : 'cho', t, c); }); if (P.down) for (const d of [-1, 1]) { L([[CX + d * 190, s.y - 60], [CX + d * 190, s.y + 60]], '#fff', 9); L([[CX + d * 226, s.y - 30], [CX + d * 226, s.y + 30]], '#fff', 9); } },
    hand: (s, u) => [CX + 60, CY + 20 + Math.sin(u * TAU * 3) * 95, 1], prog: s => s.n / tune.shakes,
  },
  // 22. Ép: kéo cần xuống
  ep: {
    init(s) { s.n = 0; s.y = 0; s.arm = true; s.g = false; },
    up(s) { const hx = CX + 250, hy = CY - 150 + s.y * 210; if (P.just && near(hx, hy, 170)) { s.g = true; s.py = P.y - s.y * 210; } if (!P.down) s.g = false; s.y = s.g ? clamp((P.y - s.py) / 210) : Math.max(0, s.y - STEP * 4); if (s.y > 0.88 && s.arm) { s.arm = false; s.n++; sfx('ep'); shake(6); for (let i = 0; i < 6; i++) drop(CX - 30, CY + 60, LIQ[s.k] || ING[s.k].a); if (s.n >= tune.squeezes) finish(s, 1); } if (s.y < 0.35) s.arm = true; },
    draw(s, r, t) { const c = LIQ[s.k] || ING[s.k].a, p = s.n / tune.squeezes, x = CX - 30; shadow(x, CY + 200, 280, 24); R(x - 190, CY + 160, 380, 40, 18, '#d9614c', 6); R(x - 180, CY - 210, 44, 380, 18, '#ff8f7a', 6); R(x - 180, CY - 210, 330, 44, 18, '#ff8f7a', 6); at(x, CY + 118, 1, 0, () => { g.globalAlpha *= 0.6; C('M-70 -40 L70 -40 L56 42 L-56 42Z', '#e6f8fc', 0); g.globalAlpha /= 0.6; if (p) { const y = 38 - 66 * p; C(`M${-55 - 10 * p} ${y} L${55 + 10 * p} ${y} L53 38 L-53 38Z`, c, 0); } C('M-70 -40 L70 -40 L56 42 L-56 42Z', null, 6); }); if (s.y > 0.4) L([[x, CY + 60], [x, CY + 140]], c, 14 * s.y); C(`M${x - 110} ${CY + 10} L${x + 110} ${CY + 10} L${x + 40} ${CY + 66} L${x - 40} ${CY + 66}Z`, '#c9d6de', 6); at(x, CY - 24, 1, 0, () => { g.scale(1 + s.y * 0.28, 1 - s.y * 0.62 - p * 0.12); drawIng(s.k, 0, 0, 1.7); }); const ty = CY - 160 + s.y * 90; R(x - 12, CY - 180, 24, ty - CY + 200, 6, '#b9c7d0', 5); R(x - 92, ty, 184, 40, 14, '#b9c7d0', 6); const hx = CX + 250, hy = CY - 150 + s.y * 210; L([[x, CY - 188], [hx, hy]], LINE, 30); L([[x, CY - 188], [hx, hy]], '#b9c7d0', 19); E(hx, hy, 36, 36, '#ffcb2e', 6); face(hx, hy, 0.42, s.g ? 'vui' : 'cho', t); if (!s.g) { g.globalAlpha *= 0.6; C(`M${hx - 22} ${hy + 60} L${hx} ${hy + 92 + Math.sin(t * 6) * 8} L${hx + 22} ${hy + 60}Z`, '#ff5a4a', 4); g.globalAlpha /= 0.6; } },
    hand: (s, u) => { const v = clamp(u * 1.6 - 0.2); return [CX + 250, CY - 140 + v * 210, v > 0 && v < 1]; }, prog: s => (s.n + s.y * 0.5) / tune.squeezes,
  },
  // 23. Xay: giữ nút tới khi mịn
  xay: {
    init(s) { s.v = 0; s.on = 0; s.lock = true; s.h = 0.13 * tol(); },
    up(s) { if (!P.down) s.lock = false; const on = P.down && !s.lock && P.y > 150; s.on = lerp(s.on, on ? 1 : 0, 0.2); if (on) { s.v += STEP * 0.72 / tune.blendTime; sfx('may', 0.1, 0.5); shake(2); if (s.v >= 1) finish(s, 0.6); } else if (s.v > 0.72 - s.h * 1.4) finish(s, zoneQ(s.v, 0.72 - s.h, 0.72 + s.h)); },
    draw(s, r, t) { const c = r.kind === 'uong' ? liquid(r) : mainColor(r), p = clamp(s.v / 0.72); blender(CX, CY, s.on, t, s.on > 0.3 ? 'wow' : p > 0.8 ? 'vui' : 'cho', () => { const h = 60 + p * 96; C(`M${CX - 100} ${CY + 60 - h} Q${CX} ${CY + 60 - h + s.on * 44} ${CX + 100} ${CY + 60 - h} L${CX + 84} ${CY + 60} L${CX - 84} ${CY + 60}Z`, mix(light(c, 0.35), c, p), 0); for (let i = 0; i < 13; i++) { const w = i * 2.4 + t * 9 * s.on, q = 1 - p; if (q > 0.08) piece(r.ing[i % r.ing.length], CX + Math.cos(w) * 72, CY + 44 - (i % 4) * h / 4.4 + Math.sin(w) * 10, 1.5 * q, w); } for (let i = 0; i < 6; i++) E(CX + Math.cos(i + t * 7 * s.on) * 60, CY + 50 - i * h / 7, 6, 6, light(c, 0.6), 0); }); gauge(CX, CY + 248, 460, s.v, 0.72 - s.h, 0.72 + s.h); },
    hand: (s, u) => [CX + 6, CY + 160, s.v < 0.72], prog: s => s.v / 0.72,
  },
  // 24. Pha trà: nhúng túi trà lên xuống, nước đậm dần
  pha: {
    init(s) { s.n = 0; s.dir = 0; s.ac = 0; s.y = CY - 110; },
    up(s) { if (P.down) { const d = P.y - P.py; s.y = clamp(lerp(s.y, P.y - 30, 0.4), CY - 170, CY + 50); if (Math.abs(d) > 0.5) { const k = Math.sign(d); if (k !== s.dir) { if (s.ac > 40) { s.n += 0.5; sfx('nuoc', 0.05); drop(CX, CY - 40, liquid(r0())); } s.ac = 0; s.dir = k; } s.ac += Math.abs(d); if (s.ac > 170) { s.n += 0.5; s.ac = -170; sfx('nuoc', 0.05); } } } else s.y = lerp(s.y, CY - 110, 0.06); if (s.n >= tune.dips) finish(s, 1); },
    draw(s, r, t) { const p = clamp(s.n / tune.dips), k = r.ing.find(k => /tra|hoa/.test(ING[k].shape)) || r.ing[0], fc = liquid({ ...r, ing: [r.ing[0]] }), c = mix('#dff5fb', fc, p); shadow(CX, CY + 188, 230, 24); g.globalAlpha *= 0.6; R(CX - 170, CY - 90, 340, 270, 60, '#e6f8fc', 0); g.globalAlpha /= 0.6; g.save(); g.beginPath(); g.roundRect(CX - 162, CY - 82, 324, 254, 52); g.clip(); g.fillStyle = c; g.fillRect(CX - 170, CY - 36, 340, 240); g.globalAlpha *= 0.6; for (let i = 0; i < 5; i++) E(CX + Math.sin(t + i * 2) * 80, s.y + 60 + i * 20, 50 * p + 10, 16, fc, 0); g.globalAlpha /= 0.6; g.restore(); const top = Math.max(134, s.y - 128); L([[CX, top], [CX, s.y]], LINE, 5); at(CX, s.y + 50, 1.2, Math.sin(t * 3) * 0.04, () => { C('M-46 -30 L0 -52 L46 -30 L46 46 L-46 46Z', '#fff6e4', 6); g.globalAlpha *= 0.8; R(-34, -4, 68, 42, 9, mix(fc, '#8a5a2a', 0.35), 0); g.globalAlpha /= 0.8; L([[-40, -28], [40, -28]], '#e0cda6', 4); if (/tra/.test(ING[k].shape)) for (let i = 0; i < 9; i++) E(-26 + (i % 5) * 13, 5 + (i > 4 ? 18 : 0) + (i % 2) * 7, 6, 3.4, i % 2 ? '#5f7a34' : '#7a4a26', 0, i); else for (const u of [-18, 18]) piece(k, u, 16, 1, u); }); g.globalAlpha *= 0.35; if (s.y > CY - 80) { g.save(); g.beginPath(); g.rect(CX - 162, CY - 36, 324, 210); g.clip(); g.fillStyle = c; g.fillRect(CX - 162, CY - 36, 324, 210); g.restore(); } g.globalAlpha = 1; R(CX - 170, CY - 90, 340, 270, 60, null, 7); g.beginPath(); g.arc(CX + 172, CY + 44, 56, -1.4, 1.4); g.lineWidth = 32; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 18; g.strokeStyle = '#d3eef6'; g.stroke(); faceOn(CX, CY + 134, 1.1, p > 0.8 ? 'sao' : P.down ? 'vui' : 'cho', t, c); g.beginPath(); g.moveTo(CX, top); g.quadraticCurveTo(CX + 74, top + 44, CX + 132, top + 8); g.lineWidth = 5; g.strokeStyle = LINE; g.stroke(); at(CX + 162, top + 14, 1, 0.12 + Math.sin(t * 2.4) * 0.06, () => { R(-34, -28, 68, 56, 10, '#fff6e4', 5); C('M-20 9 C-13 -17 13 -19 22 -6 C13 15 -8 19 -20 9Z', '#6cc05a', 3.5); L([[-14, 6], [15, -5]], '#d8f5b0', 3); }); E(CX, top, 17, 17, '#ff8f7a', 5); shine(CX - 5, top - 6, 5, 3); steam(CX, CY - 100, 200, t, 0.5); at(CX - 330, CY + 96, 1.05, 0, () => drawGlass('small', 0.86, fc)); star(CX - 330, CY + 14, 21, p > 0.8 ? '#ffcb2e' : '#fff6e4', 4); },
    hand: (s, u) => [CX, CY - 40 + Math.sin(u * TAU * 2) * 80, 1], prog: s => s.n / tune.dips,
  },
  // 25. Cà phê phin: xoay ấm nước thành vòng tròn
  phin: {
    init(s) { s.t0 = 0; s.w = 0; },
    up(s) { if (P.down && !P.just) { const y0 = CY - 90; let d = Math.atan2((P.y - y0) * 1.8, P.x - CX) - Math.atan2((P.py - y0) * 1.8, P.px - CX); if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; if (Math.abs(d) > 0.01) { s.t0 += Math.min(0.4, Math.abs(d)); s.w += d; sfx('nuoc', 0.12, 0.5); } } if (s.t0 >= tune.stirTurns * TAU) finish(s, 1); },
    draw(s, r, t) { const p = clamp(s.t0 / (tune.stirTurns * TAU)), c = '#5a3220', x = CX + (P.down ? clamp(P.x - CX, -120, 120) * 0.66 : 50), y = P.down ? clamp(P.y, CY - 170, CY - 40) : CY - 110; at(CX, CY + 98, 2, 0, () => drawGlass('small', p * 0.8, r.ing[0] === 'hatdecuoi' || r.ing[0] === 'luamach' ? '#a8763a' : c, {})); if (P.down || p > 0 && p < 1) for (let i = 0; i < 3; i++) { const u = (t * 1.8 + i / 3) % 1; E(CX, CY + 8 + u * 120 * (1 - p * 0.6), 5, 8, c, 0); } R(CX - 150, CY - 10, 300, 24, 12, '#c9d6de', 6); C(`M${CX - 116} ${CY - 100} L${CX + 116} ${CY - 100} L${CX + 96} ${CY - 10} L${CX - 96} ${CY - 10}Z`, '#dfe9ee', 6); face(CX, CY - 46 + bob(t) * 0.5, 0.92, p > 0.7 ? 'vui' : P.down ? 'wow' : 'cho', t); E(CX, CY - 100, 116, 34, '#f2f7fa', 6); E(CX, CY - 98, 98, 25, mix('#8a5a3a', '#4a2a1c', p), 4); g.globalAlpha *= 0.6; for (let i = 0; i < 7; i++) E(CX + Math.cos(i * 0.9 + s.w) * 64, CY - 98 + Math.sin(i * 0.9 + s.w) * 15, 12 * p + 3, 6 * p + 2, '#d9b08a', 0); g.globalAlpha /= 0.6; if (P.down) { g.save(); g.beginPath(); g.moveTo(x + 16, y - 72); g.quadraticCurveTo(x, y - 60, x, CY - 98); g.lineCap = 'round'; for (const [c2, w2] of [[LINE, 15], ['#8fdcf0', 9]]) { g.lineWidth = w2; g.strokeStyle = c2; g.stroke(); } g.restore(); E(x, CY - 97, 17 + Math.sin(t * 13) * 3, 6, '#c9f0fa', 0); } at(x + 134, y - 74, 0.95, -0.35, () => { for (const [c2, w2] of [[LINE, 24], ['#d9614c', 13]]) { g.beginPath(); g.arc(68, 4, 34, -1.35, 1.35); g.lineWidth = w2; g.strokeStyle = c2; g.lineCap = 'round'; g.stroke(); } C('M-60 20 L-118 -30 L-104 -44 L-50 -20Z', '#ff8f7a', 6); C('M-60 -46 L60 -46 L76 56 L-76 56Z', '#ff8f7a', 6); E(0, -47, 30, 10, '#d9614c', 5); E(0, -60, 9, 8, '#ffcb2e', 4); shine(-32, -14, 6, 16, 0.15); }); steam(CX + 40, CY - 130, 160, t, 0.4); },
    hand: (s, u) => [CX + Math.cos(u * TAU * 1.5) * 100, CY - 90 + Math.sin(u * TAU * 1.5) * 50, 1], prog: s => s.t0 / (tune.stirTurns * TAU),
  },
};
function wok(x, y, mood, t, inside, tay = 200) { R(x + 220, y + 6, 30 + tay, 40, 18, '#c9743a', 6); E(x + 232 + tay, y + 26, 6, 6, '#8a4a22', 0); E(x, y, 250, 76, '#7a8194', 7); E(x, y + 6, 214, 58, '#8f96a8', 0); inside(); C(`M${x - 250} ${y} C${x - 226} ${y + 120} ${x - 110} ${y + 166} ${x} ${y + 166} C${x + 110} ${y + 166} ${x + 226} ${y + 120} ${x + 250} ${y} C${x + 210} ${y + 58} ${x + 100} ${y + 78} ${x} ${y + 78} C${x - 100} ${y + 78} ${x - 210} ${y + 58} ${x - 250} ${y}Z`, '#5a6072', 7); g.globalAlpha *= 0.9; at(x, y + 118, 1, 0, () => { E(0, 6, 82, 38, '#aeb6c6', 0); face(0, bob(t), 1.15, mood, t); }); g.globalAlpha /= 0.9; }
function blender(x, y, on, t, mood, inside) { const j = on > 0.2 ? Math.sin(t * 60) * 3 : 0; shadow(x, y + 214, 200, 22); at(j, 0, 1, 0, () => { g.lineCap = 'round'; g.beginPath(); g.arc(x + 104, y - 56, 56, -1.25, 1.25); g.lineWidth = 32; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 19; g.strokeStyle = '#c9d6de'; g.stroke(); g.globalAlpha *= 0.6; C(`M${x - 128} ${y - 170} L${x + 128} ${y - 170} L${x + 90} ${y + 66} L${x - 90} ${y + 66}Z`, '#e6f8fc', 0); g.globalAlpha /= 0.6; inside(); C(`M${x - 128} ${y - 170} L${x + 128} ${y - 170} L${x + 90} ${y + 66} L${x - 90} ${y + 66}Z`, null, 7); L([[x - 98, y - 140], [x - 80, y + 10]], 'rgba(255,255,255,.8)', 11); R(x - 136, y - 200, 272, 36, 14, '#d9614c', 6); C(`M${x - 118} ${y + 66} L${x + 118} ${y + 66} L${x + 152} ${y + 204} L${x - 152} ${y + 204}Z`, '#ff8f7a', 7); face(x, y + 96 + bob(t) * 0.6, 0.95, mood, t); E(x, y + 170, 34, 24 - on * 5, on > 0.3 ? '#6fcf5a' : '#ffcb2e', 6); }); }
