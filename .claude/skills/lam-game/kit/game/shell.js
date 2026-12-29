// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
'use strict';
// shell.js: everything around the game that every game needs: input by key and by finger, the
// save, the screens, the settings, the loop, and what a check reads. The game itself is game.js:
// it calls Shell.run({...}) once. Change this file only to fix a fault in it.

// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }); // live: tune.speed is CONFIG.speed.value
const STEP = 1 / 60;            // simulation step in seconds; motion is per second, never per frame
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 }; // a check may inject one
const CHEAP = params.get('render') === 'cheap'; // a headless shot or check: draws cheap; players never see it
const CHECK = CHEAP || params.has('manual') || params.has('seed') || params.has('scene'); // no save read or written
let seed;
function rng() { // mulberry32; every gameplay random call reads this, never Math.random
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const events = []; // anything the game wants a run to see
const $ = id => document.getElementById(id);
const fmt = (x, d = 1) => x.toFixed(d).replace('.', ','), num = x => Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, '.'); // 81,5 and 2.250
const text = (e, s) => { if (e.textContent !== s) e.textContent = s; };

// ---- Input: keys by position (event.code), OS key repeat ignored ------------------------
const down = new Set(), hit = new Set(), pressed = code => hit.has(code); // held now; went down this step
const press = code => { down.add(code); hit.add(code); };
let touchSeen = matchMedia('(pointer: coarse)').matches; // for hints: name the buttons or the keys
addEventListener('keydown', e => {
  if (e.target.tagName === 'TEXTAREA') return; Sound.start(); if (!e.repeat) press(e.code);
  if (e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => down.delete(e.code));
addEventListener('pointerdown', e => { Sound.start(); if (e.pointerType === 'touch') { $('touch').hidden = false; touchSeen = true; } });
addEventListener('blur', () => down.clear());
addEventListener('contextmenu', e => e.preventDefault());
$('touch').hidden = !touchSeen;
for (const b of document.querySelectorAll('[data-hold]')) { // every finger holds its own key
  const c = b.dataset.hold, off = () => { down.delete(c); b.classList.remove('on'); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(c); b.classList.add('on'); });
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
}
for (const pad of document.querySelectorAll('.pad.slides')) { // a thumb may slide between these without lifting
  const keys = [...pad.querySelectorAll('[data-hold]')];
  pad.addEventListener('pointermove', e => { if (!e.buttons) return; for (const k of keys) { const r = k.getBoundingClientRect(), on = e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 40, c = k.dataset.hold; if (on && !down.has(c)) press(c); if (!on) down.delete(c); k.classList.toggle('on', on); } });
  pad.addEventListener('pointerup', () => keys.forEach(k => { down.delete(k.dataset.hold); k.classList.remove('on'); }));
}
for (const b of document.querySelectorAll('[data-press]')) b.addEventListener('click', () => { hit.add(b.dataset.press); b.blur(); });
const held = (...codes) => codes.some(c => down.has(c));
const axis = () => (held('ArrowRight', 'KeyD') ? 1 : 0) - (held('ArrowLeft', 'KeyA') ? 1 : 0); // -1 left, 1 right

// ---- The game's own state, and the save --------------------------------------------------
let scene, state, save, G = null;
const blank = () => ({ runs: 0, level: 'vua', fps: 60, mute: false, ...(G.save || {}) }); // the game adds best scores, coins, unlocked levels
const keep = () => { if (!CHECK) Save.set(save).then(() => { if (!Save.ok) $('sMsg').textContent = 'Máy không cho lưu tiến trình.'; }); };

// ---- The view ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72; renderer.shadowMap.enabled = !CHEAP; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 20000);
const view = View(renderer, { cheap: CHEAP, level: params.get('level') || 'vua' });
let ALPHA = 1, built = false, ready = false, settings = false, metering = false; // ALPHA: how far between two steps this frame is
const between = (a, b) => a + (b - a) * ALPHA; // draw with it, or motion judders
function lens(fov) { // the field of view, in degrees, widened on a tall screen so the sides still show
  const a = innerWidth / innerHeight; camera.aspect = a; camera.fov = a >= 1.5 ? fov : Math.min(92, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.7, 1.5 / a)) * 180 / Math.PI); camera.updateProjectionMatrix();
}
const onScreen = (p, v = new THREE.Vector3()) => { v.copy(p).project(camera); return { x: v.x * 0.5 + 0.5, y: v.y * 0.5 + 0.5, front: v.z < 1 }; }; // 0..1 from the lower left
function sharp(p, high = 1.0, blur = 0) { // speed blur at the edges, the player at p kept clear of it
  const u = view.last.uniforms, q = onScreen(p), d = Math.max(0.5, camera.position.distanceTo(p)), s = high / (Math.tan(camera.fov * Math.PI / 360) * d) * 0.62; u.me.value.set(q.x, q.y, s / camera.aspect, s); u.blur.value = scene === 'pause' ? 0 : blur;
}

