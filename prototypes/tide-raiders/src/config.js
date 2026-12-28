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
  deckhand: { name: 'Deckhand', dmg: 0.6, err: 1.6, scrap: 0.8 },
  raider: { name: 'Raider', dmg: 1, err: 1, scrap: 1 },
  terror: { name: 'Terror', dmg: 1.35, err: 0.6, scrap: 1.4 },
};

/** Five boats: handling (speed m/s, accel, turn rad/s, grip = sideways bite), gun and special. */
export const BOATS = {
  razorjaw: {
    name: 'RAZORJAW', role: 'Interceptor', len: 12.4, half: 1.6, hp: 640, speed: 45, accel: 21, turn: 1.5, grip: 2.3, mass: 1,
    gun: 'mg', special: 'torpedo', blurb: 'A needle with a V8 bolted on. Fast in a line, thin in the skin.',
    turret: [0, 1.75, -0.2], muzzle: 2.3,
  },
  ironhog: {
    name: 'IRONHOG', role: 'Bruiser', len: 11, half: 2.7, hp: 1120, speed: 35, accel: 17, turn: 1.12, grip: 3, mass: 2.3,
    gun: 'flak', special: 'ram', blurb: 'A dozer blade that learned to swim. Point it at people.',
    turret: [0, 3.35, -0.7], muzzle: 2.8,
  },
  stormcat: {
    name: 'STORMCAT', role: 'Skirmisher', len: 11, half: 2.8, hp: 740, speed: 41, accel: 23, turn: 1.95, grip: 1.25, mass: 1.1,
    gun: 'gatling', special: 'rockets', blurb: 'Twin hulls, one caged fan. Slides sideways and keeps shooting.',
    turret: [0, 2.0, 1.4], muzzle: 2.3,
  },
  widowfin: {
    name: 'WIDOWFIN', role: 'Marksman', len: 13, half: 3.3, hp: 580, speed: 47, accel: 18, turn: 1.4, grip: 3.6, mass: 0.9,
    gun: 'spike', special: 'arc', blurb: 'Spider-legged foil boat. Turns on rails and shoots through bulkheads.',
    turret: [0, 2.05, 0.4], muzzle: 4.2,
  },
  boiler: {
    name: 'OLD BOILER', role: 'Brawler', len: 12, half: 3.1, hp: 960, speed: 37, accel: 19, turn: 1.32, grip: 2, mass: 1.7,
    gun: 'carronade', special: 'flame', blurb: 'Paddlewheels, a brass boiler and no safety valve.',
    turret: [0, 1.95, 3.0], muzzle: 2.0,
  },
};

/** Primary guns. rate = shots/s, heat = added per shot (1 = overheated). */
export const GUNS = {
  mg: { name: 'Twin Chatterbox .50s', rate: 12, dmg: 6.6, speed: 250, spread: 0.011, range: 370, heat: 0.021, barrels: 2, w: 0.3, len: 7 },
  flak: { name: 'Hogback Autocannon', rate: 2.5, dmg: 34, splash: 8, speed: 185, spread: 0.01, range: 340, heat: 0.085, barrels: 1, w: 0.62, len: 5 },
  gatling: { name: 'Rattler Rotary', rate: 21, dmg: 4.3, speed: 235, spread: 0.022, range: 320, heat: 0.0125, barrels: 1, spin: 0.55, w: 0.24, len: 6 },
  spike: { name: 'Widowmaker Spike Rifle', rate: 1.05, dmg: 92, speed: 400, spread: 0.001, range: 500, heat: 0.2, barrels: 1, w: 0.46, len: 16 },
  carronade: { name: 'Double Carronade', rate: 1.25, dmg: 11.5, pellets: 11, speed: 175, spread: 0.055, range: 215, heat: 0.15, barrels: 2, w: 0.34, len: 3.4 },
  // enemy-only
  navy: { name: 'Deck Guns', rate: 7, dmg: 7, speed: 200, spread: 0.018, range: 340, heat: 0.02, barrels: 2, w: 0.32, len: 6 },
};

export const SPECIALS = {
  torpedo: { name: 'Twin Torpedoes', cd: 11, icon: 'torp', dmg: 165, min: 60, max: 270 },
  ram: { name: 'Hog Charge', cd: 11, icon: 'ram', dmg: 190, min: 0, max: 95, time: 2.4 },
  rockets: { name: 'Hornet Barrage', cd: 13, icon: 'rocket', dmg: 32, count: 12, min: 60, max: 260 },
  arc: { name: 'Arc Storm', cd: 12, icon: 'arc', dmg: 120, min: 0, max: 105 },
  flame: { name: "Dragon's Breath", cd: 12, icon: 'flame', dmg: 105, min: 0, max: 55, time: 2.6 },
};

