// PROTOTYPE - NOT FOR PRODUCTION
// TIDE RAIDERS - every tuning value lives here.

/** Swell set. Shared verbatim by the water shader and the JS buoyancy query. */
export const WAVES = [
  { len: 128, amp: 1.25, dir: 0.35 },
  { len: 74, amp: 0.8, dir: -0.5 },
  { len: 43, amp: 0.46, dir: 1.15 },
  { len: 25, amp: 0.24, dir: -1.3 },
  { len: 14, amp: 0.11, dir: 2.3 },
];

export const TUNE = {
  gravity: 15, arenaRadius: 820, stormStart: 150, stormEnd: 330, stormMinRadius: 190, stormDps: 16,
  boostDrain: 0.34, boostRegen: 0.11, boostSpeed: 1.34, boostAccel: 1.9,
  aiDamageToPlayer: 0.8, aiGunnery: 0.29, aiVsAi: 0.44, raceDamage: 0.5, assistPx: 95, camBack: 17, camUp: 6.6, fov: 62,
  crateHeal: 0.22, respawn: 2.6, raceLaps: 2, raceGates: 10, racers: 10, convoyTime: 480, titanHp: 1.4,
};

export const DIFFICULTY = {
  deckhand: { name: 'Tập sự', dmg: 0.6, err: 1.6, scrap: 0.8 },
  raider: { name: 'Cướp biển', dmg: 1, err: 1, scrap: 1 },
  terror: { name: 'Khủng bố biển khơi', dmg: 1.35, err: 0.6, scrap: 1.4 },
};

/** Five boats: handling (speed m/s, accel, turn rad/s, grip = sideways bite), gun and special. */
export const BOATS = {
  razorjaw: {
    name: 'RAZORJAW', role: 'Truy kích', len: 12.4, half: 1.6, hp: 640, speed: 45, accel: 21, turn: 1.5, grip: 2.3, mass: 1,
    gun: 'mg', special: 'torpedo', blurb: 'Cây kim gắn động cơ V8. Chạy thẳng cực nhanh, vỏ thì mỏng.',
    turret: [0, 1.75, -0.2], muzzle: 2.3,
  },
  ironhog: {
    name: 'IRONHOG', role: 'Húc phá', len: 11, half: 2.7, hp: 1120, speed: 35, accel: 17, turn: 1.12, grip: 3, mass: 2.3,
    gun: 'flak', special: 'ram', blurb: 'Lưỡi xe ủi biết bơi. Cứ chĩa vào địch mà húc.',
    turret: [0, 3.35, -0.7], muzzle: 2.8,
  },
  stormcat: {
    name: 'STORMCAT', role: 'Du kích', len: 11, half: 2.8, hp: 740, speed: 41, accel: 23, turn: 1.95, grip: 1.25, mass: 1.1,
    gun: 'gatling', special: 'rockets', blurb: 'Hai thân, một quạt đẩy bọc lồng. Vừa trượt ngang vừa bắn.',
    turret: [0, 2.0, 1.4], muzzle: 2.3,
  },
  widowfin: {
    name: 'WIDOWFIN', role: 'Xạ thủ', len: 13, half: 3.3, hp: 580, speed: 47, accel: 18, turn: 1.4, grip: 3.6, mass: 0.9,
    gun: 'spike', special: 'arc', blurb: 'Thuyền cánh ngầm chân nhện. Ôm cua như chạy ray, bắn xuyên vách thép.',
    turret: [0, 2.05, 0.4], muzzle: 4.2,
  },
  boiler: {
    name: 'OLD BOILER', role: 'Cận chiến', len: 12, half: 3.1, hp: 960, speed: 37, accel: 19, turn: 1.32, grip: 2, mass: 1.7,
    gun: 'carronade', special: 'flame', blurb: 'Guồng nước, nồi hơi đồng thau và không có van an toàn.',
    turret: [0, 1.95, 3.0], muzzle: 2.0,
  },
};

/** Primary guns. rate = shots/s, heat = added per shot (1 = overheated). */
export const GUNS = {
  mg: { name: 'Súng máy đôi .50', rate: 12, dmg: 6.6, speed: 250, spread: 0.011, range: 370, heat: 0.021, barrels: 2, w: 0.3, len: 7 },
  flak: { name: 'Pháo tự động Hogback', rate: 2.5, dmg: 34, splash: 8, speed: 185, spread: 0.01, range: 340, heat: 0.085, barrels: 1, w: 0.62, len: 5 },
  gatling: { name: 'Súng nòng xoay Rattler', rate: 21, dmg: 4.3, speed: 235, spread: 0.022, range: 320, heat: 0.0125, barrels: 1, spin: 0.55, w: 0.24, len: 6 },
  spike: { name: 'Súng phóng đinh Widowmaker', rate: 1.05, dmg: 92, speed: 400, spread: 0.001, range: 500, heat: 0.2, barrels: 1, w: 0.46, len: 16 },
  carronade: { name: 'Pháo ngắn hai nòng', rate: 1.25, dmg: 11.5, pellets: 11, speed: 175, spread: 0.055, range: 215, heat: 0.15, barrels: 2, w: 0.34, len: 3.4 },
  // enemy-only
  navy: { name: 'Pháo boong', rate: 7, dmg: 7, speed: 200, spread: 0.018, range: 340, heat: 0.02, barrels: 2, w: 0.32, len: 6 },
};

