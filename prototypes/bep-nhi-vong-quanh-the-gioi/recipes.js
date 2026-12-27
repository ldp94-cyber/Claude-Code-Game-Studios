// PROTOTYPE - NOT FOR PRODUCTION
// Biến dữ liệu thành công thức: mỗi món có nguyên liệu và chuỗi thao tác riêng.
'use strict';
const COUNTRIES = [ // thứ tự hành trình: 14 chặng châu Á rồi 14 chặng châu Âu; lời chào của khách
  ['vn', 'Việt Nam', 'Xin chào!'], ['kh', 'Campuchia', 'Xua-xơ-đây!'], ['la', 'Lào', 'Xa-bai-đi!'], ['th', 'Thái Lan', 'Xa-oát-đi!'],
  ['my', 'Malaysia', 'Xe-la-mát!'], ['id', 'Indonesia', 'Ha-lô!'], ['ph', 'Philippines', 'Ku-mu-xta!'], ['cn', 'Trung Quốc', 'Nỉ hảo!'],
  ['kr', 'Hàn Quốc', 'An-nhông!'], ['jp', 'Nhật Bản', 'Kon-ni-chi-oa!'], ['in', 'Ấn Độ', 'Na-ma-xtê!'], ['uz', 'Uzbekistan', 'Xa-lôm!'],
  ['ir', 'Iran', 'Xa-lam!'], ['lb', 'Liban', 'Mar-ha-ba!'], ['tr', 'Thổ Nhĩ Kỳ', 'Mer-ha-ba!'], ['gr', 'Hy Lạp', 'Gia-xu!'],
  ['ua', 'Ukraina', 'Pri-vít!'], ['pl', 'Ba Lan', 'Che-sch!'], ['hu', 'Hungary', 'Xi-a!'], ['at', 'Áo', 'Xe-vút!'],
  ['de', 'Đức', 'Ha-lô!'], ['it', 'Ý', 'Chao!'], ['fr', 'Pháp', 'Bông-giua!'], ['es', 'Tây Ban Nha', 'Ô-la!'],
  ['pt', 'Bồ Đào Nha', 'Ô-lá!'], ['nl', 'Hà Lan', 'Hoi!'], ['uk', 'Anh', 'Hé-lô!'], ['se', 'Thụy Điển', 'Hây!'],
].map(([id, ten, chao], i) => ({ id, ten, chao, i, au: i >= 14 }));

