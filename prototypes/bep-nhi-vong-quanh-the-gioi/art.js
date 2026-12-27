// PROTOTYPE - NOT FOR PRODUCTION
// Toàn bộ hình vẽ bằng mã: nguyên liệu, miếng cắt, món thành phẩm, đồ uống, khách thú, dụng cụ.
'use strict';
let g = null;                       // ngữ cảnh canvas đang vẽ (đổi tạm khi vẽ icon vào bộ nhớ đệm)
const LINE = '#5a3422';
const TAU = Math.PI * 2;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); t = Math.max(0, Math.min(1, t)); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = 0.2) => mix(c, '#4a1f10', t), light = (c, t = 0.3) => mix(c, '#ffffff', t);
const hash = s => { let h = 7; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lum = c => { const [r, v, b] = hex(c); return r * 0.3 + v * 0.59 + b * 0.11; };
let LK = 1;                         // hệ số nét viền: hình phóng to vẫn giữ nét vừa mắt

// ---- Bút vẽ -------------------------------------------------------------------------------
// Mọi hình có viền đều được tô khối: sáng ở góc trên trái, đậm dần xuống dưới. Dải màu dựng
// trong ô 1x1 rồi phóng theo hình, nên mỗi màu chỉ tạo một lần.
const UG = new Map();
const shadeOf = c => { const [r, v, b] = hex(c), t = [r * 0.87, v * 0.68, b * 0.72]; return '#' + t.map(q => Math.round(q).toString(16).padStart(2, '0')).join(''); };
const memo = fn => { const m = new Map(); return c => { let v = m.get(c); if (v === undefined) { if (m.size > 900) m.clear(); m.set(c, v = fn(c)); } return v; }; };
const lineOf = memo(c => mix(LINE, shadeOf(c), lum(c) > 215 ? 0.12 : 0.26));   // viền ngả theo màu của hình
const tones = memo(c => { const L0 = lum(c), sh = shadeOf(c); return [light(c, L0 > 225 ? 0.6 : 0.4), light(c, 0.1), c, mix(c, sh, L0 > 225 ? 0.22 : 0.5), mix(c, sh, L0 > 225 ? 0.42 : 0.86)]; });
function ug(kind, c) {
  const k = kind + c; let q = UG.get(k); if (q) return q; if (UG.size > 1200) UG.clear(); const [hi, a, m, d, e] = tones(c);
  if (kind === 'o') { q = g.createRadialGradient(-0.36, -0.46, 0.02, -0.1, -0.12, 1.16); q.addColorStop(0, hi); q.addColorStop(0.3, a); q.addColorStop(0.55, m); q.addColorStop(0.86, d); q.addColorStop(0.97, e); q.addColorStop(1, d); }
  else if (kind === 'l') { q = g.createLinearGradient(0, -1, 0, 1); q.addColorStop(0, d); q.addColorStop(0.3, m); q.addColorStop(0.75, a); q.addColorStop(1, hi); }      // lòng đĩa, mặt nước: tối ở mép xa
  else { q = g.createLinearGradient(-0.12, -1, 0.12, 1); q.addColorStop(0, hi); q.addColorStop(0.16, a); q.addColorStop(0.5, m); q.addColorStop(0.84, d); q.addColorStop(1, e); }
  UG.set(k, q); return q;
}
const solidHex = c => typeof c === 'string' && c.length === 7 && c !== LINE;
function paint(fill, lw = 4, x, y, w, h, kind) { // x, y, w, h: tâm và nửa cỡ của hình
  if (fill) { if (kind && solidHex(fill)) { g.save(); g.translate(x, y); g.scale(w, h); g.fillStyle = ug(kind, fill); g.fill(); g.restore(); } else { g.fillStyle = fill; g.fill(); } }
  if (lw) { g.lineWidth = lw * LK; g.strokeStyle = solidHex(fill) ? lineOf(fill) : LINE; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
}
function E(x, y, rx, ry, fill, lw = 4, rot = 0) { rx = Math.max(0.1, rx); ry = Math.max(0.1, ry); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); paint(fill, lw, x, y, rx, ry, lw && Math.min(rx, ry) > 6 ? rx > ry * 2.1 ? 'l' : 'o' : ''); }
// Hình không viền nhưng vẫn tô khối: mặt dầu, mặt nước
function EV(x, y, rx, ry, fill, kind = 'l') { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); paint(fill, 0, x, y, rx, ry, kind); }
function R(x, y, w, h, r, fill, lw = 4) { g.beginPath(); g.roundRect(x, y, w, h, r); paint(fill, lw, x + w / 2, y + h / 2, Math.abs(w / 2) || 1, Math.abs(h / 2) || 1, lw && Math.min(w, h) > 9 ? 'r' : ''); }
function L(pts, col, lw = 4) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = lw > 5 ? lw : lw * LK; g.strokeStyle = col || LINE; g.lineCap = g.lineJoin = 'round'; g.stroke();
  if (lw > 11 && solidHex(col) && lum(col) < 245) { g.save(); g.translate(-lw * 0.16, -lw * 0.16); g.lineWidth = lw * 0.3; g.strokeStyle = tones(col)[0]; g.globalAlpha *= 0.75; g.stroke(); g.restore(); } // ống tròn: thêm vệt sáng
}
const PATHS = new Map();
function pathOf(d) { // giữ lại nét và khung của mỗi hình để khỏi đọc lại chuỗi
  let e = PATHS.get(d); if (e) return e; if (PATHS.size > 1500) PATHS.clear(); e = { p: new Path2D(d), b: null, q: new Map() };
  if (/^[MLCQSZz\d\s.,e+-]+$/.test(d)) { const n = d.match(/-?\d*\.?\d+(?:e-?\d+)?/g); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i + 1 < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (Math.min(x1 - x0, y1 - y0) > 12) e.b = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0]; }
  PATHS.set(d, e); return e;
}
function C(d, fill, lw = 4) {
  const e = pathOf(d);
  if (fill) { let f = fill; if (e.b && lw && solidHex(fill)) { f = e.q.get(fill); if (!f) { const [x, y, w, h] = e.b, [hi, a, m, dk, en] = tones(fill); f = g.createRadialGradient(x - w * 0.24, y - h * 0.32, 0, x - w * 0.1, y - h * 0.12, Math.hypot(w, h) * 0.62); f.addColorStop(0, hi); f.addColorStop(0.28, a); f.addColorStop(0.52, m); f.addColorStop(0.82, dk); f.addColorStop(1, en); if (e.q.size > 8) e.q.clear(); e.q.set(fill, f); } } g.fillStyle = f; g.fill(e.p); }
  if (lw) { g.lineWidth = lw * LK; g.strokeStyle = solidHex(fill) ? lineOf(fill) : LINE; g.lineJoin = g.lineCap = 'round'; g.stroke(e.p); }
}
function shine(x, y, rx, ry, rot = -0.5, a = 0.5) { g.globalAlpha *= a; E(x, y, rx, ry, '#ffffff', 0, rot); g.globalAlpha /= a; }
function at(x, y, s, rot, fn) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); fn(); g.restore(); }
function star(x, y, r, fill = '#ffcb2e', lw = 4) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); paint(fill, lw, x, y, r, r, lw && r > 9 ? 'o' : ''); }
function heart(x, y, s, fill = '#ff5c7a') { at(x, y, s, 0, () => C('M0 14 C-30 -6 -16 -26 0 -12 C16 -26 30 -6 0 14Z', fill)); }
let softShadow = null;
function shadow(x, y, rx, ry, a = 0.18) { // bóng đổ mềm
  if (!softShadow) { softShadow = g.createRadialGradient(0, 0, 0, 0, 0, 1); softShadow.addColorStop(0, 'rgba(66,24,14,1)'); softShadow.addColorStop(0.5, 'rgba(66,24,14,.78)'); softShadow.addColorStop(0.8, 'rgba(66,24,14,.25)'); softShadow.addColorStop(1, 'rgba(66,24,14,0)'); }
  g.save(); g.globalAlpha *= Math.min(1, a * 1.7); g.translate(x, y); g.scale(rx * 1.18, ry * 1.4); g.fillStyle = softShadow; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
}

