// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
'use strict';
// game.js: SAMPLE LEVEL, to show the kit working. Replace all of it with the game from the brief:
// its own place, rules, figures and words. A game handed over must not contain this level.
// Run down a trail to the end, jump the rocks, three falls end it.
{
  const { clamp, mix, smooth, rnd, noise, fbm } = Kit, LEN = 330, v = new THREE.Vector3();
  const bend = s => 9 * Math.sin(s / 38) + 5 * Math.sin(s / 17 + 1), trail = z => bend(-z); // the trail runs along -z
  const height = (x, z) => { const d = Math.abs(x - trail(z)); return 0.012 * z * 1.6 + fbm(x / 26, z / 26) * 2.6 * smooth(2, 16, d) + Math.max(0, d - 14) * 0.16 * (1 + noise(x / 40, z / 40)); };
  let hero, sun, stones = [], puffs, cam = null;

  function build() {
    sun = Kit.sky(renderer, world);
    Kit.ground(world, { box: [-150, -LEN - 170, 150, 50], cell: 1.5, height, bare: (x, z) => 1 - smooth(0.6, 3.4, Math.abs(x - trail(z)) + 0.9 * noise(x / 4, z / 4)) });
    const grass = [], big = [], rocks = { namaqualand_boulder_02: [], namaqualand_cliff_01: [] };
    for (let i = 0; i < 6500; i++) { const z = rnd(-LEN - 60, 25), sg = rnd() < 0.5 ? -1 : 1, d = 1.9 + rnd() ** 2 * 26, x = trail(z) + sg * d; if (noise(x / 7, z / 7) < -0.35) continue; grass.push({ kind: ['grassA', 'grassB', 'grassC'][i % 3], x, y: height(x, z) - 0.05, z, size: rnd(0.35, 0.8), warm: rnd(0.35), lum: rnd(0.75, 1.1) }); }
    for (let i = 0; i < 420; i++) { const z = rnd(-LEN - 150, 30), sg = rnd() < 0.5 ? -1 : 1, x = trail(z) + sg * (4 + rnd() ** 1.4 * 80), tree = rnd() < 0.3; big.push({ kind: tree ? ['treeA', 'treeB', 'treeC'][i % 3] : ['bushA', 'bushB', 'bushC', 'bushD'][i % 4], x, y: height(x, z) - 0.2, z, size: tree ? rnd(4, 7) : rnd(0.9, 2.2), warm: rnd(0.2, 0.8) }); }
    for (let i = 0; i < 60; i++) { const z = rnd(-LEN - 100, 10), sg = rnd() < 0.5 ? -1 : 1, x = trail(z) + sg * rnd(5, 60), far = Math.abs(x - trail(z)) > 24, size = far ? rnd(0.7, 1.8) : rnd(0.4, 1.1); rocks[far ? 'namaqualand_cliff_01' : 'namaqualand_boulder_02'].push({ x, y: Kit.seat(height, x, z, size * (far ? 3.5 : 0.9)) - 0.1, z, turn: far ? -sg * 1.57 + rnd(-0.5, 0.5) : rnd(6.28), size }); }
    Kit.plants(world, grass); Kit.plants(world, big, { cast: true }); Kit.scatter(world, 'namaqualand_boulder_02', rocks.namaqualand_boulder_02, { tint: [1.35, 1.12, 0.86] }); Kit.scatter(world, 'namaqualand_cliff_01', rocks.namaqualand_cliff_01, { near: 0, tint: [1.75, 1.42, 1.0] });
    hero = new People.Person({ shirt: '#b8402e', hat: 'beanie', hatColor: '#2f4a55' }); world.add(hero.root);
    stones = Array.from({ length: 40 }, () => { const g = Kit.model('namaqualand_boulder_02', { paint: { all: { tint: [1.35, 1.12, 0.86] } } }); g.visible = false; world.add(g); return g; });
    puffs = Kit.dust(world); return sun;
  }
  const start = () => { cam = null; if (puffs) puffs.clear(); const n = tune.rocks; return { s: 0, ps: 0, n: 0, pn: 0, y: 0, py: 0, vy: 0, v: 0, hurt: 0, safe: 0, land: 0, lives: tune.lives, rocks: Array.from({ length: n }, (_, i) => ({ s: 35 + (LEN - 55) * (i + 0.6 * rng()) / n, n: mix(-0.9, 0.9, rng()), turn: rng() * 6.28 })) }; };
  function move(dt, side, jump) {
    const m = state; m.ps = m.s; m.pn = m.n; m.py = m.y; const want = m.hurt > 0 ? 0 : mix(tune.run_speed, tune.run_top, m.s / LEN); m.v += clamp(want - m.v, -14 * dt, 6 * dt); m.s += m.v * dt;
    if (m.hurt <= 0) m.n = clamp(m.n + side * tune.side_speed * dt, -1.8, 1.8); m.hurt -= dt; m.safe -= dt; m.land -= dt;
    if (jump && m.y <= 0 && m.hurt <= 0) { m.vy = tune.jump_speed; m.y = 0.001; Sound.burst(0.18, 0.2, 700); }
    if (m.y > 0) { m.vy -= tune.gravity * dt; m.y += m.vy * dt; if (m.y <= 0) { m.y = 0; m.land = 0.14; Sound.burst(0.14, 0.4, 260); } }
    const air = m.y > 0, stance = m.hurt > 0 ? 'fall' : m.cheer ? 'cheer' : air ? 'jump' : m.land > 0 ? { land: 0.6, stand: 0.4 } : 'stand';
    if (hero.update(dt, { want: stance, speed: m.v, lean: side * 0.10, air: air || m.hurt > 0 })) { Sound.burst(0.07, 0.16, 330); const x = trail(-m.s) + m.n; puffs.puff({ x, y: height(x, -m.s) + 0.04, z: -m.s, size: 0.2, grow: 0.6, alpha: 0.10, vy: 0.25 }); }
    puffs.update(dt); follow(dt); Kit.shared.time.value += dt; Sound.loop('wind', 0.05 + 0.02 * m.v, 300 + 40 * m.v);
  }
  function follow(dt) {
    const m = state, x = trail(-m.s) + m.n, y = height(x, -m.s), a = trail(-m.s - 9) + m.n * 0.5, want = { x: mix(x, trail(-m.s + tune.cam_back), 0.5), y: y + tune.cam_height, z: -m.s + tune.cam_back, lx: mix(x, a, 0.6), ly: y + 1.05 + m.y * 0.3, lz: -m.s - 9 };
    if (!cam) { cam = { ...want }; } cam.prev = { ...cam, prev: null }; const e = 1 - Math.exp(-dt * 8); for (const k in want) cam[k] = k === 'z' || k === 'lz' ? want[k] : mix(cam[k], want[k], e);
  }
  const lesson = () => state.s < 14 ? (touchSeen ? 'Giữ ◀ ▶ để né' : 'A/D hoặc ← → để né') : state.s < 34 ? (touchSeen ? 'Bấm NHẢY qua đá' : 'Space để nhảy qua đá') : '';
  const finish = won => { state.won = won; state.score = Math.round(state.s * 10 + (won ? 1000 * state.lives : 0)); const rec = state.score > save.best; save.runs++; if (rec) save.best = state.score; keep(); state.gained = rec ? 'Kỷ lục mới' : ''; $('eHead').textContent = won ? 'Tới nơi rồi!' : 'Hết lượt'; $('eSub').textContent = rec ? 'Kỷ lục mới' : 'Kỷ lục ' + num(save.best); $('eScore').textContent = num(state.score); $('eTime').textContent = fmt(state.t); [523, 659, 784].forEach((f, i) => Sound.tone(won ? f : f / 2, 0.3, 0.12, 'triangle', i * 0.12)); events.push({ type: 'finish', won }); state.cheer = won; go(won ? 'results' : 'over', true); };
  const again = { update(dt) { if (pressed('Enter') || pressed('KeyR')) { go('play'); return; } state.v = Math.max(0, state.v - 6 * dt); const v0 = state.v; move(dt, 0, false); state.v = Math.min(state.v, v0); } };

  Shell.run({
    save: { best: 0 }, start, build,
    scenes: {
      title: { enter() { restart(); $('tBest').textContent = save.best ? 'Kỷ lục ' + num(save.best) : 'Màn mẫu của bộ dụng cụ.'; $('bGo').textContent = save.runs ? 'Chơi tiếp' : 'Bắt đầu'; $('tKeys').textContent = touchSeen ? 'Xoay ngang máy để chơi.' : 'A/D: né · Space: nhảy · P: tạm dừng · M: tắt tiếng'; }, update(dt) { if (pressed('Enter') || pressed('Space')) { go('play'); return; } if (state.s > LEN - 60) { state.s = state.ps = 20; cam = null; } move(dt, 0, false); } },
      play: { enter() { restart(); Sound.tone(440, 0.12, 0.1); Sound.tone(660, 0.2, 0.12, 'sine', 0.12); }, update(dt) {
        if (pressed('KeyP') || pressed('Escape')) { go('pause'); return; } if (pressed('KeyR')) { go('play'); return; }
        state.t += dt; move(dt, axis(), pressed('Space') || pressed('ArrowUp')); state.score = state.s * 10;
        for (const r of state.rocks) if (state.safe <= 0 && Math.abs(r.s - state.s) < 0.55 && Math.abs(r.n - state.n) < 0.75 && state.y < 0.42) { state.lives--; state.hurt = 1.3; state.safe = 2.4; state.v *= 0.4; Sound.burst(0.4, 0.6, 800); if (!state.lives) finish(false); break; }
        if (state.s >= LEN) finish(true);
      } },
      results: again, over: again,
    },
    draw() {
      if (!cam) follow(0); const m = state, s = between(m.ps, m.s), x = trail(-s) + between(m.pn, m.n), y = height(x, -s) + between(m.py, m.y), head = Math.atan2(trail(-s - 1) - trail(-s), 1);
      hero.root.position.set(x, y, -s); hero.root.rotation.y = -head; hero.pose(); stones.forEach((g, i) => { const r = m.rocks[i]; g.visible = !!r; if (r) { const rx = trail(-r.s) + r.n; g.position.set(rx, height(rx, -r.s) - 0.08, -r.s); g.rotation.y = r.turn; g.scale.set(0.5, 0.55, 0.6); } });
      const c = cam, p = cam.prev, b = k => between(p[k], c[k]); camera.position.set(b('x'), Math.max(b('y'), height(b('x'), b('z')) + 0.5), b('z')); lens(tune.fov); camera.lookAt(b('lx'), b('ly'), b('lz')); camera.updateMatrixWorld(); sharp(v.set(x, y + 0.95, -s), 1.0, tune.blur * clamp(m.v / 9, 0, 1)); Kit.shade(sun, v.set(x, y, -s - 8));
    },
    hud() { text($('main').firstElementChild, num(state.score)); text($('sub'), num(Math.max(0, LEN - state.s)) + ' m nữa'); text($('clock').firstElementChild, fmt(state.t)); text($('right').firstElementChild, String(state.lives)); const h = lesson(); $('hint').hidden = !h; text($('hint'), h); },
    figures() { const x = trail(-20), y = height(x, -20); hero.root.position.set(x - 0.9, y, -20); hero.root.rotation.y = Math.PI - 0.5; hero.pose(); const g = stones[0]; g.visible = true; g.position.set(x + 0.9, height(x + 0.9, -20) - 0.05, -20); g.scale.set(0.5, 0.55, 0.6); camera.position.set(x, y + 1.4, -15.6); lens(45); camera.lookAt(x, y + 0.85, -20); Kit.shade(sun, v.set(x, y, -20)); return [['Bạn', hero.root], ['Tảng đá', g]]; },
  });
}
