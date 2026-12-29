// phone-check.js <game folder> [touch|save] : the checks a phone game needs, on a pretend phone (915x412,
// touch, no network). touch: it opens, starts by a tap, every button holds its key, two fingers at once,
// it turns to portrait. save: settings survive a reload; export, wipe, import brings them back; a wrong
// code loses nothing. With neither, both run side by side. Prints pass or fail rows. It never plays
// the game. Run with NODE_PATH="$(npm root -g)".
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
const [dir, only] = process.argv.slice(2); if (!dir) { console.log('usage: phone-check.js <game folder> [touch|save]'); process.exit(2); }
const U = pathToFileURL(path.resolve(dir, 'index.html')).href; let bad = 0; const row = (ok, k, v = '') => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'fail'}\t${k}\t${typeof v === 'string' ? v : JSON.stringify(v)}`); };
async function phone() {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(), err = [], net = []; p.setDefaultTimeout(40000);
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text())); p.on('request', r => { if (!/^(file|blob|data):/.test(r.url())) net.push(r.url()); }); await ctx.setOffline(true);
  const open = async () => { await p.goto(U); await p.waitForFunction(() => window.game && game.scene === 'title' && document.getElementById('sLoad').hidden); }, click = s => p.evaluate(s => document.querySelector(s).click(), s); return { b, ctx, p, err, net, open, click };
}
async function touch() {
  const { b, ctx, p, err, net, open } = await phone(); try {
    const t = Date.now(); await open(); row(true, 'opens', `${Date.now() - t} ms`); await p.tap('#bGo'); await p.waitForFunction(() => game.scene === 'play' && game.state.t > 0.3); row(true, 'starts by a tap');
    const keys = await p.$$eval('[data-hold]', L => L.map(e => { const r = e.getBoundingClientRect(); return { key: e.dataset.hold, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, on: r.width > 0 && r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; })), c = await ctx.newCDPSession(p);
    row(keys.length > 0 && keys.every(k => k.on && Math.min(k.w, k.h) >= 48), 'buttons on screen, 48 px or more', keys.map(k => `${k.key} ${Math.round(k.w)}`).join(', '));
    const go = (type, L) => c.send('Input.dispatchTouchEvent', { type, touchPoints: L.map((k, id) => ({ x: k.x, y: k.y, id })) }), held = () => p.evaluate('[...down]');
    for (const k of keys) { await go('touchStart', [k]); const h = await held(); await go('touchEnd', []); row(h.includes(k.key), 'holds ' + k.key); }
    if (keys.length > 1) { const two = [keys[0], keys.at(-1)]; await go('touchStart', two); const h = await held(); await go('touchEnd', []); row(two.every(k => h.includes(k.key)), 'two fingers at once', h); } row(!(await held()).length, 'lets go');
    await p.evaluate("go('title')"); await p.setViewportSize({ width: 412, height: 915 }); await p.waitForTimeout(600); const over = await p.evaluate(() => [...document.querySelectorAll('#sTitle button, #sTitle h1')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).length); row(!over, 'title fits a tall screen');
    row(!err.length, 'no errors', err); row(!net.length, 'no network', net);
  } finally { await b.close(); }
}
async function saves() {
  const { b, p, err, open, click } = await phone(); try {
    const get = () => p.evaluate('JSON.stringify(save)'), type = s => p.evaluate(s => { document.getElementById('code').value = s; }, s), said = () => p.textContent('#sMsg');
    await open(); await click('[data-settings]'); await click('[data-level=thap]'); await click('[data-fps="30"]'); await p.evaluate('save.runs = 3; keep()'); await p.waitForTimeout(200); const was = await get(); await open(); row(await get() === was, 'save survives a reload');
    await click('[data-settings]'); await click('#bExport'); await p.waitForTimeout(150); const code = await p.inputValue('#code'); await click('#bImport'); await type('mã sai 123'); await click('#bImport'); await click('#bImport'); await p.waitForTimeout(150); row(/không đúng/.test(await said()) && await p.evaluate('JSON.stringify(Save.data)') === was, 'a wrong code loses nothing');
    await p.evaluate('save = blank(); keep()'); await p.waitForTimeout(200); await open(); const wiped = await get() !== was; await click('[data-settings]'); await click('#bImport'); await type(code); await click('#bImport'); const asks = /lần nữa/.test(await said()) && await get() !== was; await click('#bImport'); await p.waitForTimeout(250); row(wiped && asks && await get() === was, 'export, wipe, import brings it back'); await open(); row(await get() === was, 'the import survives a reload'); row(!err.length, 'no errors (save)', err);
  } finally { await b.close(); }
}
Promise.all([['touch', touch], ['save', saves]].filter(([n]) => !only || n === only).map(([n, f]) => f().catch(e => row(false, n + ' stopped', e.message.slice(0, 300))))).then(() => process.exit(bad ? 1 : 0));