// ---- Nguyên liệu: s = 1 cỡ khoảng 100 px ---------------------------------------------------
const SHAPES = {
  tron(a, b, k) {
    E(0, 4, 42, 39, a); shine(-15, -10, 11, 6);
    if (k === 'cachua') C('M0 -34 L-9 -26 L-22 -30 L-12 -20 L0 -24 L12 -20 L22 -30 L9 -26Z', '#4fa83d', 3);
    else if (k === 'hanhtay') { C('M-6 -34 C-4 -48 4 -48 6 -34', b, 3); L([[-14, -28], [-20, 4], [-12, 36]], dark(a), 2); L([[14, -28], [20, 4], [12, 36]], dark(a), 2); }
    else if (k === 'cuden') { C('M-6 -34 C-24 -60 -2 -58 0 -36 C4 -60 24 -56 6 -34Z', '#5cb84c', 3); }
    else if (k === 'dualuoi') { for (let i = -2; i < 3; i++) L([[i * 14 - 6, -28], [i * 14 + 6, 34]], b, 2); L([[-36, -6], [36, 2]], b, 2); L([[-36, 16], [36, 14]], b, 2); }
    else { L([[0, -34], [2, -44]], LINE, 5); C('M2 -40 C14 -54 30 -46 28 -38 C16 -32 8 -34 2 -40Z', '#69b84a', 3); }
  },
  trung(a) { C('M0 -44 C26 -44 38 0 34 18 C28 48 -28 48 -34 18 C-38 0 -26 -44 0 -44Z', a); shine(-12, -14, 9, 14); },
  la(a, b, k) {
    L([[0, 46], [0, -20]], dark(a), 5);
    const lf = (x, y, r) => at(x, y, 1, r, () => { C('M0 0 C-18 -10 -16 -34 0 -42 C16 -34 18 -10 0 0Z', a, 3); L([[0, -4], [0, -32]], b, 2); });
    if (k === 'thila' || k === 'raungo') { for (let i = 0; i < 6; i++) { const y = 30 - i * 13; L([[0, y], [-26 + i * 2, y - 20]], a, 4); L([[0, y], [26 - i * 2, y - 20]], a, 4); } } else { lf(0, 24, -1.1); lf(0, 24, 1.1); lf(0, 2, -0.7); lf(0, 2, 0.7); lf(0, -10, 0); }
  },
  laln(a, b) { C('M-46 20 C-30 -40 30 -50 48 -30 C44 20 0 44 -46 20Z', a); L([[-44, 19], [40, -26]], b, 4); for (let i = 0; i < 4; i++) L([[-26 + i * 18, 9 - i * 9], [-18 + i * 18, -14 - i * 7]], b, 2); },
  bap(a, b) { C('M0 44 C-50 40 -50 -10 -30 -26 C-24 -48 0 -40 0 -36 C4 -48 28 -44 32 -26 C50 -6 46 40 0 44Z', a); C('M0 40 C-24 24 -22 -10 0 -24 C22 -10 24 24 0 40Z', b, 3); L([[0, 36], [0, -8]], a, 4); L([[0, 14], [-11, 2]], a, 3); L([[0, 14], [11, 2]], a, 3); },
  bong(a, b) { C('M-10 10 L-14 42 L14 42 L10 10Z', b); for (const [x, y, r] of [[-26, 2, 18], [26, 2, 18], [-13, -16, 20], [14, -17, 20], [0, 2, 20]]) E(x, y, r, r, a, 3); shine(-14, -22, 7, 4); },
  dai(a, b, k) {
    if (k === 'hanhla' || k === 'sa' || k === 'daucove') { for (let i = -1; i < 2; i++) at(i * 12, 0, 1, i * 0.12 + 0.5, () => { R(-6, -46, 12, 92, 6, a, 3); if (k !== 'daucove') R(-6, 22, 12, 24, 6, b, 3); }); } else at(0, 0, 1, 0.9, () => { R(-19, -48, 38, 96, 19, a); L([[-7, -34], [-7, 30]], light(a), 4); if (k === 'mia') for (const y of [-22, 2, 26]) L([[-18, y], [18, y]], dark(a), 3); });
  },
  catim(a) { at(0, 0, 1, 0.7, () => { C('M-12 -30 C-20 -10 -30 10 -26 26 C-20 50 20 50 26 26 C30 10 20 -10 12 -30Z', a); C('M-16 -26 L0 -36 L16 -26 L8 -20 L0 -26 L-8 -20Z', '#5cb84c', 3); L([[0, -36], [2, -48]], '#4a8a3a', 6); shine(-12, 16, 5, 13, 0.2); }); },
  carot(a, b, k) { at(0, 0, 1, 0.6, () => { C('M-8 -20 C-30 -44 -8 -46 0 -24 C2 -52 18 -48 8 -20Z', '#5cb84c', 3); C('M-20 -16 C-14 -28 14 -28 20 -16 C22 10 8 40 0 50 C-8 40 -22 10 -20 -16Z', a); L([[-12, 0], [0, 2]], dark(a, 0.15), 3); L([[2, 16], [10, 14]], dark(a, 0.15), 3); }); },
  khoai(a, b, k) { C('M-42 6 C-44 -26 -10 -36 14 -28 C44 -22 48 8 34 24 C16 42 -38 38 -42 6Z', a); for (const [x, y] of [[-20, -6], [6, -14], [20, 8], [-6, 16]]) E(x, y, 3, 2, dark(a, 0.35), 0); shine(-18, -18, 9, 4, -0.4); if (k === 'cusen') for (const [x, y] of [[-14, 0], [4, -10], [18, 4], [0, 14]]) E(x, y, 6, 5, dark(a, 0.5), 2); },
  cu(a, b) { C('M-44 12 C-46 -8 -26 -8 -20 -12 C-24 -36 -2 -36 0 -14 C16 -16 18 -40 34 -34 C48 -28 34 -10 38 4 C42 26 20 28 8 22 C-8 40 -40 34 -44 12Z', a); L([[-28, 4], [-22, 16]], dark(a), 3); L([[4, -2], [8, 12]], dark(a), 3); shine(-14, -18, 5, 3); },
  ot(a) { at(0, 0, 1, 0.5, () => { C('M-14 -26 C-22 6 -8 34 20 48 C14 22 20 0 14 -26Z', a); C('M-16 -24 C-10 -36 10 -36 16 -24 C6 -18 -6 -18 -16 -24Z', '#5cb84c', 3); L([[0, -32], [-4, -46]], '#4a8a3a', 6); shine(-6, -4, 3, 11, 0.1); }); },
  chuong(a) { C('M-34 -14 C-46 30 -20 46 -10 38 C-4 46 6 46 10 38 C24 46 46 28 34 -14 C28 -34 6 -26 0 -20 C-6 -26 -28 -34 -34 -14Z', a); L([[0, -20], [4, -42]], '#4a8a3a', 8); shine(-20, 4, 5, 13, 0.1); },
  bi(a, b) { for (const x of [-26, 26, -14, 14]) E(x, 8, 22, 32, a, 3); E(0, 8, 16, 34, light(a, 0.15), 3); L([[0, -24], [6, -42]], '#5a8a3a', 9); shine(-24, -6, 5, 9); },
  hat(a, b, k) { for (const [x, y, r] of [[-24, 14, 0.4], [2, 20, -0.3], [26, 12, 0.8], [-12, -8, -0.6], [14, -10, 0.2], [0, -28, 0.5]]) { E(x, y, 15, 11, a, 3, r); shine(x - 4, y - 4, 4, 2); if (k === 'caphe') L([[x - 8, y - 2], [x + 8, y + 2]], b, 3); } },
  ngo(a, b) { at(0, 0, 1, 0.4, () => { R(-19, -46, 38, 84, 19, a); for (let y = -32; y < 20; y += 12) for (let x = -10; x < 14; x += 10) E(x, y, 4, 4.5, light(a, 0.35), 0); C('M-22 42 C-40 10 -26 -6 -16 2 C-8 16 -4 30 0 44 C4 30 8 16 16 2 C26 -6 40 10 22 42Z', b); }); },
  nam(a, b) { C('M-11 4 C-14 26 -14 40 0 40 C14 40 14 26 11 4Z', b); C('M-42 6 C-40 -46 40 -46 42 6 C22 14 -22 14 -42 6Z', a); shine(-18, -14, 9, 5); E(12, -14, 5, 4, b, 0); },
  toi(a, b) { C('M0 -44 C4 -24 40 -14 34 16 C28 40 -28 40 -34 16 C-40 -14 -4 -24 0 -44Z', a); L([[-6, -20], [-14, 30]], b, 3); L([[6, -20], [14, 30]], b, 3); },
  soi(a, b) { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(0, 10 - i * 2, 42 - i * 8, 26 - i * 5, 0, 0, TAU); g.lineWidth = 11; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 7; g.strokeStyle = i % 2 ? a : mix(a, b, 0.35); g.stroke(); } },
  thit(a, b) { C('M-44 8 C-46 -26 -12 -34 10 -28 C36 -30 50 -4 40 16 C30 36 -4 24 -18 32 C-32 38 -42 26 -44 8Z', b); C('M-34 6 C-36 -18 -10 -24 10 -18 C30 -20 40 -2 32 12 C22 26 -6 14 -20 22 C-30 26 -34 16 -34 6Z', a, 0); L([[-14, -6], [2, -2], [14, -10]], b, 4); L([[0, 8], [16, 6]], b, 3); },
  dui(a, b) { at(0, 0, 1, -0.6, () => { R(-7, 18, 14, 28, 7, '#fff8ea'); E(-7, 46, 8, 7, '#fff8ea', 3); E(7, 46, 8, 7, '#fff8ea', 3); C('M0 28 C-14 24 -34 4 -32 -14 C-28 -46 28 -46 32 -14 C34 4 14 24 0 28Z', a); shine(-14, -18, 7, 11, 0.4); }); },
  xucxich(a, b) { C('M-42 -6 C-34 -26 -20 -16 0 -14 C20 -14 36 -26 42 -8 C44 14 20 20 0 20 C-20 20 -46 14 -42 -6Z', a); for (const x of [-20, 0, 20]) L([[x - 5, -8], [x + 4, 8]], b, 4); },
  khoanh(a, b) { E(0, 0, 42, 32, b); E(0, 0, 33, 24, a, 0); E(-10, -4, 7, 5, b, 0); E(12, 6, 5, 4, b, 0); },
  ca(a, b) { C('M24 0 L48 -22 L44 0 L48 22Z', a); C('M-46 0 C-30 -32 10 -32 30 0 C10 32 -30 32 -46 0Z', a); C('M-40 8 C-24 28 8 26 26 4 C6 14 -24 14 -40 8Z', b, 0); E(-28, -5, 6, 6, '#fff', 2); E(-28, -5, 3, 3, LINE, 0); L([[-14, -14], [-10, 0], [-14, 14]], dark(a), 3); C('M-4 -24 L10 -38 L16 -20Z', a, 3); },
  phile(a, b) { C('M-46 4 C-36 -26 24 -32 46 -10 C48 10 30 26 -4 24 C-28 24 -44 18 -46 4Z', a); for (const x of [-24, -6, 12, 30]) L([[x, -16], [x + 6, 0], [x, 16]], b, 4); },
  tom(a, b) { g.beginPath(); g.arc(0, 4, 28, -0.3, 3.9); g.lineWidth = 32; g.strokeStyle = LINE; g.lineCap = 'round'; g.stroke(); g.lineWidth = 24; g.strokeStyle = a; g.stroke(); for (let i = 0; i < 5; i++) { const q = 0.3 + i * 0.7; L([[Math.cos(q) * 18, 4 + Math.sin(q) * 18], [Math.cos(q) * 38, 4 + Math.sin(q) * 38]], b, 4); } C('M22 -8 L46 -30 L44 -10 L34 0Z', a, 3); E(-24, -20, 4, 4, LINE, 0); L([[-20, -26], [-4, -44], [14, -44]], LINE, 3); },
  muc(a, b, k) { for (let i = -2; i < 3; i++) L([[i * 7, 12], [i * 11, 34], [i * 9 + 5, 46]], LINE, 11), L([[i * 7, 12], [i * 11, 34], [i * 9 + 5, 46]], a, 6); if (k === 'bachtuoc') E(0, -10, 28, 28, a); else C('M0 -48 C22 -26 24 0 18 16 L-18 16 C-24 0 -22 -26 0 -48Z', a); E(-8, 2, 5, 6, '#fff', 2); E(8, 2, 5, 6, '#fff', 2); E(-8, 3, 2.5, 3, LINE, 0); E(8, 3, 2.5, 3, LINE, 0); },
  cua(a, b) { for (const d of [-1, 1]) { L([[d * 24, 8], [d * 40, 24]], LINE, 6); L([[d * 20, 18], [d * 32, 36]], LINE, 6); L([[d * 28, -4], [d * 38, -20]], LINE, 8); E(d * 38, -28, 12, 11, a); C(`M${d * 38} -28 L${d * 32} -44 L${d * 44} -42Z`, '#fff8ea', 0); } E(0, 6, 34, 24, a); shine(-12, -4, 8, 4); E(-9, -20, 5, 6, '#fff', 3); E(9, -20, 5, 6, '#fff', 3); E(-9, -20, 2, 3, LINE, 0); E(9, -20, 2, 3, LINE, 0); },
  so(a, b) { C('M0 34 C-50 30 -46 -30 0 -32 C46 -30 50 30 0 34Z', a); for (const x of [-26, -10, 10, 26]) L([[0, 30], [x, -20]], b, 4); },
  trungthit() {},
  khoi(a, b) { C('M-34 -12 L0 -32 L36 -14 L36 20 L2 40 L-34 22Z', a); C('M-34 -12 L0 -32 L36 -14 L2 6Z', mix(a, b, 0.6), 3); L([[2, 6], [2, 38]], LINE, 3); },
  phomai(a, b) { C('M-42 6 L30 -30 C40 -22 44 -8 44 4 L44 26 L-42 26Z', a); C('M-42 6 L30 -30 C40 -22 44 -8 44 4Z', b, 3); E(-14, 17, 7, 5, dark(a), 2); E(20, 15, 5, 5, dark(a), 2); },
  bat(a, b) { C('M-38 0 C-32 -32 32 -32 38 0Z', a); for (const [x, y] of [[-18, -8], [-4, -16], [10, -9], [22, -6], [2, -6]]) E(x, y, 5, 3, b, 0, x); C('M-46 0 L46 0 C42 28 22 38 0 38 C-22 38 -42 28 -46 0Z', '#6cc4e0'); L([[-32, 14], [32, 14]], '#fff', 5); },
  bao(a, b) { C('M-30 -30 C-20 -40 20 -40 30 -30 C24 -20 36 -10 36 10 C40 44 -40 44 -36 10 C-36 -10 -24 -20 -30 -30Z', a); L([[-26, -22], [26, -22]], b, 5); at(0, 14, 0.5, 0, () => { L([[0, 24], [0, -20]], b, 5); for (const y of [-14, 0, 14]) { E(-10, y, 10, 5, b, 0, 0.6); E(10, y, 10, 5, b, 0, -0.6); } }); },
  tam(a, b) { C('M-42 -22 C-20 -34 20 -14 42 -26 L42 24 C20 36 -20 14 -42 26Z', a); L([[-28, -8], [28, -8]], b, 3); L([[-28, 8], [28, 8]], b, 3); },
  lo(a, b) { R(-24, -20, 48, 60, 12, '#eaf7fb'); R(-19, 2, 38, 33, 8, a, 0); for (const [x, y] of [[-8, 14], [6, 22], [8, 10]]) E(x, y, 3, 3, b, 0); R(-26, -38, 52, 20, 7, '#e8715a'); },
  hu(a, b) { R(-32, -18, 64, 58, 16, a); R(-24, 2, 48, 22, 6, '#fffaf0', 3); E(0, 13, 8, 7, b, 2); R(-34, -34, 68, 18, 7, b); shine(-22, 10, 3, 14, 0); },
  chai(a, b) { C('M-10 -46 L10 -46 L10 -22 C24 -14 24 0 24 10 L24 38 C24 44 -24 44 -24 38 L-24 10 C-24 0 -24 -14 -10 -22Z', a); R(-20, 6, 40, 22, 4, '#fffaf0', 3); E(0, 17, 8, 7, b, 0); R(-13, -54, 26, 12, 4, b, 3); },
  sua(a, b) { C('M-26 -14 L-14 -38 L16 -38 L28 -14 L28 42 L-26 42Z', a); C('M-26 -14 L-14 -38 L16 -38 L28 -14Z', b, 3); R(-14, -48, 30, 12, 3, b, 3); E(1, 16, 14, 12, b, 0); E(-3, 12, 5, 4, '#fff', 0); },
  hop(a, b) { R(-28, -30, 56, 68, 6, b); E(0, -30, 28, 9, '#e8eef2'); E(0, -30, 18, 5, a, 2); R(-28, -8, 56, 26, 0, '#fff', 3); E(0, 5, 10, 8, a, 2); },
  tra(a, b) { R(-24, -4, 48, 42, 8, b); g.globalAlpha *= 0.8; R(-17, 8, 34, 24, 5, a, 0); g.globalAlpha /= 0.8; L([[0, -4], [6, -22], [-2, -36]], LINE, 3); R(-14, -52, 28, 20, 4, '#6cb84a', 3); C('M-8 -41 C-4 -50 6 -49 9 -43 C4 -35 -4 -35 -8 -41Z', '#d8f5b0', 0); },
  que(a, b) { at(0, 0, 1, 0.6, () => { for (const x of [-14, 6]) { R(x - 6, -44, 18, 86, 8, a); L([[x + 3, -34], [x + 3, 32]], b, 4); } }); L([[-30, 6], [30, -4]], '#e8d09a', 6); },
  banhmi(a, b) { at(0, 0, 1, -0.3, () => { E(0, 0, 48, 22, a); for (const x of [-24, -4, 16]) L([[x - 4, -10], [x + 8, 8]], b, 6); shine(-22, -10, 9, 3, 0); }); },
  dua(a, b) { E(0, 4, 42, 38, a); E(6, -8, 28, 20, b); E(6, -6, 19, 12, '#e8f6fa', 2); },
  chuoi(a, b) { C('M-40 -18 C-30 24 14 36 44 12 C34 44 -30 50 -46 -8Z', a); C('M-34 -30 C-20 8 16 18 42 4 C40 26 -28 34 -42 -20Z', a, 3); L([[-38, -24], [-42, -36]], '#8a6a2a', 8); },
  xoai(a, b) { C('M-20 -34 C20 -44 46 -8 38 18 C28 48 -30 44 -38 14 C-42 -8 -34 -28 -20 -34Z', a); shine(-18, -10, 6, 14, 0.4); L([[-18, -34], [-22, -46]], '#6a8a3a', 6); },
  thom(a, b) { for (const r of [-0.8, -0.4, 0, 0.4, 0.8]) at(0, -14, 1, r, () => C('M-7 0 L0 -38 L7 0Z', b, 3)); E(0, 14, 27, 33, a); g.save(); g.beginPath(); g.ellipse(0, 14, 25, 31, 0, 0, TAU); g.clip(); for (let i = -2; i < 3; i++) { L([[i * 12 - 14, -8 + Math.abs(i) * 4], [i * 12 + 14, 38 - Math.abs(i) * 5]], dark(a), 2); L([[i * 12 + 14, -8 + Math.abs(i) * 4], [i * 12 - 14, 38 - Math.abs(i) * 5]], dark(a), 2); } g.restore(); E(0, 14, 27, 33, null); },
  duahau(a, b) { C('M-46 -18 C-40 44 40 44 46 -18Z', b); C('M-37 -18 C-32 32 32 32 37 -18Z', a, 0); for (const [x, y] of [[-18, -4], [0, -6], [18, -4], [-8, 10], [10, 10]]) E(x, y, 3, 5, LINE, 0); },
  dau(a, b) { C('M0 44 C-36 24 -42 -10 -24 -20 C-8 -28 8 -28 24 -20 C42 -10 36 24 0 44Z', a); for (const [x, y] of [[-16, -4], [2, -6], [18, -2], [-8, 12], [10, 12], [0, 26]]) E(x, y, 2, 3.5, b, 0); C('M0 -16 L-24 -14 L-14 -26 L-20 -38 L0 -28 L20 -38 L14 -26 L24 -14Z', '#5cb84c', 3); },
  chum(a, b) { for (const [x, y] of [[-24, -10], [0, -14], [24, -10], [-12, 8], [12, 8], [0, 26]]) { E(x, y, 15, 15, a, 3); shine(x - 5, y - 5, 4, 3); } L([[0, -28], [4, -44]], '#5a8a3a', 6); C('M4 -36 C18 -50 34 -42 32 -32 C20 -26 10 -28 4 -36Z', '#69b84a', 3); },
  anhdao(a) { L([[-18, 6], [2, -40], [20, 10]], '#5a8a3a', 5); E(-20, 20, 19, 18, a); E(22, 22, 19, 18, a); shine(-26, 13, 5, 4); shine(16, 15, 5, 4); },
  tao(a, b) { C('M0 -22 C-20 -38 -46 -18 -40 10 C-34 44 -12 46 0 38 C12 46 34 44 40 10 C46 -18 20 -38 0 -22Z', a); L([[0, -20], [4, -40]], '#7a4a2a', 6); C('M4 -32 C18 -46 32 -38 30 -30 C18 -24 10 -26 4 -32Z', '#69b84a', 3); shine(-22, -6, 6, 11, 0.3); },
  le(a) { C('M0 -36 C16 -36 14 -14 24 0 C42 28 22 46 0 46 C-22 46 -42 28 -24 0 C-14 -14 -16 -36 0 -36Z', a); L([[0, -34], [6, -48]], '#7a4a2a', 6); shine(-14, 10, 6, 11, 0.3); },
  luu(a, b) { E(0, 8, 38, 36, a); C('M-12 -26 L-14 -44 L-4 -34 L0 -46 L4 -34 L14 -44 L12 -26Z', a, 3); C('M4 -8 C30 -8 32 24 6 30 C-6 18 -6 2 4 -8Z', b, 3); for (const [x, y] of [[8, 2], [16, 10], [6, 14], [12, 22]]) E(x, y, 4, 4, a, 0); },
  gai(a, b) { for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; at(Math.cos(q) * 34, 4 + Math.sin(q) * 34, 1, q + Math.PI / 2, () => C('M-8 6 L0 -12 L8 6Z', a, 3)); } E(0, 4, 36, 35, a, 0); E(0, 4, 22, 19, b, 3); shine(-6, -2, 6, 4); },
  hoa(a, b) { for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; E(Math.cos(q) * 22, Math.sin(q) * 22, 17, 13, a, 3, q); } E(0, 0, 13, 13, b, 3); },
  bo(a, b) { C('M0 -44 C20 -40 18 -14 28 4 C40 34 18 46 0 46 C-18 46 -40 34 -28 4 C-18 -14 -20 -40 0 -44Z', a); C('M0 -34 C12 -32 12 -10 20 6 C28 28 12 38 0 38 C-12 38 -28 28 -20 6 C-12 -10 -12 -32 0 -34Z', b, 0); E(0, 16, 13, 13, '#9a5a30', 3); shine(-4, 12, 4, 3); },
};
// Nướng chín: thịt đỏ, nâu ngả nâu mật; màu xanh xám (cá, mực) ngả vàng thay vì ra màu xám
function roast(c, t) { const [r, , b] = hex(c); return b > r ? mix(c, '#e09a4a', Math.min(0.85, t * 1.9)) : mix(c, '#b86a28', t); }
const MARKS = { dui: [-8, -10, 14], xucxich: [0, 2, 26], ca: [-6, -2, 20], phile: [0, 0, 28], thit: [0, 0, 24], muc: [0, -18, 9], tom: [0, 26, 14] };
function grillMarks(shape, p) { const [cx, cy, w] = MARKS[shape] || [0, 0, 20]; const a = 0.55 * p; g.globalAlpha *= a; for (const d of [-1, 0, 1]) L([[cx + d * w - 3, cy - (d ? 9 : 12)], [cx + d * w + 4, cy + (d ? 9 : 12)]], '#5e2811', 5.5); g.globalAlpha /= a; }
function drawIng(k, x, y, s = 1, o = {}) {
  const i = ING[k]; let a = i.a, b = i.b;
  if (o.peeled) { a = i.b; b = light(i.b, 0.4); }
  if (o.cook) { a = roast(a, o.cook * 0.45); b = mix(b, '#e0a050', o.cook * 0.35); }
  const keep = LK; LK = Math.min(1, 1.7 / s); at(x, y, s, o.rot || 0, () => { SHAPES[i.shape](a, b, k); if (o.marks) grillMarks(i.shape, o.marks); }); LK = keep;
}

