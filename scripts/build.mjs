// Build src/ into dist/ for publishing (GitHub Pages).
//   - all <script> files, in index.html order, joined and minified into one assets/app.<hash>.js
//   - the stylesheet minified into assets/app.<hash>.css
//   - fonts copied as they are
// File names carry a content hash, so a browser never mixes old and new files after a deploy.
// src/ itself stays runnable without a build (open src/index.html).
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { transform } from 'esbuild';

const SRC = 'src', OUT = 'dist';
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

const html = await readFile(`${SRC}/index.html`, 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
if (!scripts.length || styles.length !== 1) throw new Error('index.html: expected script tags and one stylesheet');

// Classic scripts share the page's global scope, so joining them in order behaves the same.
const joined = (await Promise.all(scripts.map((s) => readFile(`${SRC}/${s}`, 'utf8')))).join(';\n');
const js = (await transform(joined, { loader: 'js', minify: true, legalComments: 'none' })).code;
const cssSrc = await readFile(`${SRC}/${styles[0]}`, 'utf8');
const css = (await transform(cssSrc, { loader: 'css', minify: true })).code; // url(../fonts/…) stays valid from assets/

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/assets`, { recursive: true });
const jsName = `assets/app.${hash(js)}.js`, cssName = `assets/app.${hash(css)}.css`;
await writeFile(`${OUT}/${jsName}`, js);
await writeFile(`${OUT}/${cssName}`, css);
await cp(`${SRC}/fonts`, `${OUT}/fonts`, { recursive: true });

let page = html
  .replace(/<link rel="stylesheet" href="[^"]+">/, `<link rel="stylesheet" href="${cssName}">`)
  .replace(/\s*<script src="[^"]+"><\/script>/g, '')
  .replace('</body>', `<script src="${jsName}"></script>\n</body>`)
  .replace(/>\s+</g, '><')
  .trim();
await writeFile(`${OUT}/index.html`, page + '\n');

const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';
console.log(`dist/ built: ${scripts.length} scripts → ${jsName} (${kb(joined)} → ${kb(js)}), ${cssName} (${kb(cssSrc)} → ${kb(css)})`);