export const SPECIALS = {
  torpedo: { name: 'Ngư lôi đôi', cd: 11, icon: 'torp', dmg: 165, min: 60, max: 270 },
  ram: { name: 'Cú húc lợn lòi', cd: 11, icon: 'ram', dmg: 190, min: 0, max: 95, time: 2.4 },
  rockets: { name: 'Loạt rốc-két', cd: 13, icon: 'rocket', dmg: 32, count: 12, min: 60, max: 260 },
  arc: { name: 'Bão điện', cd: 12, icon: 'arc', dmg: 120, min: 0, max: 105 },
  flame: { name: 'Hơi thở rồng', cd: 12, icon: 'flame', dmg: 105, min: 0, max: 55, time: 2.6 },
};

/** Nine gadgets; the player equips two. */
export const GADGETS = {
  mines: { name: 'Mìn', cd: 13, icon: 'mine', desc: 'Thả ba quả mìn chạm nổ phía sau thuyền.' },
  harpoon: { name: 'Lao móc', cd: 12, icon: 'harpoon', desc: 'Găm vào thuyền địch, kéo lại gần và làm chậm.' },
  drones: { name: 'Drone hải âu', cd: 24, icon: 'drone', desc: 'Hai drone gắn súng săn địch quanh bạn trong 14 giây.' },
  vortex: { name: 'Xoáy nước', cd: 25, icon: 'vortex', desc: 'Mở xoáy nước hút thuyền địch xuống.' },
  smoke: { name: 'Màn khói', cd: 16, icon: 'smoke', desc: 'Che mắt xạ thủ ngắm vào đám khói.' },
  emp: { name: 'Xung điện từ', cd: 21, icon: 'emp', desc: 'Tắt súng và máy trong bán kính 85 m suốt 3,5 giây.' },
  patch: { name: 'Bộ vá tàu', cd: 26, icon: 'patch', desc: 'Hàn lại 30% thân tàu trong 4 giây.' },
  nitro: { name: 'Nitro', cd: 13, icon: 'nitro', desc: 'Phóng vọt cực mạnh trong 2,2 giây.' },
  decoy: { name: 'Phao nghi binh', cd: 15, icon: 'decoy', desc: 'Thuyền giả nhử ngư lôi và xạ thủ địch.' },
};

export const UPGRADES = {
  hull: { name: 'Giáp thân', desc: '+9% độ bền mỗi cấp', per: 0.09 },
  engine: { name: 'Động cơ', desc: '+3,5% tốc độ, +6% gia tốc', per: 0.035 },
  guns: { name: 'Vũ khí', desc: '+7% sát thương', per: 0.07 },
  systems: { name: 'Hệ thống', desc: '-7% hồi chiêu, nạp tăng tốc nhanh hơn', per: 0.07 },
};
export const UPGRADE_MAX = 5;
export const upgradeCost = (lvl) => 150 + lvl * 170 + lvl * lvl * 45;

/** Paint: hull, trim, deck, accent. */
export const PAINTS = {
  rust: { name: 'Thùng gỉ', cost: 0, hull: 0x9c3f22, trim: 0xd9a441, deck: 0x4a3a30, accent: 0xe9dcc0 },
  bilge: { name: 'Xanh đáy tàu', cost: 0, hull: 0x1f6f6d, trim: 0xe06a2b, deck: 0x32403f, accent: 0xefe3c6 },
  hornet: { name: 'Ong bắp cày', cost: 400, hull: 0xd99a12, trim: 0x1c1a18, deck: 0x3a3128, accent: 0xf4e6b8 },
  bone: { name: 'Bãi xương', cost: 600, hull: 0xcfc3a5, trim: 0x8f1f1b, deck: 0x4c443b, accent: 0x2a2522 },
  midnight: { name: 'Nửa đêm', cost: 900, hull: 0x27304f, trim: 0xb9c4d6, deck: 0x20222c, accent: 0xff5a3c },
  royal: { name: 'Máu và đồng', cost: 1400, hull: 0x6e1020, trim: 0xf0b542, deck: 0x2b1a1c, accent: 0xffe2a0 },
};

