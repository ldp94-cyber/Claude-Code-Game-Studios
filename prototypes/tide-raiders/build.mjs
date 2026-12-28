// PROTOTYPE - NOT FOR PRODUCTION
// Bundles src/ and Three.js into one offline HTML file: index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'inline' });
// Vietnamese-capable fonts (SIL OFL 1.1), embedded so the file stays offline.
const RANGE = { vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB', latin: 'U+0000-00FF,U+2000-206F' };
const fonts = [['TR Head', 'oswald', 600, '400 700'], ['TR Body', 'roboto-condensed', 400, 400], ['TR Body', 'roboto-condensed', 700, 700]].flatMap(([name, pkg, w, as]) => Object.entries(RANGE).map(([set, range]) => `@font-face{font-family:"${name}";font-weight:${as};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-${set}-${w}-normal.woff2`, 'base64')}) format("woff2");unicode-range:${range}}`)).join('\n');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync('index.html', readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => '/* Oswald and Roboto Condensed, SIL Open Font License 1.1 */\n' + fonts).replace('/*BUNDLE*/', () => js));
console.log('index.html', (readFileSync('index.html').length / 1024).toFixed(0), 'KB');