// Bước dùng chung. Mỗi hàm trả về một bước: a = thao tác, noi = làm trong đồ gì, t = lời dặn.
const VAT = { noi: 'nồi', chao: 'chảo', to: 'tô', dia: 'đĩa', ly: 'ly', may: 'máy xay', banh: 'bánh', la: 'lá', cuon: 'vỏ cuốn', khay: 'khay' };
const S = {
  tha: (noi, ks) => ({ a: 'tha', noi, ks, t: `Kéo nguyên liệu vào ${VAT[noi]}` }),
  khuay: () => ({ a: 'khuay', t: 'Xoay vòng tròn để khuấy' }),
  luoc: () => ({ a: 'khuay', luoc: 1, t: 'Xoay vòng tròn để luộc mì' }),
  danh: tron => ({ a: 'danh', tron, t: tron ? 'Kéo qua kéo lại để trộn đều' : 'Kéo qua kéo lại để đánh đều' }),
  rot: (vao, gi) => ({ a: 'rot', vao, t: `Nhấn giữ để rót ${gi}, thả tay ở vạch` }),
  xao: () => ({ a: 'xao', t: 'Hất tay lên để xóc chảo' }),
  chien: lat => ({ a: 'chien', lat, t: 'Chạm khi vàng ươm để lật' }),
  hap: () => ({ a: 'hap', timed: 1, t: 'Kim tới vùng xanh thì chạm mở nắp' }),
  nuong: () => ({ a: 'nuong', t: 'Quạt qua quạt lại, giữ lửa vừa' }),
  lo: () => ({ a: 'lo', t: 'Xoay núm tới ngôi sao' }),
  rac: gi => ({ a: 'rac', gi, t: `Kéo lắc để ${gi === ING.mat.ten ? 'rưới' : 'rắc'} ${gi}` }),
  nhao: () => ({ a: 'nhao', t: 'Chạm chỗ sáng để nhào bột' }),
  can: () => ({ a: 'can', t: 'Kéo lên kéo xuống để cán bột' }),
  nan: gi => ({ a: 'nan', t: `Nhấn giữ để nặn ${gi || 'bánh'}, thả khi vừa vòng` }),
  cuon: () => ({ a: 'cuon', t: 'Kéo từ dưới lên để cuộn' }),
  xep: () => ({ a: 'xep', t: 'Chạm để thả từng lớp cho ngay ngắn' }),
  xay: () => ({ a: 'xay', t: 'Nhấn giữ nút, thả tay khi mịn' }),
  lac: () => ({ a: 'lac', t: 'Kéo lên kéo xuống để lắc' }),
  ep: k => ({ a: 'ep', k, t: `Kéo cần xuống để ép ${ING[k].ten}` }),
  pha: () => ({ a: 'pha', t: 'Kéo lên kéo xuống để nhúng trà' }),
  phin: () => ({ a: 'phin', t: 'Xoay ấm nước quanh phin cà phê' }),
};
const CAT = ['chanhday', 'gac', 'bael', 'kokum', 'duahau'], BOC = ['chuoi', 'vai', 'nhan', 'salak', 'thanhlong', 'saurieng']; // quả to thì cắt, vỏ mềm hay gai thì bóc
const PREP = {
  thai: k => ({ a: 'thai', k, t: `Vuốt xuống để ${CAT.includes(k) ? 'cắt' : 'thái'} ${ING[k].ten}` }), got: k => ({ a: 'got', k, t: `Vuốt xuống để ${BOC.includes(k) ? 'bóc' : 'gọt'} vỏ ${ING[k].ten}` }),
  rua: k => ({ a: 'rua', k, t: `Chà cho sạch ${ING[k].ten}` }), gia: k => ({ a: 'gia', k, t: `Chạm liên tục để giã ${ING[k].ten}` }),
  trung: k => ({ a: 'trung', k, t: 'Chạm để đập trứng' }), ep: k => S.ep(k),
};
// Chọn n nguyên liệu cần sơ chế, ưu tiên các thao tác khác nhau cho đỡ lặp.
function prep(r, n, skip = []) {
  const all = r.ing.filter(k => ING[k].so && !skip.includes(ING[k].so)), out = [], used = new Set();
  for (const k of all) if (out.length < n && !used.has(ING[k].so)) { used.add(ING[k].so); out.push(k); }
  for (const k of all) if (out.length < n && !out.includes(k)) out.push(k);
  return all.filter(k => out.includes(k)).map(k => PREP[ING[k].so](k));
}
const HERB = ['hanhla', 'rauthom', 'hungque', 'vung', 'thila', 'bacha', 'lac', 'phomai', 'duong', 'que', 'muoi', 'ot', 'socola', 'cacao', 'mat', 'hatdecuoi', 'hanhnhan', 'cari', 'cumin', 'dkhau'];
const SWEET = ['cake', 'cookie', 'pancake', 'pudding', 'che', 'bread', 'pie'];
const MAN = ['thitheo', 'thitbo', 'muc', 'tom', 'kimchi', 'khoaitay', 'cachua', 'daulang', 'giambong']; // bánh áp chảo nhân mặn: không rắc đường
const has = (r, l) => r.ing.some(k => l.includes(k));
const macdinh = r => r.kind === 'uong' ? 'duong' : r.arch === 'pancake' && has(r, MAN) && !r.ing.includes('tao') ? 'hanhla' : SWEET.includes(r.arch) ? 'duong'
  : r.ing.length < 2 || has(r, ['chuoi', 'xoai']) || (r.ing.includes('nep') && !r.ing.includes('hanhtay')) ? 'vung' : 'hanhla';