/** Nine gadgets; the player equips two. */
export const GADGETS = {
  mines: { name: 'Mines', cd: 13, icon: 'mine', desc: 'Drops three contact mines astern.' },
  harpoon: { name: 'Harpoon', cd: 12, icon: 'harpoon', desc: 'Spears a boat, drags it in and slows it.' },
  drones: { name: 'Gull Drones', cd: 24, icon: 'drone', desc: 'Two gun drones hunt near you for 14 s.' },
  vortex: { name: 'Vortex', cd: 25, icon: 'vortex', desc: 'Opens a whirlpool that drags hulls under.' },
  smoke: { name: 'Smoke Screen', cd: 16, icon: 'smoke', desc: 'Blinds gunners who aim into the cloud.' },
  emp: { name: 'EMP Pulse', cd: 21, icon: 'emp', desc: 'Kills guns and engines within 85 m for 3.5 s.' },
  patch: { name: 'Patch Kit', cd: 26, icon: 'patch', desc: 'Welds back 30% hull over 4 s.' },
  nitro: { name: 'Nitro Shot', cd: 13, icon: 'nitro', desc: 'Violent 2.2 s burst of speed.' },
  decoy: { name: 'Decoy Buoy', cd: 15, icon: 'decoy', desc: 'Fake boat that torpedoes and AI gunners chase.' },
};

export const UPGRADES = {
  hull: { name: 'Hull Plating', desc: '+9% hull per level', per: 0.09 },
  engine: { name: 'Engine', desc: '+3.5% speed, +6% acceleration', per: 0.035 },
  guns: { name: 'Gun Works', desc: '+7% weapon damage', per: 0.07 },
  systems: { name: 'Rigging', desc: '-7% cooldowns, faster boost refill', per: 0.07 },
};
export const UPGRADE_MAX = 5;
export const upgradeCost = (lvl) => 150 + lvl * 170 + lvl * lvl * 45;

/** Paint: hull, trim, deck, accent. */
export const PAINTS = {
  rust: { name: 'Rust Bucket', cost: 0, hull: 0x9c3f22, trim: 0xd9a441, deck: 0x4a3a30, accent: 0xe9dcc0 },
  bilge: { name: 'Bilge Teal', cost: 0, hull: 0x1f6f6d, trim: 0xe06a2b, deck: 0x32403f, accent: 0xefe3c6 },
  hornet: { name: 'Hornet', cost: 400, hull: 0xd99a12, trim: 0x1c1a18, deck: 0x3a3128, accent: 0xf4e6b8 },
  bone: { name: 'Bone Yard', cost: 600, hull: 0xcfc3a5, trim: 0x8f1f1b, deck: 0x4c443b, accent: 0x2a2522 },
  midnight: { name: 'Midnight Run', cost: 900, hull: 0x27304f, trim: 0xb9c4d6, deck: 0x20222c, accent: 0xff5a3c },
  royal: { name: 'Blood & Brass', cost: 1400, hull: 0x6e1020, trim: 0xf0b542, deck: 0x2b1a1c, accent: 0xffe2a0 },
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
  ffa: { name: 'FREE FOR ALL', sub: 'Last boat afloat', desc: 'Five rival captains. Everyone shoots everyone. After a while the storm closes in.' },
  race: { name: 'RIPTIDE GP', sub: 'Ten racers, two laps', desc: 'Ten gates a lap. Guns are live, and sunk racers come back late.' },
  convoy: { name: 'IRON CONVOY', sub: 'Crack the Iron Abbess', desc: 'Sink the escorts, silence both gun decks, then blow the reactor.' },
  titan: { name: 'TITAN HUNT', sub: 'Four giants', desc: 'Four bosses back to back. Break the glowing weak points, then the core.' },
};

/** Contract pool; three are active and each one paid out is replaced by the next. */
export const CONTRACTS = [
  { id: 'k6', stat: 'kills', n: 6, text: 'Sink 6 boats', pay: 260 },
  { id: 'dmg', stat: 'damage', n: 4000, text: 'Deal 4,000 hull damage', pay: 220 },
  { id: 'gates', stat: 'gates', n: 30, text: 'Clear 30 race gates', pay: 200 },
  { id: 'spec', stat: 'specialHits', n: 12, text: 'Land 12 special weapon hits', pay: 260 },
  { id: 'win1', stat: 'ffaWins', n: 1, text: 'Win a Free For All', pay: 320 },
  { id: 'gad', stat: 'gadgets', n: 15, text: 'Use gadgets 15 times', pay: 180 },
  { id: 'weak', stat: 'weakpoints', n: 6, text: 'Destroy 6 titan weak points', pay: 300 },
  { id: 'crate', stat: 'crates', n: 6, text: 'Salvage 6 floating crates', pay: 180 },
  { id: 'esc', stat: 'escorts', n: 5, text: 'Sink 5 convoy escorts', pay: 260 },
  { id: 'pod', stat: 'podiums', n: 2, text: 'Finish 2 races on the podium', pay: 320 },
  { id: 'tit', stat: 'titans', n: 2, text: 'Bring down 2 titans', pay: 420 },
  { id: 'dist', stat: 'distance', n: 12000, text: 'Sail 12 km under fire', pay: 200 },
  { id: 'k15', stat: 'kills', n: 15, text: 'Sink 15 boats', pay: 520 },
  { id: 'conv', stat: 'convoyWins', n: 1, text: 'Sink the Iron Abbess', pay: 480 },
];