// ---- Miếng cắt: thứ nằm trong nồi, trong chảo, trên đĩa -------------------------------------
const PIECE = { la: 'la', bap: 'la', laln: 'la', soi: 'soi', thit: 'thit', dui: 'mieng', ca: 'mieng', phile: 'mieng', tom: 'tom', so: 'so', trung: 'trung', hat: 'hat', chum: 'hat', khoi: 'khoi', phomai: 'khoi', bat: 'hat', bong: 'bong', nam: 'nam', hoa: 'hoa', anhdao: 'hat', dau: 'dau', ot: 'khoanh', bao: 'mieng', banhmi: 'mieng', cua: 'cua', muc: 'vong', tra: 'la', cu: 'soi2', que: 'soi2', toi: 'hat', _vien: 'vien', _hoanh: 'hoanh' };
const GIA = { _vien: { shape: '_vien', a: '#b9703f', b: '#e6a872' }, _hoanh: { shape: '_hoanh', a: '#fff3d6', b: '#e8c98e' } }; // miếng đã chế biến: thịt viên, hoành thánh
const pieceCol = { ca: ['#fff1dc', '#7fb7cf'], luon: ['#a4602f', '#e0a866'] };
function piece(k, x, y, s = 1, rot = 0, cook = 0) {
  const i = ING[k] || GIA[k], t = PIECE[i.shape] || 'khoanh', [a0, b0] = pieceCol[k] || [i.a, i.b];
  const a = cook ? mix(a0, '#b5631f', cook * (k === 'ca' ? 0.2 : 0.4)) : a0, b = cook ? mix(b0, '#e0a050', cook * 0.3) : b0;
  at(x, y, s, rot, () => {
    if (t === 'khoanh') { E(0, 0, 17, 14, a, 3); E(0, 0, 11, 9, b, 0); if (k === 'cachua' || k === 'duachuot' || k === 'ot') for (const q of [0, 2, 4]) E(Math.cos(q) * 5, Math.sin(q) * 4, 2, 1.5, a, 0); }
    else if (t === 'la') { C('M-18 6 C-10 -16 12 -16 20 -4 C12 14 -8 16 -18 6Z', a, 3); L([[-14, 5], [14, -4]], b, 2); }
    else if (t === 'soi') { for (const [lw, c] of [[17, LINE], [12, a]]) { g.beginPath(); g.moveTo(-20, 3); g.bezierCurveTo(-10, -12, 6, 14, 19, -3); g.lineWidth = lw; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); } g.beginPath(); for (const d of [-2.5, 2.5]) { g.moveTo(-21, 3 + d); g.bezierCurveTo(-10, -12 + d, 6, 14 + d, 20, -3 + d); } g.lineWidth = 1.8; g.strokeStyle = dark(b, 0.12); g.stroke(); }
    else if (t === 'vien') { E(0, 0, 15, 14, a, 3); shine(-5, -5, 5, 3); E(5, 4, 1.8, 1.4, dark(a, 0.35), 0); E(-3, 6, 1.6, 1.2, dark(a, 0.35), 0); }
    else if (t === 'hoanh') { C('M-20 5 C-20 -8 -9 -12 -6 -8 C-3 -16 5 -15 7 -8 C12 -12 21 -6 20 6 C12 15 -12 15 -20 5Z', a, 3); E(0, 4, 10, 5, mix(b, '#f0a080', 0.4), 0); L([[-6, -7], [-3, -1]], b, 2.5); L([[7, -7], [4, -1]], b, 2.5); }
    else if (t === 'soi2') { R(-16, -5, 32, 10, 4, a, 3); }
    else if (t === 'thit') { C('M-20 2 C-16 -14 14 -14 20 0 C16 12 -12 14 -20 2Z', a, 3); L([[-10, 0], [2, -3], [11, 1]], b, 4); }
    else if (t === 'mieng') { C('M-19 4 C-20 -14 8 -18 19 -4 C20 12 -14 18 -19 4Z', a, 3); L([[-8, -4], [6, -6]], b, 4); }
    else if (t === 'tom') { g.beginPath(); g.arc(0, 2, 11, -0.3, 3.8); g.lineWidth = 14; g.strokeStyle = LINE; g.lineCap = 'round'; g.stroke(); g.lineWidth = 9; g.strokeStyle = a; g.stroke(); g.lineWidth = 3; g.strokeStyle = b; g.stroke(); }
    else if (t === 'so') { C('M0 13 C-20 12 -18 -12 0 -13 C18 -12 20 12 0 13Z', a, 3); L([[0, 11], [-7, -6]], b, 2); L([[0, 11], [7, -6]], b, 2); }
    else if (t === 'trung') { E(0, 0, 19, 15, '#fffdf6', 3); E(1, 0, 9, 8, b, 0); shine(-2, -3, 3, 2); }
    else if (t === 'hat') { for (const [u, v] of [[-9, 3], [7, 5], [0, -7]]) E(u, v, 8, 7, a, 2.5); shine(-3, -9, 3, 2); }
    else if (t === 'khoi') { C('M-14 -5 L0 -13 L15 -6 L15 7 L1 15 L-14 8Z', a, 3); C('M-14 -5 L0 -13 L15 -6 L1 2Z', mix(a, b, 0.6), 2); }
    else if (t === 'bong') { R(-4, 0, 8, 13, 3, b, 3); E(-8, -3, 8, 8, a, 2.5); E(8, -3, 8, 8, a, 2.5); E(0, -8, 9, 8, a, 2.5); }
    else if (t === 'nam') { R(-5, 0, 10, 13, 4, b, 3); C('M-17 2 C-15 -18 15 -18 17 2Z', a, 3); }
    else if (t === 'hoa') { for (let q = 0; q < 5; q++) E(Math.cos(q * 1.257) * 8, Math.sin(q * 1.257) * 8, 6, 6, a, 2); E(0, 0, 5, 5, b, 0); }
    else if (t === 'dau') { C('M0 15 C-15 8 -16 -10 0 -12 C16 -10 15 8 0 15Z', a, 3); C('M0 9 C-7 4 -8 -5 0 -7 C8 -5 7 4 0 9Z', b, 0); }
    else if (t === 'cua') { E(0, 0, 16, 11, a, 3); E(-16, -10, 6, 6, a, 3); E(16, -10, 6, 6, a, 3); }
    else if (t === 'vong') { E(0, 0, 16, 13, a, 3); E(0, 0, 8, 6, dark(a, 0.25), 2); }
  });
}