export const CAPTAINS = [
  { name: 'Mad Mabel', boat: 'ironhog', paint: 'hornet', aggr: 0.9, skill: 0.55, pref: 95, gadgets: ['nitro', 'patch'] },
  { name: 'Cutter Voss', boat: 'razorjaw', paint: 'bone', aggr: 0.7, skill: 0.72, pref: 165, gadgets: ['mines', 'decoy'] },
  { name: 'Doc Barnacle', boat: 'widowfin', paint: 'midnight', aggr: 0.4, skill: 0.85, pref: 235, gadgets: ['smoke', 'patch'] },
  { name: 'Red Osk', boat: 'boiler', paint: 'royal', aggr: 0.95, skill: 0.5, pref: 85, gadgets: ['harpoon', 'nitro'] },
  { name: 'Jinx Tamarin', boat: 'stormcat', paint: 'bilge', aggr: 0.65, skill: 0.66, pref: 145, gadgets: ['emp', 'drones'] },
  { name: 'Salty Quill', boat: 'razorjaw', paint: 'midnight', aggr: 0.5, skill: 0.6, pref: 170, gadgets: ['nitro', 'mines'] },
  { name: 'Grease Lil', boat: 'stormcat', paint: 'hornet', aggr: 0.7, skill: 0.6, pref: 140, gadgets: ['nitro', 'smoke'] },
  { name: 'Bishop Crane', boat: 'widowfin', paint: 'bone', aggr: 0.5, skill: 0.8, pref: 220, gadgets: ['nitro', 'vortex'] },
  { name: 'Tin Morrow', boat: 'ironhog', paint: 'rust', aggr: 0.8, skill: 0.5, pref: 100, gadgets: ['nitro', 'mines'] },
];

export const MODES = {
  ffa: { name: 'HỖN CHIẾN', sub: 'Thuyền cuối cùng còn nổi', desc: 'Năm thuyền trưởng đối địch, ai cũng bắn ai. Sau một lúc, vòng bão sẽ khép lại.' },
  race: { name: 'ĐUA SÓNG DỮ', sub: 'Mười tay đua, hai vòng', desc: 'Mỗi vòng mười cổng. Được phép nổ súng, ai chìm sẽ quay lại trễ.' },
  convoy: { name: 'ĐOÀN TÀU THÉP', sub: 'Phá chiến hạm Iron Abbess', desc: 'Đánh chìm hộ tống, phá hai boong pháo rồi cho nổ lò phản ứng.' },
  titan: { name: 'SĂN TITAN', sub: 'Bốn trùm khổng lồ', desc: 'Bốn trùm nối tiếp nhau. Phá các điểm yếu phát sáng rồi tới lõi.' },
};

/** Contract pool; three are active and each one paid out is replaced by the next. */
export const CONTRACTS = [
  { id: 'k6', stat: 'kills', n: 6, text: 'Đánh chìm 6 thuyền', pay: 260 },
  { id: 'dmg', stat: 'damage', n: 4000, text: 'Gây 4.000 sát thương', pay: 220 },
  { id: 'gates', stat: 'gates', n: 30, text: 'Vượt 30 cổng đua', pay: 200 },
  { id: 'spec', stat: 'specialHits', n: 12, text: 'Trúng đích 12 lần bằng vũ khí đặc biệt', pay: 260 },
  { id: 'win1', stat: 'ffaWins', n: 1, text: 'Thắng một trận Hỗn chiến', pay: 320 },
  { id: 'gad', stat: 'gadgets', n: 15, text: 'Dùng thiết bị 15 lần', pay: 180 },
  { id: 'weak', stat: 'weakpoints', n: 6, text: 'Phá 6 điểm yếu của Titan', pay: 300 },
  { id: 'crate', stat: 'crates', n: 6, text: 'Vớt 6 thùng hàng trôi', pay: 180 },
  { id: 'esc', stat: 'escorts', n: 5, text: 'Đánh chìm 5 tàu hộ tống', pay: 260 },
  { id: 'pod', stat: 'podiums', n: 2, text: '2 lần vào top 3 cuộc đua', pay: 320 },
  { id: 'tit', stat: 'titans', n: 2, text: 'Hạ 2 Titan', pay: 420 },
  { id: 'dist', stat: 'distance', n: 12000, text: 'Chạy 12 km giữa trận', pay: 200 },
  { id: 'k15', stat: 'kills', n: 15, text: 'Đánh chìm 15 thuyền', pay: 520 },
  { id: 'conv', stat: 'convoyWins', n: 1, text: 'Đánh chìm Iron Abbess', pay: 480 },
];
