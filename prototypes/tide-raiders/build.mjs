// PROTOTYPE - NOT FOR PRODUCTION
// Bundles src/ and Three.js into one offline HTML file: index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync('index.html', readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('index.html', (readFileSync('index.html').length / 1024).toFixed(0), 'KB');