// ---- Món thành phẩm: s = 1 rộng khoảng 280 px ------------------------------------------------
function rnd(seed) { let h = seed >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; }
const VESSEL = ['#6cc4e0', '#ff8f7a', '#ffc94d', '#8fd08a', '#b79ae6', '#f7a6c4'];
function plate(c) { shadow(0, 34, 140, 40); E(0, 14, 136, 56, light(c, 0.55)); E(0, 8, 104, 40, '#fffdf8', 3); }
function bowlBack(c) { shadow(0, 92, 90, 20); E(0, 0, 122, 46, light(c, 0.4)); }
function bowlFront(c) { C('M-122 0 C-116 66 -64 98 0 98 C64 98 116 66 122 0 C104 34 62 46 0 46 C-62 46 -104 34 -122 0Z', c); g.globalAlpha *= 0.55; L([[-92, 46], [-56, 64], [0, 70], [56, 64], [92, 46]], '#ffffff', 8); g.globalAlpha /= 0.55; }
function noodles(a, b, y = -4, w = 1) { for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse((i % 3 - 1) * 14 * w, y - i * 3, (74 - i * 7) * w, 24 - i * 2, 0, 0, TAU); g.lineWidth = 12; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 8; g.strokeStyle = i % 2 ? a : mix(a, b, 0.4); g.stroke(); } }
function scatter(ks, n, rx, ry, cy, r, s = 1, cook = 0.3) { if (!ks.length) return; const pts = []; for (let i = 0; i < n; i++) { const q = i * 2.4 + r() * 0.7, d = Math.sqrt((i + 0.6) / n); pts.push([Math.cos(q) * rx * d, cy + Math.sin(q) * ry * d, ks[i % ks.length], r() * 1.6 - 0.8]); } pts.sort((a, b) => a[1] - b[1]).forEach(p => piece(p[2], p[0], p[1], s, p[3], cook)); }
// Một lớp nhân nhìn ngang, nửa bề rộng 100: rau gợn sóng, khoanh củ quả, phô mai rủ, trứng ốp, thịt dày, sốt chảy
function layer(k, x, y, s = 1) {
  const i = ING[k], sh = i.shape; at(x, y, s, 0, () => {
    if (/^(la|bap|laln|tam)$/.test(sh)) { g.beginPath(); g.moveTo(-104, -6); for (let u = 0; u < 8; u++) g.quadraticCurveTo(-91 + u * 26, 24 + (u % 2) * 5, -78 + u * 26, 5); g.lineTo(104, -6); for (let u = 0; u < 8; u++) g.quadraticCurveTo(91 - u * 26, -17, 78 - u * 26, -7); g.closePath(); paint(i.a); for (let u = 0; u < 7; u++) L([[-78 + u * 26, -3], [-78 + u * 26, 6]], i.b, 3); }
    else if (/^(tron|dai|carot|khoai|khoanh|catim|ot|toi)$/.test(sh)) { for (const u of [-66, 22, -22, 66]) { E(u, 0, 34, 13, i.a); E(u, -2, 25, 8, i.b, 0); } }
    else if (sh === 'phomai') C('M-102 -9 L102 -9 L102 5 L72 5 L52 22 L32 5 L-28 5 L-50 19 L-70 5 L-102 5Z', i.a);
    else if (sh === 'trung') { C('M-98 2 C-100 -14 -60 -12 -40 -13 C0 -16 60 -14 90 -10 C106 -6 100 12 78 11 C54 10 50 20 30 14 C0 8 -30 22 -56 13 C-76 14 -96 14 -98 2Z', '#fffdf6'); E(0, -8, 32, 12, i.b, 3); shine(-10, -12, 8, 3, 0); }
    else if (sh === 'tom') { for (const u of [-66, -22, 22, 66]) { g.beginPath(); g.arc(u, 4, 16, Math.PI, TAU); g.lineWidth = 19; g.strokeStyle = LINE; g.lineCap = 'round'; g.stroke(); g.lineWidth = 12; g.strokeStyle = i.a; g.stroke(); g.lineWidth = 4; g.strokeStyle = i.b; g.stroke(); } }
    else if (INVIS[k] || sh === 'khoi') C('M-96 -8 L96 -8 C104 -2 100 6 90 6 C80 6 82 18 72 18 C62 18 64 6 52 6 L-20 6 C-30 6 -28 20 -38 20 C-48 20 -46 6 -58 6 L-90 6 C-102 6 -104 -4 -96 -8Z', i.a);
    else { R(-98, -11, 196, 26, 12, roast(i.a, 0.2)); for (const u of [-62, -14, 34]) L([[u, -2], [u + 26, 5]], i.b, 5); }
  });
}
// Miếng chiên theo đúng nguyên liệu, nửa bề rộng khoảng 34: tôm có đuôi, đùi gà, cá, khoanh mực, trứng ốp
const fryKey = r => r.ing[0] === 'bot' ? 'bot' : r.ing.includes('trung') && !r.ing.some(k => /^(khoaitay|bot|raubina|catim)$/.test(k)) ? 'trung' : /viên|Chả cá/.test(r.ten) ? 'bot' : r.ing.find(k => /^(dui|xucxich|tom|muc|ca)$/.test(ING[k].shape)) || visible(r)[0];
const fryCol = k => mix(golden, k === 'ca' || k === 'bot' ? '#f7d9a0' : ING[k].a, k === 'bot' || k === 'ca' ? 0.3 : 0.2);
function fried(k, c, crumbs = true, dots = true) { // crumbs: true là đã chín; trong chảo là độ chín 0..1.6
  const sh = k === 'bot' ? 'bot' : ING[k].shape;
  if (sh === 'tom') { C('M22 -12 L40 -26 L40 -10 L46 2 L26 2Z', '#ff7a4a', 3); C('M30 -10 C20 -34 -28 -32 -34 -2 C-36 18 -20 26 -10 20 C-2 14 -10 6 -6 0 C2 -8 16 0 26 2 C32 0 32 -6 30 -10Z', c); }
  else if (sh === 'dui') at(0, 0, 0.86, 0.2, () => SHAPES.dui(c, '#fff'));
  else if (sh === 'ca') at(0, 0, 0.86, 0, () => SHAPES.ca(c, light(c, 0.35)));
  else if (sh === 'xucxich') at(0, 0, 0.9, 0, () => SHAPES.xucxich(mix(c, '#d9502f', 0.55), '#ffd0a0'));
  else if (sh === 'muc') { E(0, 0, 32, 25, c); E(0, 1, 15, 10, '#fff6e0', 3); }
  else if (sh === 'trung') { C('M-38 2 C-42 -20 -14 -18 -4 -25 C14 -34 40 -20 38 -2 C44 16 20 18 8 23 C-12 32 -38 22 -38 2Z', mix('#fffdf6', c, crumbs === true ? 0.12 : clamp((crumbs - 0.45) * 1.1, 0, 0.85))); E(0, -3, 16, 13, '#ffc02e', 3); shine(-5, -8, 5, 3); return; }
  else if (sh === 'khoi') at(0, 0, 0.8, 0, () => SHAPES.khoi(c, '#fff0c0'));
  else C('M-34 4 C-36 -22 26 -26 34 -4 C36 20 -26 26 -34 4Z', c);
  if (dots && sh !== 'xucxich') for (let i = 0; i < 6; i++) if (sh !== 'muc' || i % 3) E(-20 + i * 8, (i % 2) * 8 - (sh === 'muc' ? 20 : 8), 2.4, 2, '#fff0b8', 0);
}
const STAPLE = { banhpho: 1, bun: 1, mi: 1, mien: 1, soba: 1, pasta: 1, gao: 1, nep: 1, bot: 1, banhmi: 1, banhtrang: 1, banhgao: 0 };
const INVIS = { xidau: 1, muoi: 1, duong: 1, mat: 1, sua: 1, suadac: 1, bobeo: 1, vani: 1, lachuoi: 1, cari: 1, miso: 1, kem: 1, suachua: 1, dua: 1, siro: 1, cumin: 1, bot: 1, lanho: 1, nghetay: 1, me: 1, ladua: 1, da: 1, soda: 1, cacao: 1, matcha: 1 };
const visible = r => { const v = r.ing.filter(k => !STAPLE[k] && !INVIS[k]); if (/^(pudding|cake|pie|cookie|bread)$/.test(r.arch)) return v.filter(k => k !== 'trung'); if (r.arch === 'pancake' && v.length > 1) return v.filter(k => k !== 'trung'); return v.length ? v : r.ing.filter(k => !STAPLE[k]).slice(0, 1); };
const isMeat = k => /^(thit|dui)$/.test(ING[k].shape);
const tops = r => visible(r).map(k => isMeat(k) && /viên/.test(r.ten) ? '_vien' : (isMeat(k) || k === 'giambong') && r.arch === 'canh' && r.ing.includes('bot') ? '_hoanh' : k); // thứ nổi trên mặt món
function grains(n, x, y, rx, ry, a, q) { for (let i = 0; i < n; i++) { const w = i * 2.4, d = Math.sqrt((i + 0.5) / n); E(x + Math.cos(w) * rx * d, y + Math.sin(w) * ry * d, 5.5, 3, i % 3 ? '#fffef8' : a, 0, q() * 3); } }
const main = r => r.ing.find(k => /^(thit|dui|ca|phile|tom|muc|cua|xucxich)$/.test(ING[k].shape)) || visible(r)[0] || r.ing[0];
const SOUPBASE = { canh: '#ffe3a0', pho: '#f5c987', kho: '#c96a2c', che: '#fff1d2' };
function mainColor(r) { const i = ING[r.ing[0]]; return r.ing[0] === 'dua' || r.ing[0] === 'nep' ? '#fff6e4' : r.ing[0] === 'kem' ? '#fff6dc' : r.ing[0] === 'ca' ? '#f5dcb8' : i.a; }
function soupColor(r) { const f = r.ing[0]; const pale = /^(banhpho|bun|mi|mien|gao|thitga|thitbo|thitheo|thitvit|bot|soba|tom|ca|ngheu|trung)$/.test(f); return mix(SOUPBASE[r.arch] || '#ffe3a0', mainColor(r), pale ? 0.12 : 0.62); }
const golden = '#eda63f';