const topping = r => r.ing.find((k, i) => i && HERB.includes(k)) || macdinh(r);
const rac = r => ({ ...S.rac(ING[topping(r)].ten), k: topping(r) });
const nuoc = r => r.arch === 'canh' || r.arch === 'pho' ? 'nước dùng' : 'nước';
const COOK = {
  pho: (r, n) => [...prep(r, 1 + n), S.tha('noi'), S.khuay(), S.rot('to', 'nước dùng')],
  canh: (r, n) => [...prep(r, 1 + n), S.tha('noi'), S.khuay()],
  kho: (r, n) => [...prep(r, 2 + n), S.xao(), S.tha('noi'), S.khuay()],
  che: (r, n) => [...prep(r, n), S.tha('noi'), S.khuay(), S.rot('to', 'chè')],
  mixao: (r, n) => [...prep(r, 1 + n), S.tha('chao'), S.xao(), rac(r)],
  xao: (r, n) => [...prep(r, 2 + n), S.xao(), rac(r)],
  com: (r, n) => [...prep(r, 1 + n), S.tha('chao'), S.xao(), { ...S.tha('dia'), t: 'Bày món ra đĩa thật đẹp' }],
  chien: (r, n) => [...prep(r, 1 + n), S.chien(), rac(r)],
  vien: (r, n) => [...prep(r, 1 + n), S.nan('từng viên'), S.chien('vien')],
  xien: (r, n) => [...prep(r, 2 + n), S.nuong()],
  nuong: (r, n) => [...prep(r, 1 + n), { ...rac(r), t: 'Kéo lắc để rắc gia vị' }, S.nuong()],
  hap: (r, n) => [...prep(r, 1 + n), S.hap(), rac(r)],
  hapla: (r, n) => [...prep(r, 1 + n), S.tha('la'), S.cuon(), S.hap()],
  banhbao: (r, n) => [...prep(r, 1 + n), S.nhao(), S.nan(), S.hap()],
  cuon: (r, n) => [...prep(r, 1 + n), S.tha('cuon'), S.cuon()],
  cuonchien: (r, n) => [...prep(r, 1 + n), S.cuon(), S.chien('cuon')],
  kep: (r, n) => [...prep(r, 1 + n), S.xep()],
  goi: (r, n) => [...prep(r, 2 + n), S.danh(1), rac(r)],
  pizza: (r, n) => [...prep(r, n), S.nhao(), S.can(), S.tha('banh'), S.lo()],
  pie: (r, n) => [...prep(r, 1 + n), S.can(), S.tha('banh'), S.lo()],
  bread: (r, n) => [...prep(r, n), S.nhao(), S.nan(), S.lo()],
  cake: (r, n) => [...prep(r, 1 + n), S.danh(), S.rot('khuon', 'bột vào khuôn'), S.lo()],
  cookie: (r, n) => [...prep(r, n), S.danh(), S.can(), S.lo()],
  pancake: (r, n) => [...prep(r, 1 + n), S.danh(), S.chien('banh'), rac(r)],
  pasta: (r, n) => [...prep(r, 1 + n), S.luoc(), S.xao(), rac(r)],
  sushi: (r, n) => [...prep(r, 1 + n), S.nan('nắm cơm'), { ...S.tha('dia'), t: 'Bày món ra đĩa thật đẹp' }],
  pudding: (r, n) => [...prep(r, 1 + n), S.danh(), S.rot('khuon', 'vào khuôn'), S.hap()],
  xoi: (r, n) => [...prep(r, 1 + n), S.hap(), rac(r)],
  gratin: (r, n) => [...prep(r, 1 + n), S.tha('khay'), S.lo()],
  dip: (r, n) => [...prep(r, 1 + n), S.tha('may'), S.xay(), rac(r)],
  // Thức uống
  tra: (r, n) => [...prep(r, 1), S.pha(), S.rot('ly', 'trà'), ...(n ? [rac(r)] : [])],
  trada: (r, n) => [...prep(r, 1), S.pha(), S.tha('ly'), S.rot('ly', 'trà')],
  trasua: (r, n) => [...prep(r, n), S.pha(), S.lac(), S.rot('ly', 'trà sữa')],
  sinhto: (r, n) => [...prep(r, 1), S.tha('may'), S.xay(), S.rot('ly', 'sinh tố')],
  ep: (r, n) => { const k = r.ing[0]; return [...prep({ ...r, ing: ING[k].so === 'ep' ? r.ing.slice(1) : r.ing }, 1, ['ep']), S.ep(k), S.rot('ly', 'nước ép')]; },
  soda: (r, n) => [...prep(r, 1 + n), S.tha('ly'), S.rot('ly', 'nước')],
  nong: (r, n) => [...prep(r, n), S.tha('noi'), S.khuay(), S.rot('ly', 'ra cốc'), rac(r)],
  caphe: (r, n) => [...prep(r, n), S.phin(), ...(r.ing.length > 1 ? [S.tha('ly')] : []), S.rot('ly', 'cà phê')],
  sua: (r, n) => [...prep(r, 1), S.danh(), S.rot('ly', 'ra ly'), ...(n ? [rac(r)] : [])],
  nau: (r, n) => [...prep(r, 1), S.tha('noi'), S.khuay(), S.rot('ly', 'ra ly')],
  daxay: (r, n) => [...prep(r, 1), S.tha('may'), S.xay(), S.rot('ly', 'ra ly')],
  hat: (r, n) => [...prep(r, 1), S.tha('may'), S.xay(), S.khuay(), S.rot('ly', 'ra ly')],
  rotda: (r, n) => [...prep(r, 1), S.tha('ly'), S.rot('ly', 'nước')],
};
const TIMED = new Set(['chien', 'hap', 'nuong', 'lo', 'xep']); // thao tác cần canh, chỉ xuất hiện từ khách thứ 4
const RECIPES = [], BY_ID = {};
for (const [kind, src] of [['an', FOOD], ['uong', DRINK]]) for (const c of COUNTRIES) for (const line of src[c.id].split('\n')) {
  const [ten, arch, ing] = line.split('|');
  const r = { id: kind + ':' + ten, ten, arch, ing: ing.split(' '), kind, c: c.i, seed: hash(ten) };
  const more = c.i >= tune.harderFromCountry ? 1 : 0;           // các nước sau có món nhiều bước hơn
  r.steps = COOK[arch](r, more).slice(-6);
  if (r.steps.length < 3) r.steps = COOK[arch](r, 1);
  if (r.steps.length < 3) { if (kind === 'uong') r.steps.push(S.danh(1)); else if (r.steps.at(-1)?.a === 'rac') r.steps.unshift(S.nhao()); else r.steps.push(rac(r)); }
  r.easy = !r.steps.some(s => TIMED.has(s.a));
  RECIPES.push(r); BY_ID[r.id] = r;
}
const LIST = COUNTRIES.map(c => ({ an: RECIPES.filter(r => r.c === c.i && r.kind === 'an'), uong: RECIPES.filter(r => r.c === c.i && r.kind === 'uong') }));
const FIRST = BY_ID['an:Canh cà chua trứng'];                     // món đầu tiên: thái, thả, khuấy
FIRST.steps = [PREP.thai('cachua'), S.tha('noi'), S.khuay()]; FIRST.easy = true;
