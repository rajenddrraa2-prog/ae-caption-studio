import fs from 'node:fs/promises';
import path from 'node:path';
import { FONT_FILES } from '../src/fonts.mjs';

const DIST = path.resolve('./docs');
await fs.rm(DIST, { recursive: true, force: true });
await fs.mkdir(path.join(DIST, 'public'), { recursive: true });
await fs.mkdir(path.join(DIST, 'fonts'), { recursive: true });

// Copy public assets
const publicFiles = await fs.readdir(path.resolve('./public'));
for (const f of publicFiles) {
  await fs.copyFile(path.resolve('./public', f), path.join(DIST, 'public', f));
}

// Copy index.html to root and rewrite absolute paths to relative ./ paths for subpath Pages hosting
let indexHtml = await fs.readFile(path.resolve('./public/index.html'), 'utf8');
indexHtml = indexHtml
  .replace('href="/fonts.css"', 'href="./fonts.css"')
  .replace('href="/public/styles.css"', 'href="./public/styles.css"')
  .replace('src="/public/app.js"', 'src="./public/app.js"');
await fs.writeFile(path.join(DIST, 'index.html'), indexHtml, 'utf8');

// Fix import path inside public/app.js for subpath Pages hosting
let appJs = await fs.readFile(path.join(DIST, 'public/app.js'), 'utf8');
appJs = appJs.replace("from '/public/caption-engine.js'", "from './caption-engine.js'");
await fs.writeFile(path.join(DIST, 'public/app.js'), appJs, 'utf8');

// Copy sample captions if present
try {
  await fs.copyFile(path.resolve('./captions-final.json'), path.join(DIST, 'captions-final.json'));
} catch {
  await fs.writeFile(path.join(DIST, 'captions-final.json'), '[]', 'utf8');
}

// Copy woff2 fonts and generate relative fonts.css
for (const [key, srcPath] of Object.entries(FONT_FILES)) {
  await fs.copyFile(srcPath, path.join(DIST, 'fonts', `${key}.woff2`));
}

const fontsCss = `
@font-face { font-family: 'Montserrat'; font-weight: 900; font-style: normal; src: url('./fonts/montserrat-900-normal.woff2') format('woff2'); }
@font-face { font-family: 'Montserrat'; font-weight: 900; font-style: italic; src: url('./fonts/montserrat-900-italic.woff2') format('woff2'); }
@font-face { font-family: 'Anton'; font-weight: 400; font-style: normal; src: url('./fonts/anton-400-normal.woff2') format('woff2'); }
@font-face { font-family: 'Bebas Neue'; font-weight: 400; font-style: normal; src: url('./fonts/bebas-400-normal.woff2') format('woff2'); }
@font-face { font-family: 'Poppins'; font-weight: 800; font-style: normal; src: url('./fonts/poppins-800-normal.woff2') format('woff2'); }
@font-face { font-family: 'Poppins'; font-weight: 900; font-style: normal; src: url('./fonts/poppins-900-normal.woff2') format('woff2'); }
@font-face { font-family: 'Poppins'; font-weight: 900; font-style: italic; src: url('./fonts/poppins-900-italic.woff2') format('woff2'); }
`;
await fs.writeFile(path.join(DIST, 'fonts.css'), fontsCss, 'utf8');
console.log('Built static GitHub Pages bundle at ./docs');