const PLATED = {
  pho(r, c, q, n) { bowlBack(c); E(0, 4, 106, 38, soupColor(r), 3); const nd = r.ing.find(k => ING[k].shape === 'soi' && k !== 'gia') || 'bun'; noodles(ING[nd].a, ING[nd].b, 4); if (n) scatter(tops(r).filter(k => GIA[k] || ING[k].shape !== 'soi' || k === 'gia'), 7, 76, 20, -10, q, 1.2); bowlFront(c); },
  canh(r, c, q, n) { bowlBack(c); const chao = r.ing.some(k => /^(gao|yenmach|nep)$/.test(k)) && r.arch === 'canh', s = chao ? mix(soupColor(r), '#fff6e2', 0.35) : soupColor(r); E(0, 4, 106, 38, s, 3); if (chao) grains(34, 0, 5, 96, 31, dark(s, 0.1), q); g.globalAlpha *= 0.5; E(-34, -6, 30, 7, light(s), 0, -0.1); g.globalAlpha /= 0.5; scatter(tops(r), n ? (chao ? 7 : 9) : 5, 78, 22, 4, q, 1.2); bowlFront(c); },
  kho(r, c, q, n) { bowlBack(c); const s = soupColor(r); E(0, 4, 106, 38, s, 3); scatter(tops(r), 10, 78, 22, 0, q, 1.35, 0.5); if (n && r.ing.includes('kem') || r.ing.includes('dua')) L([[-50, 6], [-20, -8], [14, 10], [46, -4]], '#fff8ea', 5); bowlFront(c); },
  che(r, c, q, n) { if (r.ing.some(k => /^(nep|bot|phomai)$/.test(k))) { bowlBack(c); E(0, 4, 106, 38, soupColor(r), 3); for (const [x, y] of [[-46, -6], [44, -6], [0, -20], [-20, 14], [30, 16]]) { E(x, y, 25, 22, r.ing[0] === 'sua' && r.ing[1] === 'bot' ? '#c8763a' : '#fffdf6'); shine(x - 8, y - 9, 7, 4); } if (n) scatter(visible(r), 4, 60, 14, 0, q, 0.7); bowlFront(c); } else PLATED.canh(r, c, q, n); if (r.ing.includes('da')) for (const x of [-40, 0, 38]) at(x, -14, 0.5, 0, () => SHAPES.khoi('#dff6ff', '#fff')); },
  mixao(r, c, q, n) { plate(c); const nd = r.ing.find(k => ING[k].shape === 'soi' && k !== 'gia') || 'mi'; const a = mix(ING[nd].a, mainColor(r), 0.3); noodles(a, dark(a, 0.2), 7, 1.18); if (n) scatter(visible(r).filter(k => k !== nd), 8, 60, 18, -12, q, 1.15); },
  pasta(r, c, q, n) { plate(c); const cut = r.ing[0] === 'khoaitay' || r.ing[0] === 'bot'; if (cut) scatter(['banhgao'], 14, 80, 26, 4, q, 1.1, 0.2); else noodles('#ffdf85', '#e0b050', 9, 1.12); E(0, -14, 52, 18, r.ing[0] === 'pasta' ? '#ffe9a8' : mainColor(r), 3); if (n) scatter(visible(r).filter(k => k !== 'pasta'), 7, 52, 14, -20, q, 1); },
  com(r, c, q, n) { // chén cơm úp giữa đĩa, đồ ăn bày quanh phía trước nên luôn thấy cơm
    plate(c); const a = r.ing[0] === 'soba' ? '#c9ad8a' : mix('#fffdf4', /^(nghe|nghetay|cari)$/.test(r.ing[0]) ? '#ffc21f' : r.ing[0] === 'ot' ? '#f58a3c' : mainColor(r), /^(gao|trung|xidau|que|cahoi|kimchi)$/.test(r.ing[0]) || isMeat(r.ing[0]) ? 0 : 0.36), v = visible(r), mixed = /chiên|trộn|Biryani|Plov|Polo|Paella|Risotto|Arroz|Pilav|mực|xào|Mujaddara/.test(r.ten), egg = v.includes('trung');
    C('M-80 12 C-78 -34 -44 -62 0 -62 C44 -62 78 -34 80 12 C48 34 -48 34 -80 12Z', a); shine(-34, -36, 20, 8, -0.5, 0.6);
    for (let i = 0; i < 34; i++) { const x = (q() - 0.5) * 136, y = 14 - q() * 66 * (1 - (x / 82) ** 2); E(x, y, 5.5, 2.8, i % 2 ? '#fff' : dark(a, 0.12), 0, q() * 3); }
    if (!n) return; const w = v.filter(k => k !== 'trung' || v.length === 1);
    if (mixed) scatter(w, 9, 60, 24, -20, q, 0.9);
    if (egg) at(0, -52, 1.05, -0.05, () => fried('trung', golden));
    const m = mixed ? 5 : 8; for (let i = 0; i < m; i++) { const z = lerp(2.75, 0.39, i / (m - 1)); piece(w[Math.floor(i * w.length / m)], Math.cos(z) * 88, 6 + Math.sin(z) * 26, 1.2, q() * 1.2 - 0.6, 0.35); }
  },
  xoi(r, c, q, n) { shadow(0, 30, 130, 34); g.save(); g.scale(2.75, 1.75); g.translate(0, 5); g.rotate(0.12); LK = 0.45; SHAPES.laln('#5cb85a', '#94de7e'); LK = 1; g.restore(); const a = mainColor(r); C('M-72 14 C-62 -52 62 -52 72 14 C40 36 -40 36 -72 14Z', mix('#fff8ea', a, 0.75)); for (let i = 0; i < 26; i++) { const x = (q() - 0.5) * 112, y = 12 - q() * 46 * (1 - Math.abs(x) / 76); E(x, y, 5, 3, light(a, 0.45), 0, q() * 3); } if (n) scatter(visible(r), 5, 50, 10, -18, q, 1.1); },
  xao(r, c, q) { plate(c); scatter(visible(r), 17, 80, 28, -4, q, 1.35, 0.5); },
  goi(r, c, q, n) { bowlBack(c); E(0, 4, 106, 38, light(c, 0.7), 3); const v = visible(r); scatter(['xalach'], 7, 84, 24, 2, q, 1.5, 0); scatter(v, n ? 15 : 9, 74, 24, -14, q, 1.3, 0); if (r.ing[0] === 'suachua') E(0, -8, 60, 18, '#fffefa', 3); bowlFront(c); },
  chien(r, c, q, n) {
    plate(c); const m = fryKey(r), a = fryCol(m), rest = visible(r).filter(k => k !== m && !(m === 'bot' && k === 'ca'));
    if (m === 'khoaitay' && !r.ing.includes('trung')) for (let i = 0; i < 20; i++) at((q() - 0.5) * 116, 14 - (i / 20) * 40 + q() * 12, 1, q() * 2.6 - 1.3, () => { R(-6, -30, 12, 60, 3, i % 3 ? '#ffd35a' : '#f2b53a', 3); L([[-2, -22], [-2, 20]], '#fff0a8', 2.5); });
    else if (m === 'trung') { if (n) scatter(rest, 8, 92, 28, 2, q, 1.25, 0.3); for (const [x, y] of [[-34, -8], [38, 8]]) at(x, y, 1.45, x / 200, () => { LK = 0.75; fried('trung', a); LK = 1; }); }
    else if (ING[m]?.shape === 'ca' && !/Chả/.test(r.ten)) for (const [x, y, t] of [[-26, -18, -0.12], [26, 14, 0.06]]) at(x, y, 1.75, t, () => { LK = 0.7; fried(m, a); LK = 1; });
    else for (const [x, y, t] of [[-52, -4, -0.3], [4, -24, 0.1], [58, -4, 0.4], [-18, 20, -0.1], [38, 26, 0.3]]) at(x, y, 1.08, t, () => fried(m, a));
    if (n && r.ing.includes('khoaitay') && m === 'ca') for (let i = 0; i < 7; i++) at(-92 + i * 13, 24 + (i % 2) * 8, 0.8, i - 3, () => R(-6, -26, 12, 52, 3, '#ffd35a', 3));
    if (n && m !== 'trung') scatter(rest, 5, 88, 24, 10, q, 0.95, 0.2); if (n) { E(100, 16, 26, 14, '#fff', 3); E(100, 14, 18, 8, r.ing.includes('suachua') || r.ing.includes('kem') ? '#fff6e0' : r.ing.includes('socola') ? '#70402a' : '#e8452a', 0); }
  },
  vien(r, c, q, n) { plate(c); const a = mix(mainColor(r), '#de8f3a', /nep|duong|dautay|dauxanh|ladua/.test(r.ing.join()) && !r.ing.includes('vung') ? 0.05 : 0.4); for (const [x, y] of [[-34, -8], [34, -8], [0, -34], [-66, 14], [0, 16], [66, 14]]) { E(x, y, 34, 30, a); shine(x - 11, y - 12, 9, 5); if (n) { E(x + 8, y - 8, 3, 2, '#fff6d8', 0); E(x - 4, y + 6, 3, 2, '#fff6d8', 0); } } if (n && visible(r)[1]) scatter(visible(r).slice(1), 4, 90, 20, 26, q, 0.9, 0); },
  xien(r, c, q, n) { plate(c); const v = visible(r); for (let i = 0; i < 3; i++) at(0, -22 + i * 26, 1, -0.12, () => { L([[-128, 0], [122, 0]], LINE, 9); L([[-128, 0], [122, 0]], '#e6c07a', 5); for (let j = 0; j < 5; j++) piece(v[(j + i) % Math.min(v.length, 3)], -64 + j * 34, 0, 1.25, 0.2, 0.7); }); },
  nuong(r, c, q, n) { plate(c); const mk = main(r); if (ING[mk].shape === 'xucxich') { drawIng(mk, 6, -34, 1.35, { cook: 0.7, marks: 1, rot: -0.12 }); drawIng(mk, -10, 0, 1.35, { cook: 0.7, marks: 1, rot: -0.05 }); } else drawIng(mk, -6, -20, 1.55, { cook: 0.8, marks: 1, rot: 0.1 }); if (n) scatter(visible(r).filter(k => k !== main(r)), 6, 96, 20, 20, q, 1.1, 0.3); },
  hap(r, c, q, n) { plate(c); if (r.ing[0] === 'trung') { E(0, 0, 90, 32, '#ffd96a'); shine(-30, -10, 24, 6, 0); } else drawIng(main(r), 0, -10, 1.7, { cook: 0.1 }); if (n) scatter(visible(r).filter(k => k !== main(r) && k !== 'trung').concat('hanhla'), 8, 70, 18, -6, q, 0.95, 0); },
  hapla(r, c, q) { shadow(0, 34, 130, 34); for (const [x, y] of [[-56, 4], [56, 4], [0, 14]]) at(x, y, 1, x / 400, () => { C('M-54 24 L-46 -34 L46 -34 L54 24 C30 34 -30 34 -54 24Z', '#5fb055'); L([[0, -34], [0, 28]], '#f2dca0', 6); L([[-50, -4], [50, -4]], '#f2dca0', 6); L([[-34, -26], [-30, 18]], '#93d67c', 3); }); at(0, -42, 1, 0, () => { C('M-40 14 C-30 -20 30 -20 40 14Z', mix('#fff6e4', mainColor(r), 0.4)); scatter(visible(r), 3, 20, 5, 0, q, 0.8); }); },
  banhbao(r, c, q, n) { if (n) { shadow(0, 50, 136, 30); C('M-128 0 L-122 46 C-80 72 80 72 122 46 L128 0Z', '#dba55c'); L([[-124, 24], [-60, 42], [0, 47], [60, 42], [124, 24]], '#b87c38', 5); E(0, 0, 128, 44, '#f0c987'); E(0, 0, 108, 34, '#fff2d2', 3); } const f = ['anhdao', 'vietquat', 'gao'].includes(r.ing[0]) ? r.ing[0] : r.ing[1]; for (const [x, y] of [[0, -18], [-56, 0], [56, 0], [0, 12]]) { C(`M${x - 38} ${y + 10} C${x - 38} ${y - 26} ${x - 10} ${y - 34} ${x} ${y - 38} C${x + 10} ${y - 34} ${x + 38} ${y - 26} ${x + 38} ${y + 10} C${x + 20} ${y + 20} ${x - 20} ${y + 20} ${x - 38} ${y + 10}Z`, mix('#fffaf0', ING[f].a, 0.12)); for (const d of [-14, 0, 14]) L([[x + d / 3, y - 32], [x + d, y - 14]], '#d9b98c', 3); if (n) E(x, y - 32, 5, 4, ING[f].a, 2); } },
  cuon(r, c, q, n) { plate(c); const w = /banhmi/.test(r.ing[0]) ? '#f0c480' : r.ing[0] === 'banhtrang' ? '#fffaf0' : mainColor(r); const fill = r.ing.slice(1); for (const [x, y] of [[-52, -12], [20, -26], [-20, 14], [56, 4]]) { C(`M${x - 40} ${y - 4} L${x + 20} ${y - 24} C${x + 44} ${y - 24} ${x + 44} ${y + 16} ${x + 20} ${y + 18} L${x - 40} ${y + 34} C${x - 58} ${y + 30} ${x - 58} ${y} ${x - 40} ${y - 4}Z`, r.fried ? golden : w); E(x + 22, y - 3, 17, 20, r.fried ? '#f7cc80' : light(w, 0.4), 3); fill.slice(0, 3).forEach((k, i) => E(x + 17 + i * 6, y - 8 + (i % 2) * 11, 6, 6, ING[k].a, 2)); } if (n) scatter(['rauthom'], 4, 96, 18, 26, q, 1, 0); },
  cuonchien(r, c, q, n) { PLATED.cuon({ ...r, fried: 1 }, c, q, n); },
  kep(r, c, q) {
    plate(c); const top = '#e8a850', ks = r.ing.filter(k => k !== 'banhmi').slice(0, 4);
    if (r.c === 0) { // bánh mì Việt Nam: ổ dài, giòn, nhân đầy
      at(0, -4, 1, -0.06, () => { C('M-124 8 C-126 44 126 44 124 8Z', '#d99440'); ks.concat('rauthom').forEach((k, j, z) => { for (let i = 0; i < 4; i++) piece(k, -94 + i * 50 + j * 50 / z.length, 2 - (j % 2) * 7, 1.45, q() - 0.5, isMeat(k) ? 0.4 : 0); }); C('M-128 2 C-130 -62 130 -62 128 2 C80 -14 -80 -14 -128 2Z', top); for (const u of [-70, -22, 26, 72]) C(`M${u - 16} -26 C${u - 6} -42 ${u + 10} -42 ${u + 18} -34 C${u + 8} -30 ${u - 4} -24 ${u - 16} -26Z`, '#fff0cf', 2.5); shine(-84, -28, 14, 4, -0.5); }); return;
    }
    C('M-80 24 C-80 42 80 42 80 24 L80 12 L-80 12Z', top); let y = 14; for (const k of ks) { y -= 15; layer(k, 0, y + 6, 0.86); } y -= 2;
    C(`M-82 ${y} C-84 ${y - 62} 84 ${y - 62} 82 ${y}Z`, top); shine(-44, y - 30, 14, 5, -0.4); for (const [u, v] of [[-34, 26], [-8, 36], [22, 30], [44, 18], [4, 20]]) E(u, y - v, 4, 2.6, '#fff4d0', 0, 0.4);
  },
  pizza(r, c, q) { shadow(0, 34, 140, 38); E(0, 10, 138, 58, '#c98a4a'); E(0, 2, 126, 52, '#eeb458'); const s = mainColor(r); E(0, 0, 106, 42, s, 0); g.globalAlpha *= 0.7; for (let i = 0; i < 8; i++) E(Math.cos(i * 0.8) * 62, Math.sin(i * 0.8) * 23, 22, 10, '#fff0a8', 0); g.globalAlpha /= 0.7; scatter(visible(r).filter((k, i) => i || r.ing.length < 3), 11, 86, 32, 0, q, 1.15, 0.2); for (const a of [0.4, 1.5, 2.6]) L([[-Math.cos(a) * 124, -Math.sin(a) * 50], [Math.cos(a) * 124, Math.sin(a) * 50]], '#b8732e', 2); },
  pie(r, c, q) { plate(c); const f = r.ing.find(k => k !== 'bot'); const v = r.seed % 2; const a = mix(ING[f].shape === 'trung' ? '#ffd65a' : ING[f].a, '#ffce7a', 0.15); if (v) { C('M-96 0 L-80 34 C-40 50 40 50 80 34 L96 0Z', '#d99440'); E(0, -2, 98, 36, '#efb660'); E(0, -4, 80, 26, a, 3); for (let i = -2; i < 3; i++) { L([[i * 30 - 14, -28 + Math.abs(i) * 5], [i * 30 + 14, 20 - Math.abs(i) * 5]], '#efb660', 9); } L([[-76, -8], [76, -8]], '#efb660', 9); L([[-68, 8], [68, 8]], '#efb660', 9); } else { C('M-104 26 L70 -44 C92 -30 104 0 104 26Z', '#efb660'); C('M-104 26 L104 26 L104 44 L-98 44Z', '#d99440'); C('M-74 20 L66 -30 C80 -18 88 2 90 20Z', a, 3); if (f === 'trung') for (const [x, y] of [[14, 0], [46, -8], [52, 12], [-10, 12]]) E(x, y, 9, 4.5, '#c97a2a', 0); else scatter([f], 4, 40, 10, 6, q, 1); } },
  bread(r, c, q, n) { shadow(0, 40, 130, 30); C('M-140 30 L-120 0 L120 0 L140 30 L134 48 L-134 48Z', '#d6a062'); const f = r.ing[0] === 'bot' ? r.ing[1] : r.ing[0], v = r.seed % 4, a = mix('#e39a42', r.ing[0] === 'socola' ? '#70402a' : '#f0b455', 0.4); if (v === 0) for (const y of [4, 24]) { E(0, y - 18, 116, 24, a); for (let x = -76; x <= 70; x += 36) L([[x, y - 28], [x + 18, y - 10]], '#fff0cf', 7); } else if (v === 1) { E(0, -8, 94, 48, a); E(0, -12, 34, 14, '#d6a062'); for (let i = 0; i < 12; i++) E(Math.cos(i * 0.52) * 66, -10 + Math.sin(i * 0.52) * 30, 4, 3, '#fff6da', 0); } else if (v === 2) for (const x of [-60, 60, 0]) { E(x, x ? -4 : 12, 48, 36, a); g.beginPath(); for (let t = 0; t < 14; t += 0.3) g.lineTo(x + Math.cos(t) * t * 2.6, (x ? -6 : 10) + Math.sin(t) * t * 1.8); g.lineWidth = 5; g.strokeStyle = '#a85c22'; g.stroke(); } else { C('M-92 24 C-104 -58 104 -58 92 24Z', a); L([[-40, -28], [-20, 6]], '#fff0cf', 8); L([[0, -34], [14, 4]], '#fff0cf', 8); L([[42, -28], [52, 4]], '#fff0cf', 8); } if (n && f && !INVIS[f]) scatter([f], 5, 84, 14, 34, q, 0.95); },
  cake(r, c, q, n) { plate(c); if (/Taiyaki|Bungeoppang/.test(r.ten)) { for (const [x, y, t] of [[-22, -20, -0.1], [22, 16, 0.08]]) at(x, y, 1.6, t, () => { SHAPES.ca('#e39a42', '#f3bf6c'); for (const u of [-4, 6, 16]) L([[u, -8], [u + 4, 0], [u, 8]], '#b8702a', 2.5); }); return; } g.translate(0, -4); const f = r.ing[0], a = f === 'trung' || f === 'bot' ? '#f7cc68' : ING[f].a; C('M-84 -24 L-84 28 C-60 46 60 46 84 28 L84 -24Z', mix(a, '#f2c069', 0.35)); g.beginPath(); g.moveTo(-82, 4); g.quadraticCurveTo(0, 38, 82, 4); g.lineWidth = 9; g.strokeStyle = '#fff6e0'; g.stroke(); g.translate(0, -18); g.beginPath(); g.moveTo(-84, -8); for (let i = 0; i < 6; i++) { const u = -84 + i * 28, d = [10, 17, 22, 22, 17, 10][i]; g.quadraticCurveTo(u + 14, d + 16, u + 28, i === 5 ? -8 : [12, 18, 20, 18, 12][i]); } g.closePath(); paint(light(a, 0.12)); E(0, -8, 84, 30, light(a, 0.12)); shine(-44, -18, 18, 5, -0.2); if (n) { E(0, -14, 40, 13, '#fffdf6', 3); const t = r.ing.find(k => /tron|chum|dau|anhdao|hat|tao|carot|gai|khoi/.test(ING[k].shape) && !INVIS[k]); for (const x of [-52, 0, 52]) t ? piece(t, x, x ? -8 : -24, 1.15) : E(x, x ? -10 : -24, 11, 8, '#fff', 3); } },
  cookie(r, c, q) { plate(c); const a = mix('#e8ad5c', mainColor(r) === '#fff8ea' ? '#f7d08a' : mainColor(r), 0.28); [[-60, -4], [0, -20], [60, -4], [-30, 18], [32, 18]].forEach(([x, y], i) => { if (r.seed % 3 === 0) star(x, y, 36, a); else if (r.seed % 3 === 1) E(x, y, 34, 25, a); else at(x, y, 1.6, 0, () => C('M0 14 C-30 -6 -16 -26 0 -12 C16 -26 30 -6 0 14Z', a, 3)); const f = visible(r)[0]; if (f) piece(f, x, y - 2, 0.62); }); },
  pancake(r, c, q, n) { plate(c); const a = mix('#f0b858', mainColor(r), r.ing[0] === 'bot' ? 0 : 0.3); if (r.seed % 2) { for (let i = 0; i < 3; i++) E(0, 16 - i * 14, 84, 28, i === 2 ? light(a, 0.15) : a); } else { C('M-104 14 C-96 -56 96 -56 104 14 C60 32 -60 32 -104 14Z', a); for (let i = 0; i < 9; i++) E(-64 + i * 16, -14 - (i % 3) * 8, 6, 4, dark(a, 0.18), 0); } if (n) scatter(visible(r), 7, 66, 13, r.seed % 2 ? -18 : 14, q, 1.1, 0.1); },
  sushi(r, c, q, n) { shadow(0, 46, 130, 22); R(-132, 12, 264, 26, 8, '#c98a4e'); R(-112, 38, 24, 14, 3, '#a86c38', 3); R(88, 38, 24, 14, 3, '#a86c38', 3); const roll = r.ing[0] === 'rongbien' || r.ing.includes('rongbien') && r.ing[0] === 'duachuot'; for (const x of [-80, 0, 80]) { if (roll) { E(x, -12, 34, 32, '#2f4f40'); E(x, -14, 26, 24, '#fffdf4', 2); r.ing.filter(k => k !== 'rongbien' && k !== 'gao').forEach((k, i, z) => E(x + (i - (z.length - 1) / 2) * 12, -14, 7, 9, ING[k].a, 2)); } else { R(x - 34, -14, 68, 32, 14, '#fffdf4'); const i = ING[r.ing[0]]; C(`M${x - 40} -10 C${x - 34} -40 ${x + 34} -40 ${x + 40} -10 C${x + 20} -2 ${x - 20} -2 ${x - 40} -10Z`, i.shape === 'trung' ? '#ffd65a' : i.a); L([[x - 16, -28], [x - 8, -12]], i.b, 4); L([[x + 8, -28], [x + 16, -12]], i.b, 4); if (r.ing.includes('rongbien')) R(x - 7, -32, 14, 48, 3, '#2f4f40', 3); } } if (n) for (const x of [-40, 40]) piece('gung', x, 4, 0.7); },
  pudding(r, c, q, n) { if (/^(Kem (?!cháy|Catalana)|Chè gạo nướng)/.test(r.ten) && /^Kem/.test(r.ten)) { const a = r.ing[0] === 'sua' || r.ing[0] === 'kem' ? '#fff4da' : mainColor(r), v = visible(r); shadow(0, 62, 74, 14); C('M-10 26 L-14 54 C-46 58 -46 66 0 66 C46 66 46 58 14 54 L10 26Z', '#dff4fa'); for (const [x, y, z] of [[-34, -24, a], [34, -24, light(mix(a, '#ffb0c0', 0.35), 0.2)], [0, -52, light(a, 0.25)]]) { E(x, y, 36, 34, z); shine(x - 12, y - 13, 9, 5); } C('M-84 -14 C-74 36 74 36 84 -14Z', '#bfe8f4'); g.globalAlpha *= 0.7; L([[-60, 2], [-44, 14]], '#fff', 7); g.globalAlpha /= 0.7; if (n) { if (v.length) scatter(v, 4, 44, 12, -48, q, 0.85); C('M34 -60 L66 -104 L78 -94 L50 -50Z', '#e8b060', 3); piece('bacha', -10, -86, 0.9, -0.4); } return; } plate(c); const f = r.ing[0] === 'bot' || r.ing[0] === 'trung' ? '#ffd86a' : r.ing[0] === 'sua' ? '#fff6e8' : mainColor(r); if (r.seed % 2) { C('M-60 20 L-46 -44 C-30 -58 30 -58 46 -44 L60 20 C36 36 -36 36 -60 20Z', f); E(0, -44, 46, 15, r.ing.includes('duong') && r.ing.includes('trung') ? '#b05a1e' : light(f, 0.3)); shine(-34, -10, 5, 18, 0.2); } else { C('M-66 -20 L-44 40 L44 40 L66 -20Z', '#dff4fa'); C('M-58 -12 L-40 34 L40 34 L58 -12Z', f, 0); L([[-50, 8], [50, 8]], light(f, 0.5), 9); E(0, -20, 66, 20, light(f, 0.2)); } if (n) { const v = visible(r)[0] || 'anhdao'; const y = r.seed % 2 ? -50 : -26; piece(v, -12, y, 1.1); piece(v, 14, y + 2, 1.1, 0.8); piece('bacha', 2, y - 12, 0.8, -0.5); } },
  gratin(r, c, q) { shadow(0, 50, 140, 26); R(-150, -6, 40, 22, 10, c); R(110, -6, 40, 22, 10, c); C('M-126 -8 L-112 42 C-60 62 60 62 112 42 L126 -8Z', c); E(0, -8, 126, 42, light(c, 0.4)); E(0, -10, 110, 34, '#f7bf52', 3); scatter(visible(r), 12, 90, 24, -10, q, 1.15, 0.5); g.globalAlpha *= 0.75; for (let i = 0; i < 9; i++) E((q() - 0.5) * 170, -10 + (q() - 0.5) * 40, 15, 6, '#ffe08a', 0); g.globalAlpha /= 0.75; },
  dip(r, c, q, n) { plate('#ffc94d'); for (const [x, t] of [[-92, 0.4], [92, -0.4], [-70, -0.4], [70, 0.4]]) at(x, 6, 1, t, () => C('M-26 14 L0 -30 L26 14Z', '#eab866')); C('M-68 -8 C-62 38 62 38 68 -8Z', '#6cc4e0'); const a = r.ing[0] === 'dauga' ? '#f0d29a' : r.ing[0] === 'catim' ? '#d9c08a' : mainColor(r); E(0, -10, 68, 24, a); g.beginPath(); for (let t = 0; t < 16; t += 0.3) g.lineTo(Math.cos(t) * t * 3.2, -10 + Math.sin(t) * t * 1.1); g.lineWidth = 5; g.strokeStyle = light(a, 0.5); g.stroke(); if (n) scatter(visible(r).slice(1), 4, 34, 9, -14, q, 0.8, 0); },
};

