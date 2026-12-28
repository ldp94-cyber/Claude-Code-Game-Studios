// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
// The 1000 rooms: LEVELS.make(n) always gives the same room n; LEVELS.verify(level) proves it solvable.
(function (root) {
'use strict';
const TOTAL = 1000;

// name, trait: the trait is fixed for life, so the player learns the household.
const PEOPLE = [
  { id: 'ba', name: 'Quản gia Bá', trait: 'người đeo kính một mắt' },
  { id: 'man', name: 'Cô hầu Mận', trait: 'người thuận tay trái' },
  { id: 'lam', name: 'Đốc tờ Lâm', trait: 'người đeo găng trắng' },
  { id: 'thinh', name: 'Cậu Hai Thịnh', trait: 'người hút tẩu' },
  { id: 'hanh', name: 'Bà Hạnh', trait: 'người chống gậy' },
  { id: 'tu', name: 'Thầy pháp Tư', trait: 'người đeo chuỗi hạt' },
  { id: 'nga', name: 'Ca sĩ Ngà', trait: 'người cài lông quạ' },
  { id: 'phan', name: 'Ông Phán', trait: 'người đội mũ phớt' },
  { id: 'sau', name: 'Chú Sáu làm vườn', trait: 'người lưng gù' },
  { id: 'nam', name: 'Dì Năm bếp', trait: 'người quấn khăn' },
];
const PLACES = ['Thư viện', 'Nhà kính', 'Hầm rượu', 'Phòng nhạc', 'Gác chuông', 'Nhà nguyện', 'Phòng ăn', 'Hành lang gương'];
const WEAPONS = [
  { id: 'knife', name: 'con dao găm' }, { id: 'rope', name: 'sợi dây thừng' }, { id: 'bottle', name: 'lọ thuốc độc' },
  { id: 'gun', name: 'khẩu súng lục' }, { id: 'stick', name: 'chân nến sắt' }, { id: 'scissors', name: 'cây kéo' },
];
const TINTS = [
  { id: 'nga', name: 'màu ngà' }, { id: 'dong', name: 'bằng đồng đỏ' }, { id: 'lam', name: 'màu lam' },
  { id: 'mun', name: 'đen như mun' }, { id: 'luc', name: 'màu lục' },
];
const THINGS = [
  { id: 'knife', name: 'Con dao găm', riddle: 'Lưỡi mỏng, ngủ trong vỏ, chỉ thức dậy khi có người ngã xuống' },
  { id: 'rope', name: 'Cuộn dây thừng', riddle: 'Cuộn tròn như rắn, không nọc mà vẫn làm người ta nghẹt thở' },
  { id: 'bottle', name: 'Lọ thuốc', riddle: 'Bụng to, cổ hẹp, một ngụm là ngủ mãi' },
  { id: 'gun', name: 'Khẩu súng lục', riddle: 'Chỉ nói một tiếng, và không ai cãi lại' },
  { id: 'stick', name: 'Chân nến', riddle: 'Suốt đời đội lửa mà không bao giờ cháy' },
  { id: 'scissors', name: 'Cây kéo', riddle: 'Hai chị em gặp nhau là có thứ phải lìa đôi' },
  { id: 'key', name: 'Chiếc chìa khóa', riddle: 'Có răng mà không ăn, có đầu mà không nghĩ, biết hết mọi cánh cửa' },
  { id: 'book', name: 'Cuốn sách', riddle: 'Có gáy mà không có đầu, im lặng mà kể đủ chuyện' },
  { id: 'skull', name: 'Chiếc sọ', riddle: 'Cười mãi dù chẳng còn môi' },
  { id: 'bell', name: 'Quả chuông', riddle: 'Có lưỡi mà không nói, chỉ kêu khi bị lay' },
  { id: 'cup', name: 'Chiếc ly', riddle: 'Một chân, miệng rộng, từng chạm môi người chết' },
  { id: 'mirror', name: 'Gương cầm tay', riddle: 'Nhìn nó, ta thấy một người luôn làm ngược ta' },
  { id: 'doll', name: 'Con búp bê', riddle: 'Có mắt không chớp, có tay không ôm lại' },
  { id: 'hourglass', name: 'Đồng hồ cát', riddle: 'Hai bụng một eo, đếm giờ bằng bụi' },
  { id: 'mask', name: 'Chiếc mặt nạ', riddle: 'Khuôn mặt không có người đứng phía sau' },
  { id: 'crown', name: 'Chiếc vương miện', riddle: 'Vòng gai lộng lẫy, càng cao càng nặng đầu' },
];
const RUNES = ['Mắt', 'Rắn', 'Trăng', 'Chìa', 'Kiếm', 'Nến', 'Quạ', 'Sóng'];
const WORDS = [
  ['BIMAT', 'bí mật'], ['MATNA', 'mặt nạ'], ['HONMA', 'hồn ma'], ['BONGMA', 'bóng ma'], ['OANHON', 'oan hồn'],
  ['TROTAN', 'tro tàn'], ['NENTAT', 'nến tắt'], ['THUDOC', 'thư độc'], ['MONGDU', 'mộng du'], ['VETMAU', 'vết máu'],
  ['KHEUOC', 'khế ước'], ['GUONGVO', 'gương vỡ'], ['QUANTAI', 'quan tài'], ['PHANBOI', 'phản bội'], ['SUONGMU', 'sương mù'],
  ['CHUOCTOI', 'chuộc tội'], ['NGHIALE', 'nghĩa lễ'], ['TIENGHU', 'tiếng hú'], ['HAMTOI', 'hầm tối'], ['LOITHE', 'lời thề'],
  ['MOHOANG', 'mồ hoang'], ['DEMRAM', 'đêm rằm'], ['TUTHAN', 'tử thần'], ['NHANCHUNG', 'nhân chứng'], ['HUNGTHU', 'hung thủ'],
];
const TYPE_NAMES = { deduce: 'Suy luận', search: 'Tìm vật chứng', cipher: 'Mật mã', gears: 'Cơ quan', ritual: 'Nghi thức' };

function makeRng(s) {
  let seed = s | 0;
  const r = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.int = n => Math.floor(r() * n);
  r.pick = a => a[r.int(a.length)];
  r.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return r;
}
const seedOf = (n, base) => (Math.imul(n, 0x9E3779B1) ^ Math.imul(base || 1, 0x85EBCA6B)) | 0;
const range = n => Array.from({ length: n }, (_, i) => i);
const diff = n => Math.log10(n) / 3; // room 1: 0, room 10: 0.33, room 100: 0.67, room 1000: 1
const lerpInt = (a, b, d) => Math.round(a + (b - a) * d);

// ---- Which puzzle each room holds: every tenth room closes a case --------------------------
const FIRST = ['deduce', 'gears', 'cipher', 'ritual', 'search', 'deduce', 'cipher', 'gears', 'ritual', 'deduce'];
function typeOf(n) {
  const slot = (n - 1) % 10, kase = Math.floor((n - 1) / 10);
  if (kase === 0) return FIRST[slot];
  if (slot === 9) return 'deduce';
  const r = makeRng(seedOf(kase + 5000, 7));
  let a;
  do { a = r.shuffle(['search', 'search', 'cipher', 'cipher', 'gears', 'gears', 'ritual', 'ritual', 'deduce']); }
  while (a.some((t, i) => t === a[i + 1]) || a[8] === 'deduce' || a[0] === 'deduce');
  return a[slot];
}

// ---- Deduction: N people, each in one place holding one thing; one of them killed ----------
function perms(n) {
  if (n === 1) return [[0]];
  const out = [];
  for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}
const worldCache = {};
function worlds(n) { // each: place of i, weapon of i, killer
  if (!worldCache[n]) {
    const P = perms(n), out = [];
    for (const p of P) for (const w of P) for (let m = 0; m < n; m++) out.push({ p, w, m });
    worldCache[n] = out;
  }
  return worldCache[n];
}
const TEST = { // clue kind -> does this world agree with it
  ap: (c, x) => x.p[c.a] === c.p,
  anp: (c, x) => x.p[c.a] !== c.p,
  aw: (c, x) => x.w[c.a] === c.w,
  anw: (c, x) => x.w[c.a] !== c.w,
  wp: (c, x) => x.p[x.w.indexOf(c.w)] === c.p,
  wnp: (c, x) => x.p[x.w.indexOf(c.w)] !== c.p,
  apq: (c, x) => x.p[c.a] === c.p || x.p[c.a] === c.q,
  abw: (c, x) => x.w[c.a] === c.w || x.w[c.b] === c.w,
  ab: (c, x) => x.p[c.a] === c.p && x.p[c.b] === c.q,
  mw: (c, x) => x.w[x.m] === c.w,
  mnw: (c, x) => x.w[x.m] !== c.w,
  mp: (c, x) => x.p[x.m] === c.p,
  mnp: (c, x) => x.p[x.m] !== c.p,
  mna: (c, x) => x.m !== c.a,
};
const answerKey = x => x.m * 100 + x.p[x.m] * 10 + x.w[x.m];
const unique = list => { if (!list.length) return false; const k = answerKey(list[0]); return list.every(x => answerKey(x) === k); };
const cap = s => s[0].toUpperCase() + s.slice(1);
function clueText(c, L) {
  const who = (i, first) => { const s = c.trait ? L.people[i].trait : L.people[i].name; return first ? cap(s) : s; };
  const P = i => L.places[i], W = i => L.weapons[i].name;
  switch (c.k) {
    case 'ap': return `${who(c.a, 1)} đã ở ${P(c.p)} suốt đêm.`;
    case 'anp': return `${who(c.a, 1)} không hề đặt chân tới ${P(c.p)}.`;
    case 'aw': return `${who(c.a, 1)} giữ ${W(c.w)}.`;
    case 'anw': return `${who(c.a, 1)} không giữ ${W(c.w)}.`;
    case 'wp': return `Kẻ giữ ${W(c.w)} đã ở ${P(c.p)}.`;
    case 'wnp': return `${cap(W(c.w))} chưa từng xuất hiện ở ${P(c.p)}.`;
    case 'apq': return `${who(c.a, 1)} ở ${P(c.p)} hoặc ${P(c.q)}.`;
    case 'abw': return `${cap(W(c.w))} nằm trong tay ${who(c.a)} hoặc ${who(c.b)}.`;
    case 'ab': return `Đêm đó, ${who(c.a)} ở ${P(c.p)}, còn ${who(c.b)} ở ${P(c.q)}.`;
    case 'mw': return `Khám nghiệm: nạn nhân chết bởi ${W(c.w)}.`;
    case 'mnw': return `Khám nghiệm: vết tích trên thi thể không phải do ${W(c.w)}.`;
    case 'mp': return `Thi thể nằm ở ${P(c.p)}, và chưa từng bị di chuyển.`;
    case 'mnp': return `Đêm đó ${P(c.p)} yên tĩnh. Án mạng không xảy ra ở đó.`;
    case 'mna': return `Nhân chứng thề rằng hung thủ không phải ${who(c.a)}.`;
  }
}
function trueClues(n, x, d, r) { // every true statement of the kinds this difficulty allows
  const out = [], inv = x.w.map((_, w) => x.w.indexOf(w));
  const add = (weight, c) => out.push({ c, key: Math.pow(r(), 1 / weight) }); // weighted order
  const direct = Math.max(0.12, 1.6 - 2 * d), neg = 0.5 + d;
  for (let a = 0; a < n; a++) {
    add(direct * 0.6, { k: 'ap', a, p: x.p[a] }); add(direct * 0.6, { k: 'aw', a, w: x.w[a] });
    for (let p = 0; p < n; p++) if (p !== x.p[a]) { add(neg * 0.5, { k: 'anp', a, p }); add(0.7, { k: 'apq', a, ...(r() < 0.5 ? { p: x.p[a], q: p } : { p, q: x.p[a] }) }); }
    for (let w = 0; w < n; w++) if (w !== x.w[a]) add(neg * 0.5, { k: 'anw', a, w });
    if (a !== x.m) add(0.25, { k: 'mna', a });
  }
  for (let w = 0; w < n; w++) {
    add(1.1, { k: 'wp', w, p: x.p[inv[w]] });
    for (let p = 0; p < n; p++) if (p !== x.p[inv[w]]) add(neg * 0.5, { k: 'wnp', w, p });
    for (let b = 0; b < n; b++) if (b !== inv[w]) add(0.6, { k: 'abw', w, ...(r() < 0.5 ? { a: inv[w], b } : { a: b, b: inv[w] }) });
  }
  add(direct, { k: 'mw', w: x.w[x.m] }); add(direct * 0.7, { k: 'mp', p: x.p[x.m] });
  for (let i = 0; i < n; i++) { if (i !== x.w[x.m]) add(neg, { k: 'mnw', w: i }); if (i !== x.p[x.m]) add(neg, { k: 'mnp', p: i }); }
  return out.sort((p, q) => q.key - p.key).map(o => o.c);
}
const MAX_CLUES = { 3: 6, 4: 9, 5: 12 };
function makeDeduce(n, d, r, fixed) {
  const N = fixed && fixed.N || (n < 30 ? 3 + (n % 10 === 0 ? 1 : 0) : n < 300 ? 4 : r() < 0.35 && n % 10 ? 4 : 5);
  const L = { N };
  L.people = fixed && fixed.people ? fixed.people.map(id => PEOPLE.find(p => p.id === id)) : r.shuffle(PEOPLE).slice(0, N);
  L.places = fixed && fixed.places || r.shuffle(PLACES).slice(0, N);
  L.weapons = fixed && fixed.weapons ? fixed.weapons.map(id => WEAPONS.find(w => w.id === id)) : r.shuffle(WEAPONS).slice(0, N);
  if (fixed && fixed.clues) {
    L.clues = fixed.clues.map(c => ({ ...c }));
    const x = worlds(N).filter(w => L.clues.every(c => TEST[c.k](c, w)))[0];
    L.answer = { who: x.m, place: x.p[x.m], weapon: x.w[x.m] };
  } else {
    let best = null;
    for (let tryNo = 0; tryNo < 12; tryNo++) {
      const x = { p: r.shuffle(range(N)), w: r.shuffle(range(N)), m: r.int(N) };
      if (fixed && fixed.killer != null) x.m = fixed.killer;
      const chosen = [];
      let left = worlds(N);
      for (const c of trueClues(N, x, d, r)) {
        if (unique(left)) break;
        const next = left.filter(w => TEST[c.k](c, w));
        if (next.length < left.length * 0.92) { chosen.push(c); left = next; }
      }
      if (!unique(left)) continue;
      for (let i = chosen.length - 1; i >= 0; i--) { // drop every clue the rest can do without
        const rest = chosen.filter((_, j) => j !== i);
        if (unique(worlds(N).filter(w => rest.every(c => TEST[c.k](c, w))))) chosen.splice(i, 1);
      }
      const min = N === 3 ? 4 : N + 1;
      const miss = Math.max(0, chosen.length - MAX_CLUES[N]) * 2 + Math.max(0, min - chosen.length);
      if (!best || miss < best.miss) best = { miss, chosen, x };
      if (miss === 0) break;
    }
    L.clues = r.shuffle(best.chosen);
    const x = best.x;
    L.answer = { who: x.m, place: x.p[x.m], weapon: x.w[x.m] };
    const traitShare = Math.max(0, (d - 0.3) * 1.2);
    for (const c of L.clues) if (c.a != null && r() < traitShare) c.trait = true;
  }
  const papers = ['letter', 'diary', 'watch', 'photo', 'ticket'];
  L.clues.forEach((c, i) => {
    c.text = clueText(c, L);
    c.prop = c.k === 'mw' || c.k === 'aw' || c.k === 'wp' ? L.weapons[c.w].id : papers[(i + n) % papers.length];
    c.hidden = i > 1 && r() < d * 0.6;
  });
  L.work = 50 + L.clues.length * 14 + 8 * N * N;
  return L;
}

// ---- Search ------------------------------------------------------------------------------
function makeSearch(n, d, r) {
  const count = lerpInt(3, 9, d), total = lerpInt(13, 34, d);
  const all = r.shuffle([].concat(...THINGS.map((t, kind) => TINTS.map((_, tint) => ({ kind, tint })))));
  const items = [];
  const used = new Set();
  for (const it of all) { if (items.length === count) break; if (used.has(it.kind)) continue; used.add(it.kind); items.push({ ...it, target: true, riddle: r() < Math.min(0.85, (d - 0.2) * 1.3) }); }
  // The first decoys share a target's shape in another colour, so shape alone is not enough.
  const near = all.filter(a => items.some(t => t.kind === a.kind && t.tint !== a.tint)).slice(0, Math.round(total * 0.45));
  const far = all.filter(a => !items.some(t => t.kind === a.kind));
  for (const it of [...near, ...far]) { if (items.length >= total) break; items.push({ ...it, target: false }); }
  items.forEach(it => { it.hidden = r() < (it.target ? 0.15 + d * 0.35 : 0.1); });
  for (const it of items) if (it.target) {
    const T = THINGS[it.kind], c = TINTS[it.tint].name;
    it.text = it.riddle ? `${T.riddle}. Vật này ${c}.` : `${T.name} ${c}`;
  }
  return { items, work: 25 + count * 11 + total * 1.2 };
}

// ---- Ciphers -----------------------------------------------------------------------------
function codes(len, digits) { // every code of distinct digits
  let out = [[]];
  for (let i = 0; i < len; i++) out = [].concat(...out.map(c => digits.filter(x => !c.includes(x)).map(x => [...c, x])));
  return out;
}
const codeCache = {};
const allCodes = (len, from) => codeCache[len + '-' + from] || (codeCache[len + '-' + from] = codes(len, range(10).slice(from)));
function score(code, guess) {
  let placed = 0, moved = 0;
  guess.forEach((g, i) => { if (code[i] === g) placed++; else if (code.includes(g)) moved++; });
  return [placed, moved];
}
function narrow(all, pool, test, max) { // pick clues until one code is left, then drop spare ones
  let left = all; const chosen = [];
  for (const c of pool) {
    if (left.length === 1 || chosen.length > max + 3) break;
    const next = left.filter(x => test(c, x));
    if (next.length < left.length * 0.8) { chosen.push(c); left = next; }
  }
  if (left.length !== 1) return null;
  for (let i = chosen.length - 1; i >= 0; i--) {
    const rest = chosen.filter((_, j) => j !== i);
    if (all.filter(x => rest.every(c => test(c, x))).length === 1) chosen.splice(i, 1);
  }
  return chosen.length <= max ? chosen : null;
}
const NUM = ['không có', 'một', 'hai', 'ba', 'bốn'];
const lockTest = (c, x) => { const s = score(x, c.guess); return s[0] === c.placed && s[1] === c.moved; };
const runeTest = (c, x) => {
  switch (c.k) {
    case 'sum': return x[c.a] + x[c.b] === c.v;
    case 'sum3': return x[c.a] + x[c.b] + x[c.c] === c.v;
    case 'dif': return x[c.a] - x[c.b] === c.v;
    case 'mul': return x[c.a] * x[c.b] === c.v;
    case 'gt': return x[c.a] > x[c.b];
    case 'odd': return x[c.a] % 2 === c.v;
  }
};
function makeCipher(n, d, r) {
  const kind = n === 3 ? 'lock' : n === 7 ? 'shift' : r.pick(['lock', 'shift', 'runes']);
  const out = { kind };
  if (kind === 'lock') {
    const len = d < 0.55 ? 3 : 4, all = allCodes(len, 0);
    let clues = null;
    while (!clues) {
      out.answer = r.pick(all);
      const pool = range(40).map(() => { const guess = r.pick(all), s = score(out.answer, guess); return { guess, placed: s[0], moved: s[1] }; })
        .filter(c => c.placed + c.moved < len && c.placed < len - 1);
      clues = narrow(all, pool, lockTest, len + 2);
    }
    out.clues = clues.map(c => {
      const g = c.guess.join(' '), parts = [];
      if (c.placed) parts.push(`${NUM[c.placed]} số đúng và đúng chỗ`);
      if (c.moved) parts.push(`${NUM[c.moved]} số đúng nhưng sai chỗ`);
      return { ...c, text: `Ai đó đã thử ${g}: ${parts.length ? parts.join(', ') : 'không số nào đúng'}.` };
    });
    out.wheels = out.answer.map(() => range(10).map(String));
    out.goal = out.answer.map(String);
    out.work = 60 + out.clues.length * 20 + len * 10;
  } else if (kind === 'runes') {
    const len = d < 0.5 ? 3 : d < 0.85 ? 4 : 5, all = allCodes(len, 1);
    let clues = null;
    while (!clues) {
      const x = out.answer = r.pick(all), pool = [];
      for (let a = 0; a < len; a++) {
        if (d < 0.8) pool.push({ k: 'odd', a, v: x[a] % 2 });
        for (let b = 0; b < len; b++) if (a !== b) {
          if (a < b) { pool.push({ k: 'sum', a, b, v: x[a] + x[b] }); if (d > 0.45) pool.push({ k: 'mul', a, b, v: x[a] * x[b] }); }
          if (x[a] > x[b]) { pool.push({ k: 'gt', a, b }); pool.push({ k: 'dif', a, b, v: x[a] - x[b] }); }
          for (let c = b + 1; c < len; c++) if (a < b) pool.push({ k: 'sum3', a, b, c, v: x[a] + x[b] + x[c] });
        }
      }
      clues = narrow(all, r.shuffle(pool), runeTest, len + 2);
    }
    out.runes = r.shuffle(range(RUNES.length)).slice(0, len);
    const R = i => `{r${out.runes[i]}}`;
    out.clues = clues.map(c => ({ ...c, text: {
      sum: () => `${R(c.a)} cộng ${R(c.b)} bằng ${c.v}.`,
      sum3: () => `${R(c.a)}, ${R(c.b)} và ${R(c.c)} cộng lại bằng ${c.v}.`,
      dif: () => `${R(c.a)} lớn hơn ${R(c.b)} đúng ${c.v} đơn vị.`,
      mul: () => `${R(c.a)} nhân ${R(c.b)} bằng ${c.v}.`,
      gt: () => `${R(c.a)} lớn hơn ${R(c.b)}.`,
      odd: () => `${R(c.a)} là số ${c.v ? 'lẻ' : 'chẵn'}.`,
    }[c.k]() }));
    out.rule = 'Mỗi dấu ấn che một chữ số khác nhau, từ 1 đến 9.';
    out.wheels = out.answer.map(() => range(9).map(i => String(i + 1)));
    out.goal = out.answer.map(String);
    out.work = 60 + out.clues.length * 18 + len * 10;
  } else {
    const max = d < 0.45 ? 5 : d < 0.7 ? 6 : 9, min = d < 0.45 ? 5 : 6;
    const [word, meaning] = r.pick(WORDS.filter(w => w[0].length >= min && w[0].length <= max));
    out.word = word; out.meaning = meaning; out.hour = 1 + r.int(12);
    out.mirror = d > 0.6 && r() < 0.6;
    out.coded = encode(word, out.hour, out.mirror);
    out.goal = word.split('');
    out.wheels = out.goal.map(ch => { // eight letters a wheel, the right one among them
      const others = r.shuffle('ABCDEGHIKLMNOPQRSTUVXY'.split('').filter(x => x !== ch)).slice(0, 7);
      return r.shuffle([ch, ...others]);
    });
    out.clues = [
      { text: `Dòng chữ khắc bằng móng tay: ${out.coded.split('').join(' ')}` },
      { text: 'Mỗi chữ cái đã bị đẩy tới trước đúng bằng số giờ trên chiếc đồng hồ chết. Hãy lùi nó về.' },
    ];
    if (out.mirror) out.clues.push({ text: 'Lùi xong, hãy soi gương: A hóa thành Z, B hóa thành Y, C hóa thành X...' });
    out.clockClue = `Kim đồng hồ dừng ở ${out.hour} giờ.`;
    out.work = 55 + word.length * (out.mirror ? 19 : 13);
  }
  out.clues.forEach((c, i) => { c.prop = ['letter', 'diary', 'photo', 'ticket', 'watch'][(i + n) % 5]; c.hidden = i > 0 && r() < d * 0.5; });
  return out;
}
const A = 65;
function encode(word, k, mirror) {
  return word.split('').map(ch => { let v = ch.charCodeAt(0) - A; if (mirror) v = 25 - v; return String.fromCharCode(A + (v + k) % 26); }).join('');
}
function decode(word, k, mirror) {
  return word.split('').map(ch => { let v = (ch.charCodeAt(0) - A - k + 26) % 26; if (mirror) v = 25 - v; return String.fromCharCode(A + v); }).join('');
}

// ---- Mechanisms --------------------------------------------------------------------------
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left: bits 1 2 4 8
const turn = (m, k) => { for (let i = 0; i < k; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
function lit(size, masks, src) { // which tiles the current reaches
  const on = new Array(size * size).fill(false), todo = [src]; on[src] = true;
  while (todo.length) {
    const i = todo.pop(), x = i % size, y = (i - x) / size;
    DIRS.forEach(([dx, dy], k) => {
      if (!(masks[i] & (1 << k))) return;
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= size || Y >= size) return;
      const j = Y * size + X; if (!on[j] && masks[j] & (1 << ((k + 2) % 4))) { on[j] = true; todo.push(j); }
    });
  }
  return on;
}
const near = (i, size) => { const x = i % size, y = (i - x) / size; return [i, ...DIRS.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < size && b < size).map(([a, b]) => b * size + a)]; };
function makeGears(n, d, r) {
  const kind = n === 2 ? 'net' : n === 8 ? 'candles' : r() < 0.62 ? 'net' : 'candles';
  if (kind === 'net') {
    const size = n === 2 ? 3 : Math.min(7, lerpInt(3, 7, d)), cells = size * size;
    const src = Math.floor(size / 2) * size + Math.floor(size / 2);
    const solved = new Array(cells).fill(0), seen = new Set([src]), edge = [src];
    while (seen.size < cells) { // a random spanning tree, so every tile is needed
      const at = r() < 0.6 ? edge.length - 1 : r.int(edge.length), i = edge[at], x = i % size, y = (i - x) / size;
      const open = range(4).filter(k => { const X = x + DIRS[k][0], Y = y + DIRS[k][1]; return X >= 0 && Y >= 0 && X < size && Y < size && !seen.has(Y * size + X); });
      if (!open.length) { edge.splice(at, 1); continue; }
      const k = r.pick(open), j = (y + DIRS[k][1]) * size + x + DIRS[k][0];
      solved[i] |= 1 << k; solved[j] |= 1 << ((k + 2) % 4); seen.add(j); edge.push(j);
    }
    const spin = solved.map(m => { const k = r.int(4); return turn(m, k) === m && m !== 15 ? (k + 1) % 4 : k; });
    const masks = solved.map((m, i) => turn(m, spin[i]));
    if (lit(size, masks, src).every(Boolean)) masks[src] = turn(masks[src], 1);
    return { kind, size, src, solved, masks, work: 22 + cells * 4.2 };
  }
  const size = d < 0.45 ? 3 : d < 0.85 ? 4 : 5;
  const on = new Array(size * size).fill(true), presses = r.shuffle(range(size * size)).slice(0, lerpInt(2, 9, d));
  for (const p of presses) for (const j of near(p, size)) on[j] = !on[j];
  if (on.every(Boolean)) { for (const j of near(0, size)) on[j] = !on[j]; presses.push(0); }
  return { kind, size, on, presses, work: 45 + presses.length * 14 + size * size * 2 };
}

// ---- Ritual ------------------------------------------------------------------------------
function makeRitual(n, d, r) {
  const stones = lerpInt(4, 8, d), len = lerpInt(3, 10, d);
  const mod = n === 4 ? 'normal' : n === 9 ? 'reverse' : d < 0.35 ? 'normal' : r.pick(['normal', 'reverse', 'skip']);
  const runes = r.shuffle(range(RUNES.length)).slice(0, stones), seq = [];
  while (seq.length < len) { const s = r.int(stones); if (s !== seq[seq.length - 1]) seq.push(s); }
  const skip = mod === 'skip' ? seq[r.int(len)] : -1;
  return { stones, runes, seq, mod, skip, expect: ritualAnswer(seq, mod, skip), work: 24 + len * 7 + (mod === 'normal' ? 0 : 14) };
}
const ritualAnswer = (seq, mod, skip) => mod === 'reverse' ? seq.slice().reverse() : mod === 'skip' ? seq.filter(s => s !== skip) : seq.slice();

// ---- Rooms -------------------------------------------------------------------------------
const FIXED = { // the opening chapter's cases
  1: { N: 3, people: ['ba', 'man', 'lam'], places: ['Thư viện', 'Nhà kính', 'Hầm rượu'], weapons: ['bottle', 'knife', 'rope'],
    clues: [{ k: 'mw', w: 0 }, { k: 'wp', w: 0, p: 1 }, { k: 'ab', a: 1, p: 0, b: 2, q: 2 }] },
  6: { N: 3, people: ['man', 'thinh', 'hanh'], killer: 1 },
  10: { N: 4, people: ['lam', 'hanh', 'thinh', 'tu'], killer: 0 },
};
function make(n, base) {
  const r = makeRng(seedOf(n, base)), d = diff(n), type = typeOf(n);
  const data = type === 'deduce' ? makeDeduce(n, d, r, FIXED[n]) : type === 'search' ? makeSearch(n, d, r)
    : type === 'cipher' ? makeCipher(n, d, r) : type === 'gears' ? makeGears(n, d, r) : makeRitual(n, d, r);
  return { n, type, d, wing: Math.floor((n - 1) / 100), kase: Math.floor((n - 1) / 10), last: n % 10 === 0, seed: seedOf(n, base) ^ 0x5bd1e995, ...data };
}
// Proves a room from its clues alone, without trusting the generator. Returns '' or what is wrong.
function verify(L) {
  if (L.type === 'deduce') {
    const left = worlds(L.N).filter(w => L.clues.every(c => TEST[c.k](c, w)));
    if (!unique(left)) return 'clues do not name one answer';
    const x = left[0];
    return x.m === L.answer.who && x.p[x.m] === L.answer.place && x.w[x.m] === L.answer.weapon ? '' : 'answer differs from clues';
  }
  if (L.type === 'search') {
    const t = L.items.filter(i => i.target), keys = L.items.map(i => i.kind + ':' + i.tint);
    return !t.length ? 'no target' : new Set(keys).size !== keys.length ? 'two identical objects' : '';
  }
  if (L.type === 'cipher') {
    if (L.goal.some((g, i) => !L.wheels[i].includes(g))) return 'a wheel lacks its answer';
    if (L.kind === 'shift') return decode(L.coded, L.hour, L.mirror) === L.goal.join('') ? '' : 'cipher does not decode';
    const left = allCodes(L.goal.length, L.kind === 'lock' ? 0 : 1).filter(x => L.clues.every(c => (L.kind === 'lock' ? lockTest : runeTest)(c, x)));
    return left.length === 1 && left[0].join('') === L.goal.join('') ? '' : 'clues do not name one code';
  }
  if (L.type === 'gears') {
    if (L.kind === 'net') {
      if (lit(L.size, L.masks, L.src).every(Boolean)) return 'starts solved';
      if (L.masks.some((m, i) => ![0, 1, 2, 3].some(k => turn(m, k) === L.solved[i]))) return 'a tile cannot reach its place';
      return lit(L.size, L.solved, L.src).every(Boolean) ? '' : 'solution leaves a tile dark';
    }
    const on = L.on.slice(); if (on.every(Boolean)) return 'starts solved';
    for (const p of L.presses) for (const j of near(p, L.size)) on[j] = !on[j];
    return on.every(Boolean) ? '' : 'presses do not light every candle';
  }
  return L.expect.length ? '' : 'nothing to repeat';
}
root.LEVELS = { TOTAL, PEOPLE, PLACES, WEAPONS, TINTS, THINGS, RUNES, TYPE_NAMES, make, verify, typeOf, makeRng, seedOf, lit, near, turn, TEST, worlds };
})(typeof window === 'undefined' ? globalThis : window);
