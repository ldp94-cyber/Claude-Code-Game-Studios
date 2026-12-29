// shot.js <game folder> <out.jpg> [WxH] ["js; run in the page"] : one full-quality still of the game at a
// chosen moment, where a check's own shot is cheap. The script drives window.game: "go('play'); game.step(120, false)".
// Prints what the frame cost. Run with NODE_PATH="$(npm root -g)".
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
(async () => {
  const [dir, out, size = '915x412', js = ''] = process.argv.slice(2), [width, height] = size.split('x').map(Number); if (!out) throw new Error('usage: shot.js <game folder> <out.jpg> [WxH] ["js"]');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: 1 }); p.setDefaultTimeout(80000);
  p.on('console', m => { if (m.type() === 'error') console.log('console\t' + m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('error\t' + e.stack.slice(0, 500)));
  await p.goto(pathToFileURL(path.resolve(dir, 'index.html')).href + '?manual=1&seed=7'); await p.waitForFunction(() => window.game && game.info.ready);
  const i = await p.evaluate(s => { (0, eval)(s); game.draw(); return game.info; }, js); await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log(`frame\t${i.tris} triangles\t${i.calls} draw calls`); await b.close();
})().catch(e => { console.log('failed\t' + e.message.slice(0, 500)); process.exit(1); });