// ---- Đồ uống --------------------------------------------------------------------------------
const LIQ = { chanh: '#eef7a6', traidua: '#eefaf2', thotnot: '#f7f0dc', dua: '#fff8ec', soda: '#dff6fb', chuoi: '#fff0a4', tao: '#f7cf62', le: '#f1f0b2', hoacuc: '#f7d66e', hoanhai: '#f8ecA8'.toLowerCase(), comchay: '#f6f2b8', bacha: '#a8e6bc', sa: '#eef0a8', gung: '#f2cb66', que: '#cf7c40', trado: '#c0491f', tra: '#d98a34', tralong: '#d3dd7a', caphe: '#5a3220', quabo: '#cfe27c', kiwi: '#a9da5a', thanhlong: '#f57fb0', saurieng: '#ffe88f', mit: '#ffd25a', hongxiem: '#d9a274', mangcau: '#f7fbe8', oi: '#ffb3a8', vai: '#ffdfe0', nhan: '#eed39a', dualuoi: '#ffc98a', chanhday: '#ffc22e', dao: '#ffbd92', man: '#a8407a', luamach: '#d9a24c', gao: '#fffaf0', ngo: '#ffe07a', sua: '#fffdf8', suachua: '#fffefa', lac: '#e8cfa4', dautuong: '#fff3d2', hanhnhan: '#f7e6cc', hatdecuoi: '#cfe09a', hatsen: '#fff4d8', vung: '#b3a79c', ocho: '#e3cdaa', khoailang: '#ffb65a', khoaimo: '#b48ae0', khoaimon: '#d0b8ea', mia: '#dfe88a', carot: '#ff9a3a', cachua: '#f2553f', vani: '#fff6dc', nho: '#8a3f9e', vietquat: '#6a5ac8', duong: '#d08a44', rauxanh: '#8fd05a', ladua: '#8fdc7c', hungque: '#b9dd8a', mat: '#ffc552', cam: '#ffa63a', tac: '#ffb648', buoi: '#ffc0a0', duachuot: '#c8eaa0', hibiscus: '#d42a50', rongbien: '#a9c088', hong: '#f29a4a', thila: '#eae7a0', xothom: '#dbe3a8', kinhgioi: '#d9e39a', roingua: '#e6ec9e', nhansam: '#eccf82', banhmi: '#b8682c', muoi: '#eef7a6', suongsao: '#4a3f4c', lohoi: '#dcf6e4', luu: '#d9304a', socola: '#6e3d28', cacao: '#80482c', moclan: '#f7eec2', bode: '#f3e39a', bocongan: '#f0d468', hoamoc: '#f0bd6a', oaihuong: '#c9b0ee', ladau: '#d5dd86', labach: '#dde894', luuly: '#8f8aea', dauhoabiec: '#5d6cec', bidao: '#c98a4a', atiso: '#d8c472', me: '#b0703c', mo: '#ffb850', salak: '#f0d9a8', mocqua: '#ffd873' };
function liquid(r) {
  let c = LIQ[r.ing[0]] || ING[r.ing[0]].a;
  if (r.ing.slice(1).some(k => /^(sua|suadac|suachua|kem|dua)$/.test(k))) c = lum(c) < 100 ? mix(c, '#ffcf98', r.ing.includes('sua') ? 0.62 : 0.48) : mix(c, '#fff4e4', r.arch === 'caphe' ? 0.42 : r.arch === 'sinhto' ? 0.25 : 0.4);
  if (r.arch === 'soda' && r.ing.includes('soda')) c = mix(c, '#ffffff', 0.12);
  return c;
}
const GLASS = { // đường viền ly: nửa trên rộng rt, đáy rộng rb, cao h
  tall: [44, 34, 150], cup: [62, 40, 78], mug: [54, 48, 96], wide: [58, 38, 132], jar: [52, 52, 126], small: [44, 36, 96],
};
const GL = { tra: 'cup', trada: 'tall', trasua: 'wide', sinhto: 'wide', daxay: 'wide', caphe: 'small', nong: 'mug', hat: 'jar', sua: 'tall', nau: 'jar', rotda: 'tall', ep: 'tall', soda: 'tall' };
function glassShape(t, y0, y1, pad = 0) { const [rt, rb, h] = GLASS[t]; const w = y => lerp(rt, rb, (y + h / 2) / h) - pad; g.beginPath(); g.moveTo(-w(y0), y0); g.lineTo(-w(y1) + 6, y1 - 4); g.quadraticCurveTo(-w(y1) + 6, y1, -w(y1) + 14, y1); g.lineTo(w(y1) - 14, y1); g.quadraticCurveTo(w(y1) - 6, y1, w(y1) - 6, y1 - 4); g.lineTo(w(y0), y0); g.closePath(); }
function drawGlass(t, fill, c, o = {}) { // fill 0..1
  const [rt, , h] = GLASS[t], top = -h / 2, bot = h / 2; shadow(0, bot + 4, rt * 1.1, 11);
  const solid = t === 'cup' || t === 'mug';
  g.lineCap = 'round'; if (t === 'mug') { g.beginPath(); g.arc(50, 2, 24, -1.3, 1.3); g.lineWidth = 20; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 12; g.strokeStyle = o.v || '#ff8f7a'; g.stroke(); }
  if (t === 'cup') { E(0, bot - 2, 84, 16, '#fffdf8'); g.beginPath(); g.arc(54, -6, 20, -1.4, 1.5); g.lineWidth = 17; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 9; g.strokeStyle = o.v || '#8fd08a'; g.stroke(); }
  if (solid) { glassShape(t, top, bot); paint(o.v || (t === 'mug' ? '#ff8f7a' : '#8fd08a'), 4, 0, 0, rt, h / 2, 'o'); g.globalAlpha *= 0.5; L([[-rt * 0.62, top + 28], [-rt * 0.52, bot - 20]], '#fff', 8); g.globalAlpha /= 0.5; E(0, top, rt, rt * 0.27, '#fffdf8'); if (fill > 0.05) E(0, top + 2 + (1 - fill) * 8, (rt - 8) * (0.7 + 0.3 * fill), rt * 0.2, c, 0); return; }
  g.globalAlpha *= 0.55; glassShape(t, top, bot); paint('#e6f8fc', 0); g.globalAlpha /= 0.55;
  if (fill > 0.01) { const y = bot - 6 - (h - 18) * fill; glassShape(t, y, bot - 5, 6); if (o.c2) { const q = g.createLinearGradient(0, y, 0, bot); q.addColorStop(0, c); q.addColorStop(0.55, c); q.addColorStop(1, o.c2); g.fillStyle = q; g.fill(); } else paint(c, 0, 0, (y + bot) / 2, rt, (bot - y) / 2, 'r'); if (fill > 0.12) { glassShape(t, y, y + 7, 6); paint(light(c, 0.4), 0); } }
  if (o.inside) o.inside(top, bot, h);
  glassShape(t, top, bot); paint(null); L([[-rt + 13, top + 18], [-rt + 17, bot - 34]], 'rgba(255,255,255,.8)', 6);
}
function drawDrink(r, x, y, s = 1, o = {}) {
  const q = rnd(r.seed), t = GL[r.arch], n = o.garnish !== false, c = liquid(r), h = GLASS[t][2], rt = GLASS[t][0], fill = o.fill ?? 0.86, has = k => r.ing.includes(k);
  at(x, y, s, 0, () => {
    if (r.ing[0] === 'traidua') { shadow(0, 72, 74, 14); L([[24, -40], [54, -108]], LINE, 13); L([[24, -40], [54, -108]], '#ff7a8a', 8); C('M-76 -6 C-78 84 78 84 76 -6Z', '#7cc454'); E(0, -8, 76, 26, '#a8dc78'); E(0, -9, 50, 16, '#fff', 3); E(0, -7, 40, 10, '#e4f7f4', 0); shine(-46, 24, 8, 16, 0.3); if (n) { drawIng('hoahong', -46, -26, 0.5); r.ing[1] && r.ing[1] !== 'da' && piece(r.ing[1], 8, -12, 0.9); } return; }
    const fruit = r.ing.find(k => /^(tron|xoai|thom|duahau|dau|tao|le|gai|bo|chuoi|dai|luu)$/.test(ING[k].shape));
    if (n && t !== 'cup' && t !== 'mug' && t !== 'small') { const f = r.arch === 'trasua' ? 14 : 9; L([[8, h / 2 - 20], [29, -h / 2 - 38]], LINE, f + 5); L([[8, h / 2 - 20], [29, -h / 2 - 38]], VESSEL[r.seed % 6], f); }
    const v = VESSEL[(r.seed >> 3) % 6];
    drawGlass(t, fill, c, { v, c2: (r.arch === 'caphe' || r.arch === 'trasua') && (has('suadac') || has('sua')) ? '#fff3dc' : r.arch === 'soda' || r.arch === 'trada' ? light(c, 0.35) : null, inside: (top, bot) => {
      if (fill < 0.3) return;
      if (has('da') || r.arch === 'soda') for (const [u, w, z] of [[-16, 16, 0.3], [14, 26, -0.2], [-4, 46, 0.5]]) { g.globalAlpha *= 0.92; at(u, top + w + (1 - fill) * h * 0.8, 0.36, z, () => SHAPES.khoi('#d8f4ff', '#ffffff')); g.globalAlpha /= 0.92; }
      if (has('tranchau') || has('hatchia')) for (let i = 0; i < 12; i++) E((i % 5 - 2) * 11 + (i > 4 ? 4 : 0), bot - 14 - Math.floor(i / 5) * 10, has('tranchau') ? 6.5 : 3, has('tranchau') ? 6.5 : 3, '#3e211b', 0), has('tranchau') && E((i % 5 - 2) * 11 + (i > 4 ? 2 : -2), bot - 16 - Math.floor(i / 5) * 10, 2, 1.6, '#c99a86', 0);
      if (has('thach') || has('suongsao') || has('lohoi')) for (let i = 0; i < 7; i++) R((i % 4 - 2) * 14, bot - 22 - (i >> 2) * 14, 11, 11, 3, ING[r.ing.find(k => /thach|suongsao|lohoi/.test(k))].a, 2);
      if (has('soda')) for (let i = 0; i < 8; i++) E((q() - 0.5) * 50, bot - 16 - q() * 90, 3, 3, 'rgba(255,255,255,.85)', 0);
    } });
    const top = -h / 2;
    if (n) {
      if (r.arch === 'daxay') { C(`M${-rt} ${top + 4} C${-rt + 4} ${top - 52} ${rt - 4} ${top - 52} ${rt} ${top + 4}Z`, light(c, 0.35)); for (let i = 0; i < 7; i++) E((q() - 0.5) * 70, top - q() * 26, 5, 3, '#fff', 0); }
      const cream = has('kem') || has('trung') || r.arch === 'nong' && (r.seed % 2 || has('keodeo'));
      if (cream) { E(-18, top - 6, 22, 14, '#fffdf4', 3); E(18, top - 6, 22, 14, '#fffdf4', 3); E(0, top - 18, 20, 14, '#fffdf4', 3); if (has('socola') || has('cacao')) for (let i = 0; i < 6; i++) E((q() - 0.5) * 46, top - 6 - q() * 16, 3, 2, '#70402a', 0); }
      const y0 = t === 'cup' || t === 'mug' ? top + 2 : top - 2;
      if (fruit) { const i = ING[fruit]; at(-rt + 6, y0 - 6, 1, -0.3, () => { if (i.shape === 'tron') { E(0, 0, 24, 24, i.a, 3); E(0, 0, 18, 18, light(i.b, 0.2), 0); for (let j = 0; j < 6; j++) L([[0, 0], [Math.cos(j * 1.05) * 17, Math.sin(j * 1.05) * 17]], i.a, 2); } else drawIng(fruit, 0, 0, 0.5); }); }
      const leaf = r.ing.find(k => ING[k].shape === 'la'); if (leaf || r.seed % 3 === 0) { piece(leaf || 'bacha', 10, y0 - (cream ? 26 : 4), 1, -0.5); piece(leaf || 'bacha', -4, y0 - (cream ? 28 : 8), 1, 0.7); }
      const small = r.ing.slice(0, 3).find(k => /^(chum|hoa|hat|anhdao|que|cu)$/.test(ING[k].shape) && !/tranchau|hatchia|caphe/.test(k)); if (small) { piece(small, 18, y0 + (cream ? -20 : 2), 0.9); if (t === 'cup') piece(small, -16, y0 + 2, 0.8); }
    }
  });
}
function drawDish(r, x, y, s = 1, o = {}) {
  if (r.kind === 'uong') return drawDrink(r, x, y, s * 1.08, o);
  at(x, y, s, 0, () => PLATED[r.arch](r, VESSEL[r.seed % 6], rnd(r.seed), o.garnish !== false));
}
const icons = new Map();
function icon(r, x, y, size, gray) { // món vẽ sẵn vào bộ nhớ đệm để sổ và bản đồ chạy mượt
  const key = r.id + '|' + size + (gray ? 'g' : ''); let c = icons.get(key);
  if (!c) {
    if (icons.size > 160) icons.delete(icons.keys().next().value);
    c = document.createElement('canvas'); c.width = c.height = size * 2; const keep = g; g = c.getContext('2d'); g.scale(2, 2);
    if (r.kind === 'uong') drawDish(r, size / 2, size * 0.56, size / 235); else drawDish(r, size / 2, size * 0.5, size / 288);
    if (gray) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#d9c3a2'; g.fillRect(0, 0, size, size); }
    g = keep; icons.set(key, c);
  }
  g.drawImage(c, x - size / 2, y - size / 2, size, size);
}