// ---- Screens ------------------------------------------------------------------------------
const SCREENS = { title: 'sTitle', pause: 'sPause', results: 'sEnd', over: 'sEnd' };
function go(s, same = false) { scene = s; if (!same && G.scenes[s].enter) G.scenes[s].enter(); show(); } // same: keep the state, only change the screen
function show() {
  const L = !ready && !CHECK; $('hud').hidden = L || !(scene === 'play' || scene === 'pause'); for (const id of new Set(Object.values(SCREENS))) $(id).hidden = L || settings || SCREENS[scene] !== id; $('sSet').hidden = !settings; $('sLoad').hidden = !L; $('names').hidden = scene !== 'figures';
}
function restart() { seed = Number(params.get('seed')) || CONFIG.seed; state = { t: 0, score: 0, gained: '', ...G.start() }; }
const pauseScene = { enter() { Sound.quiet(); }, update() { if (pressed('KeyP') || pressed('Escape') || pressed('Enter')) go('play', true); else if (pressed('KeyR')) go('play'); } };
const mark = () => { document.querySelectorAll('[data-level]').forEach(b => b.classList.toggle('on', b.dataset.level === save.level)); document.querySelectorAll('[data-fps]').forEach(b => b.classList.toggle('on', +b.dataset.fps === save.fps)); $('bMeter').classList.toggle('on', metering); $('bMute').classList.toggle('on', save.mute); };
const openSet = o => { settings = o; $('sMsg').textContent = ''; $('code').hidden = true; mark(); show(); };
const mute = m => { save.mute = m; Sound.mute(m); mark(); keep(); };
const apply = () => { view.set(params.get('level') || save.level, save.fps); Sound.mute(save.mute); mark(); };
document.querySelectorAll('[data-settings]').forEach(b => { b.onclick = () => openSet(true); }); $('bBack').onclick = () => openSet(false);
document.querySelectorAll('[data-level]').forEach(b => { b.onclick = () => { save.level = b.dataset.level; view.set(save.level); mark(); keep(); }; });
document.querySelectorAll('[data-fps]').forEach(b => { b.onclick = () => { save.fps = +b.dataset.fps; view.set(view.level, save.fps); mark(); keep(); }; });
$('bMeter').onclick = () => { metering = !metering; view.meter(metering); mark(); }; $('bMute').onclick = () => mute(!save.mute);
$('bExport').onclick = async () => { await Save.set(save); $('code').hidden = false; $('code').value = Save.export(); $('code').select(); $('sMsg').textContent = 'Chép mã này và cất lại.'; };
let sure = null; // the code already warned about once
$('bImport').onclick = async () => {
  const c = $('code'), say = s => { $('sMsg').textContent = s; };
  if (c.hidden || !c.value.trim()) { c.hidden = false; c.value = ''; c.focus(); say('Dán mã vào ô trên rồi bấm Nhập tiến trình lần nữa.'); return; }
  if (sure !== c.value) { sure = c.value; say('Mã này sẽ thay tiến trình đang có. Bấm Nhập tiến trình lần nữa để đồng ý.'); return; }
  sure = null; if (await Save.import(c.value)) { save = { ...blank(), ...Save.data }; apply(); say('Đã nhập tiến trình.'); } else say('Mã không đúng. Tiến trình cũ vẫn còn nguyên.');
};

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
function step() { if (pressed('KeyM')) { mute(!save.mute); hit.delete('KeyM'); } if (settings) { hit.clear(); return; } if (G.scenes[scene].update) G.scenes[scene].update(STEP); hit.clear(); }
function drawFrame() { if (!built || !ready) return; if (scene === 'figures') figures(); else G.draw(ALPHA); camera.updateMatrixWorld(); Kit.look(camera); view.render(world, camera); if (G.hud && (scene === 'play' || scene === 'pause')) G.hud(); }
function figures() { // everyone side by side, each with its name under it: G.figures() returns [[name, object, height], ...]
  const L = G.figures(), box = $('names'); if (box.children.length !== L.length) { box.textContent = ''; for (const [n] of L) { const e = document.createElement('span'); e.textContent = n; box.append(e); } }
  camera.updateMatrixWorld(); view.last.uniforms.blur.value = 0; const v = new THREE.Vector3(); L.forEach(([, o], i) => { o.getWorldPosition(v); const q = onScreen(v); box.children[i].style.left = q.x * 100 + '%'; box.children[i].style.top = Math.min(92, (1 - q.y) * 100 + 3) + '%'; });
}
let last, acc = 0;
function tick() { const now = clock.now(); acc += Math.min(now - last, 0.1); last = now; while (acc >= STEP) { step(); acc -= STEP; } ALPHA = acc / STEP; drawFrame(); }
function frame() { if (view.due(performance.now())) tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }
document.addEventListener('visibilitychange', () => { if (!G) return; if (document.hidden) { if (scene === 'play' && ready && !CHECK) go('pause'); down.clear(); keep(); } else last = clock.now(); });
addEventListener('resize', () => { if (built) view.resize(); });

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
window.game = {
  get scene() { return scene; }, get state() { return state; }, get save() { return save; }, press(code) { hit.add(code); }, hold(code, on) { on ? down.add(code) : down.delete(code); }, get events() { return events; },
  step(n = 1, draw = true, alpha = 1) { for (let i = 0; i < n; i++) step(); if (draw) { ALPHA = alpha; drawFrame(); } },
  get info() { return { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, ready }; }, draw: drawFrame,
};
const Shell = {
  // game: { save, start(), build() -> the sun, scenes: {title, play, results, over...}, draw(alpha), hud(), figures() }
  run(game) {
    G = game; G.scenes = { pause: pauseScene, figures: { enter() { restart(); } }, ...G.scenes }; save = blank();
    const fail = e => { $('sLoad').hidden = false; $('lMsg').textContent = 'Không tải được game: ' + (e && e.message || e); console.error(e); };
    const boot = () => {
      const pics = Kit.load(x => { $('lBar').style.width = Math.round(x * 100) + '%'; }), sun = G.build(); restart(); view.use(sun); built = true; go(params.get('scene') || 'title'); last = clock.now();
      const run = () => { last = clock.now(); requestAnimationFrame(frame); setInterval(timer, 50); }; if (params.get('manual') !== '1' && CHECK) run();
      pics.then(async () => { if (!CHECK) { await Save.ready; if (Save.data) save = { ...blank(), ...Save.data }; apply(); go('title'); } ready = true; show(); if (params.get('manual') === '1') drawFrame(); else if (!CHECK) run(); }).catch(fail);
    };
    if (CHECK) boot(); else requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { fail(e); } }, 30)); // the loading screen shows first
  },
};