// ---- Khuôn mặt chung ------------------------------------------------------------------------
function face(x, y, s, mood, t = 0) {
  at(x, y, s, 0, () => {
    const blink = (t % 3.4) < 0.12;
    if (mood === 'vui' || blink) { for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 26, 2, 9, Math.PI, TAU); g.lineWidth = 6; g.strokeStyle = LINE; g.lineCap = 'round'; g.stroke(); } }
    else if (mood === 'sao') for (const d of [-1, 1]) star(d * 26, 0, 15, '#ffd23e', 3);
    else for (const d of [-1, 1]) { const r = mood === 'wow' ? 11 : 8; E(d * 26, 0, r, r * 1.15, LINE, 0); E(d * 26 + 2.5, -3.5, r * 0.4, r * 0.42, '#fff', 0); E(d * 26 - r * 0.32, r * 0.5, r * 0.2, r * 0.2, '#fff', 0); }
    g.globalAlpha *= 0.55; E(-44, 15, 11, 7, '#ff8f8f', 0); E(44, 15, 11, 7, '#ff8f8f', 0); g.globalAlpha /= 0.55;
    if (mood === 'wow') E(0, 20, 8, 10, '#a8322e', 3);
    else if (mood === 'an') { const k = 5 + 4 * Math.abs(Math.sin(t * 12)); E(0, 18, 12, k, '#a8322e', 3); }
    else if (mood === 'lo') { g.beginPath(); g.arc(0, 28, 11, Math.PI * 1.15, Math.PI * 1.85); g.lineWidth = 5; g.strokeStyle = LINE; g.stroke(); }
    else if (mood === 'vui' || mood === 'sao') { C('M-16 12 C-14 34 14 34 16 12Z', '#a8322e', 4); E(0, 25, 7, 4, '#ff8f8f', 0); }
    else { g.beginPath(); g.arc(0, 10, 11, 0.35, Math.PI - 0.35); g.lineWidth = 5; g.strokeStyle = LINE; g.lineCap = 'round'; g.stroke(); }
  });
}

// ---- Khách thú: mỗi bạn một dáng riêng, chân đặt ở y ------------------------------------------
const ANIMALS = [
  ['gautruc', 'Gấu Trúc Bông'], ['tho', 'Thỏ Cà Rốt'], ['meo', 'Mèo Mướp'], ['voi', 'Voi Con'], ['huou', 'Hươu Cao Cổ'],
  ['ech', 'Ếch Xanh'], ['vit', 'Vịt Vàng'], ['cao', 'Cáo Lửa'], ['cuu', 'Cừu Mây'], ['sutu', 'Sư Tử Nhỏ'],
];
function drawAnimal(k, x, y, s, mood = 'cho', t = 0, o = {}) {
  const wave = o.wave ? Math.sin(t * 9) * 0.4 - 2.2 : 0.25;
  const arm = (d, a, col) => at(d * 58, -118, 1, d * -a, () => { R(-13, 0, 26, 66, 13, col); });
  const body = (col, shirt, w = 66) => { E(-28, -6, 26, 14, col); E(28, -6, 26, 14, col); C(`M${-w} -14 C${-w - 8} -90 ${-w + 14} -140 0 -140 C${w - 14} -140 ${w + 8} -90 ${w} -14 C${w - 20} 2 ${-w + 20} 2 ${-w} -14Z`, col); C(`M${-w + 6} -44 C${-w + 6} -100 -30 -126 0 -126 C30 -126 ${w - 6} -100 ${w - 6} -44 C30 -30 -30 -30 ${-w + 6} -44Z`, shirt, 3); L([[-24, -122], [-20, -138]], shadeOf(shirt), 5); L([[24, -122], [20, -138]], shadeOf(shirt), 5); C('M-22 -70 L22 -70 C22 -46 12 -40 0 -40 C-12 -40 -22 -46 -22 -70Z', light(shirt, 0.28), 2.5); g.setLineDash([4, 4]); L([[-18, -64], [18, -64]], '#fffaf0', 2); g.setLineDash([]); heart(0, -54, 0.34, light(shirt, 0.75)); };
  at(x, y, s, 0, () => {
    shadow(0, 2, 84, 14);
    if (k === 'gautruc') {
      body('#fffdf8', '#ff8f7a'); arm(-1, 0.25, '#4a3a3e'); arm(1, wave, '#4a3a3e'); E(-28, -6, 26, 14, '#4a3a3e'); E(28, -6, 26, 14, '#4a3a3e');
      E(-62, -258, 27, 26, '#4a3a3e'); E(62, -258, 27, 26, '#4a3a3e'); E(0, -200, 86, 74, '#fffdf8');
      E(-32, -200, 21, 26, '#4a3a3e', 0, 0.5); E(32, -200, 21, 26, '#4a3a3e', 0, -0.5);
      if (mood === 'vui') for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 30, -196, 9, Math.PI, TAU); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); } else for (const d of [-1, 1]) { const w = mood === 'wow' ? 13 : 10; E(d * 30, -200, w, w, '#fff', 0); E(d * 30, -199, w * 0.6, w * 0.65, LINE, 0); }
      E(0, -178, 11, 7, LINE, 0); g.globalAlpha *= 0.6; E(-56, -172, 12, 8, '#ff9aa0', 0); E(56, -172, 12, 8, '#ff9aa0', 0); g.globalAlpha /= 0.6;
      if (mood === 'an') E(0, -156, 13, 5 + 5 * Math.abs(Math.sin(t * 12)), '#a8322e', 3); else if (mood === 'wow') E(0, -156, 9, 11, '#a8322e', 3); else C('M-15 -166 C-12 -146 12 -146 15 -166Z', '#a8322e', 4); return;
    }
    if (k === 'tho') { body('#fff2f0', '#8fd08a', 60); arm(-1, 0.25, '#fff2f0'); arm(1, wave, '#fff2f0'); at(-32, -250, 1, -0.12, () => { E(0, -50, 22, 64, '#fff2f0'); E(0, -46, 11, 46, '#ffb3bd', 0); }); at(34, -250, 1, 0.3, () => { E(0, -50, 22, 64, '#fff2f0'); E(0, -46, 11, 46, '#ffb3bd', 0); }); E(0, -196, 78, 68, '#fff2f0'); face(0, -198, 1, mood, t); E(0, -190, 7, 5, '#ff8f9a', 2); if (mood === 'vui') R(-7, -186, 14, 12, 3, '#fff', 2); return; }
    if (k === 'meo') { at(70, -40, 1, 0.5, () => { L([[0, 0], [34, -30], [24, -76]], LINE, 26); L([[0, 0], [34, -30], [24, -76]], '#f0a85a', 18); }); body('#f0a85a', '#6cc4e0', 60); arm(-1, 0.25, '#f0a85a'); arm(1, wave, '#f0a85a'); for (const d of [-1, 1]) { C(`M${d * 72} -214 L${d * 70} -286 L${d * 20} -254Z`, '#f0a85a'); C(`M${d * 60} -236 L${d * 60} -266 L${d * 36} -250Z`, '#ffc0b0', 0); } E(0, -200, 82, 66, '#f0a85a'); for (const u of [-16, 0, 16]) L([[u, -262], [u, -244]], '#c4702a', 6); E(0, -184, 34, 22, '#fff2d8', 0); face(0, -202, 1, mood, t); E(0, -192, 7, 5, '#e8677a', 2); for (const d of [-1, 1]) { L([[d * 50, -184], [d * 98, -192]], LINE, 3); L([[d * 50, -176], [d * 98, -172]], LINE, 3); } return; }
    if (k === 'voi') { body('#a9b9d6', '#ffc94d', 74); arm(-1, 0.25, '#a9b9d6'); arm(1, wave, '#a9b9d6'); for (const d of [-1, 1]) { E(d * 98, -206, 48, 58, '#a9b9d6'); E(d * 100, -204, 30, 40, '#ffc2cc', 0); } E(0, -204, 76, 70, '#a9b9d6'); face(0, -218, 1, mood === 'an' ? 'vui' : mood, t); const u = mood === 'an' ? Math.sin(t * 12) * 10 : 0; const tr = [[0, -196], [0, -150], [20, -124 + u], [46, -132 + u]]; L(tr, LINE, 36); L(tr, '#b9c8e2', 28); return; }
    if (k === 'huou') { body('#ffd36a', '#b79ae6', 56); arm(-1, 0.25, '#ffd36a'); arm(1, wave, '#ffd36a'); C('M-28 -120 L-24 -262 L24 -262 L28 -120Z', '#ffd36a'); for (const [u, v] of [[-10, -150], [12, -172], [-8, -196], [10, -218]]) E(u, v, 10, 8, '#c9803a', 0); for (const d of [-1, 1]) { L([[d * 18, -322], [d * 24, -354]], LINE, 9); E(d * 24, -358, 10, 9, '#c9803a', 3); E(d * 64, -304, 26, 12, '#ffd36a', 4, d * -0.4); } E(0, -288, 56, 50, '#ffd36a'); E(0, -262, 44, 26, '#fff0cc', 3); face(0, -298, 0.9, mood, t); return; }
    if (k === 'ech') { E(-60, -10, 40, 18, '#6cc05a'); E(60, -10, 40, 18, '#6cc05a'); body('#7dcf68', '#ff8fb0', 72); arm(-1, 0.25, '#7dcf68'); arm(1, wave, '#7dcf68'); C('M-104 -176 C-104 -238 104 -238 104 -176 C104 -128 -104 -128 -104 -176Z', '#7dcf68'); for (const d of [-1, 1]) { E(d * 52, -236, 32, 32, '#7dcf68'); E(d * 52, -238, 21, 21, '#fff', 3); if (mood === 'vui') L([[d * 52 - 11, -234], [d * 52, -244], [d * 52 + 11, -234]], LINE, 6); else E(d * 52, -236, mood === 'wow' ? 14 : 10, 12, LINE, 0); } g.globalAlpha *= 0.55; E(-74, -172, 15, 9, '#ff8f8f', 0); E(74, -172, 15, 9, '#ff8f8f', 0); g.globalAlpha /= 0.55; if (mood === 'an' || mood === 'wow') E(0, -166, 34, 8 + 7 * Math.abs(Math.sin(t * 11)), '#a8322e', 4); else { g.beginPath(); g.arc(0, -196, 48, 0.5, Math.PI - 0.5); g.lineWidth = 6; g.strokeStyle = LINE; g.lineCap = 'round'; g.stroke(); } return; }
    if (k === 'vit') { E(-28, -2, 30, 11, '#ff9426'); E(28, -2, 30, 11, '#ff9426'); C('M-74 -30 C-92 -110 -40 -146 0 -146 C40 -146 92 -110 74 -30 C40 2 -40 2 -74 -30Z', '#ffdb4a'); C('M-58 -52 C-56 -106 -26 -128 0 -128 C26 -128 56 -106 58 -52 C24 -38 -24 -38 -58 -52Z', '#6cc4e0', 3); at(-72, -110, 1, 0.4, () => E(0, 26, 18, 40, '#ffcf2e')); at(72, -110, 1, o.wave ? wave : -0.4, () => E(0, 26, 18, 40, '#ffcf2e')); C('M-8 -258 C-20 -290 4 -290 2 -264 C16 -288 26 -274 10 -256Z', '#ffdb4a', 4); E(0, -204, 66, 62, '#ffdb4a'); face(0, -214, 1, mood === 'an' ? 'cho' : mood === 'vui' ? 'vui' : mood, t); const o2 = mood === 'an' ? 7 * Math.abs(Math.sin(t * 12)) : mood === 'vui' || mood === 'wow' ? 8 : 2; C(`M-32 ${-184 + o2} C-20 ${-164 + o2} 20 ${-164 + o2} 32 ${-184 + o2}Z`, '#e87a1a', 4); C('M-38 -188 C-20 -212 20 -212 38 -188 C20 -178 -20 -178 -38 -188Z', '#ff9f35'); return; }
    if (k === 'cao') { at(64, -30, 1, 0.3, () => { C('M0 0 C60 0 92 -50 66 -116 C40 -80 0 -60 -10 -20Z', '#f2703a'); C('M66 -116 C78 -86 72 -70 60 -60 C52 -76 44 -78 40 -84Z', '#fff6ea', 3); }); body('#f2703a', '#8fd08a', 56); arm(-1, 0.25, '#f2703a'); arm(1, wave, '#f2703a'); for (const d of [-1, 1]) { C(`M${d * 78} -196 L${d * 84} -292 L${d * 18} -246Z`, '#f2703a'); C(`M${d * 68} -230 L${d * 72} -268 L${d * 42} -246Z`, '#4a3a3e', 0); } C('M-88 -214 C-70 -264 70 -264 88 -214 C74 -172 30 -132 0 -132 C-30 -132 -74 -172 -88 -214Z', '#f2703a'); C('M-84 -206 C-56 -200 -28 -186 0 -160 C28 -186 56 -200 84 -206 C70 -172 30 -132 0 -132 C-30 -132 -70 -172 -84 -206Z', '#fff6ea', 0); face(0, -212, 0.95, mood === 'an' || mood === 'wow' ? mood : mood === 'vui' ? 'vui' : 'cho', t); E(0, -146, 9, 7, LINE, 0); return; }
    if (k === 'cuu') { for (const [u, v] of [[-58, -96], [58, -96], [-66, -54], [66, -54], [-40, -26], [40, -26], [0, -20], [0, -120]]) E(u, v, 34, 32, '#fffaf2'); E(0, -70, 62, 54, '#fffaf2', 0); C('M-44 -52 C-44 -96 44 -96 44 -52 C20 -40 -20 -40 -44 -52Z', '#b79ae6', 3); E(-26, -2, 16, 10, '#6a4a3e'); E(26, -2, 16, 10, '#6a4a3e'); arm(1, wave, '#6a4a3e'); arm(-1, 0.25, '#6a4a3e'); for (let i = 0; i < 9; i++) { const q = Math.PI + i / 8 * Math.PI; E(Math.cos(q) * 70, -206 + Math.sin(q) * 56, 28, 27, '#fffaf2'); } E(-82, -194, 28, 13, '#f0cdb0', 4, 0.4); E(82, -194, 28, 13, '#f0cdb0', 4, -0.4); C('M-60 -214 C-60 -258 60 -258 60 -214 C60 -160 32 -138 0 -138 C-32 -138 -60 -160 -60 -214Z', '#f7dcc4'); E(-22, -246, 24, 18, '#fffaf2', 0); E(20, -248, 26, 19, '#fffaf2', 0); face(0, -200, 0.95, mood, t); return; }
    body('#f7bd55', '#ff8f7a', 62); arm(-1, 0.25, '#f7bd55'); arm(1, wave, '#f7bd55'); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; E(Math.cos(q) * 84, -204 + Math.sin(q) * 74, 32, 32, '#c9642a'); } E(0, -204, 84, 74, '#c9642a', 0); E(-52, -252, 20, 19, '#f7bd55'); E(52, -252, 20, 19, '#f7bd55'); E(0, -200, 66, 60, '#f7bd55'); E(0, -178, 28, 18, '#fff2d2', 0); face(0, -204, 0.95, mood, t); E(0, -190, 10, 7, LINE, 0);
  });
}

// ---- Dụng cụ nhỏ cho dải bước ------------------------------------------------------------------
function toolIcon(a, x, y, s = 1) {
  at(x, y, s, 0, () => {
    const T = {
      thai() { at(0, 0, 1, 0.6, () => { C('M-9 -22 L9 -22 L9 8 L-9 8Z', '#dfe9ee', 3); R(-5, 8, 10, 18, 4, '#c9743a', 3); }); },
      got() { at(0, 0, 1, 0.5, () => { R(-5, 0, 10, 26, 5, '#ff8f7a', 3); C('M-11 -20 L11 -20 L7 0 L-7 0Z', '#dfe9ee', 3); L([[-8, -12], [8, -12]], LINE, 3); }); },
      rua() { C('M0 -24 C14 -6 18 2 18 10 C18 30 -18 30 -18 10 C-18 2 -14 -6 0 -24Z', '#6cc4e0', 3); shine(-7, 10, 3, 7); },
      gia() { C('M-22 0 L22 0 C20 26 -20 26 -22 0Z', '#b9a7a0', 3); at(4, -6, 1, 0.4, () => R(-5, -20, 10, 26, 5, '#d9c9c0', 3)); },
      trung() { E(0, 0, 16, 21, '#fff3df', 3); L([[-14, 2], [-6, -5], [0, 4], [7, -4], [14, 2]], LINE, 3); },
      danh() { at(0, 0, 1, 0.5, () => { for (const w of [12, 6]) E(0, -9, w, 16, null, 3); R(-4, 6, 8, 20, 4, '#c9743a', 3); }); },
      nhao() { C('M-24 14 C-28 -14 24 -20 24 12 C20 22 -20 24 -24 14Z', '#fbe3b4', 3); E(-6, 2, 5, 3, '#e0b878', 0); },
      can() { at(0, 0, 1, -0.6, () => { R(-28, -4, 56, 8, 4, '#c9743a', 3); R(-17, -10, 34, 20, 7, '#eec080', 3); }); },
      nan() { E(-8, 6, 14, 13, '#fbe3b4', 3); E(10, -6, 14, 13, '#ffd08a', 3); },
      cuon() { R(-24, -9, 40, 20, 9, '#fff6e0', 3); E(14, 1, 9, 10, '#ffd9a0', 3); E(14, 1, 3, 4, '#5cb84c', 0); },
      xep() { R(-22, 10, 44, 10, 4, '#e8a850', 3); R(-20, 1, 40, 8, 3, '#8fd35a', 3); C('M-22 0 C-20 -24 20 -24 22 0Z', '#e8a850', 3); },
      tha() { C('M-24 2 L24 2 C22 26 -22 26 -24 2Z', '#6cc4e0', 3); L([[0, -26], [0, -8]], '#ff7a4a', 6); L([[-8, -14], [0, -6], [8, -14]], '#ff7a4a', 6); },
      khuay() { R(-22, -2, 44, 26, 8, '#ff8f7a', 3); E(0, -2, 22, 7, '#ffe3a0', 3); L([[4, -2], [14, -26]], LINE, 9); L([[4, -2], [14, -26]], '#d9a05a', 5); },
      xao() { C('M-24 -2 L14 -2 C12 22 -22 22 -24 -2Z', '#5a5f6e', 3); L([[14, 0], [30, -8]], LINE, 8); E(-6, -14, 6, 5, '#ff8a2a', 3); E(6, -20, 5, 4, '#5cb84c', 3); },
      chien() { E(-4, 2, 21, 13, '#5a5f6e', 3); E(-4, 1, 13, 7, golden, 3); L([[17, 4], [32, 10]], LINE, 8); },
      hap() { R(-22, 0, 44, 18, 4, '#e0ac62', 3); C('M-24 0 C-20 -16 20 -16 24 0Z', '#f0c987', 3); E(0, -14, 5, 4, '#c98a4a', 3); },
      nuong() { C('M-22 0 L22 0 L16 18 L-16 18Z', '#5a5f6e', 3); L([[-20, -8], [20, -8]], '#e6c07a', 5); E(-7, -8, 7, 7, '#d9743a', 3); E(8, -8, 7, 7, '#8fd35a', 3); },
      lo() { R(-22, -20, 44, 42, 6, '#ff8f7a', 3); R(-15, -6, 30, 20, 4, '#ffd36a', 3); E(-10, -13, 3, 3, '#fff', 2); E(2, -13, 3, 3, '#fff', 2); },
      rac() { at(0, 0, 1, 2.5, () => { R(-9, -12, 18, 28, 5, '#fff', 3); R(-10, -20, 20, 10, 4, '#b9c4cc', 3); }); for (const u of [-14, -6, 2]) E(u - 2, 20 + u / 3, 2.5, 2.5, '#e8452a', 0); },
      rot() { at(4, -6, 1, -0.7, () => R(-12, -14, 24, 28, 6, '#8fd08a', 3)); L([[-15, -4], [-15, 22]], '#6cc4e0', 6); },
      lac() { C('M-12 -10 L12 -10 L15 22 L-15 22Z', '#ffc94d', 3); R(-10, -24, 20, 14, 5, '#e8715a', 3); L([[-24, -8], [-24, 10]], LINE, 4); L([[24, -8], [24, 10]], LINE, 4); },
      ep() { E(0, 12, 22, 9, '#ffc94d', 3); C('M-14 8 C-12 -22 12 -22 14 8Z', '#ff9426', 3); L([[0, -14], [0, 6]], '#fff', 3); },
      xay() { C('M-14 -24 L14 -24 L10 6 L-10 6Z', '#e6f8fc', 3); C('M-13 -12 L13 -12 L10 6 L-10 6Z', '#f57fb0', 0); R(-14, 6, 28, 18, 5, '#ff8f7a', 3); E(0, 15, 4, 4, '#fff', 0); },
      pha() { at(0, 4, 0.62, 0, () => SHAPES.tra('#c8742a', '#f2b866')); },
      phin() { R(-12, -14, 24, 18, 3, '#c9d3da', 3); R(-18, 4, 36, 6, 3, '#c9d3da', 3); C('M-10 12 L10 12 L8 26 L-8 26Z', '#7a4a30', 3); },
    }; T[a]();
  });
}
function handPointer(x, y, press) { // bàn tay mẫu
  at(x, y, press ? 0.92 : 1.02, -0.25, () => { if (press) { g.globalAlpha *= 0.6; E(0, 0, 30, 30, '#fff', 0); g.globalAlpha /= 0.6; } C('M-9 4 C-10 -8 9 -8 9 4 L10 34 C14 26 26 28 26 38 C36 34 42 42 40 50 L36 84 C30 98 -6 98 -14 84 L-30 56 C-34 44 -20 42 -16 50 L-9 58Z', '#ffe0c0', 5); L([[10, 36], [10, 52]], LINE, 4); L([[26, 42], [25, 54]], LINE, 4); });
}
