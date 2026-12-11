// Génère l'image de partage (réseaux sociaux) : src/assets/img/partage.png, 1200 × 630.
// Logo + nom + accroche, aux couleurs et polices du site. À relancer si le logo ou l'accroche change.
//
// Prérequis : npm install --no-save playwright (utilise Google Chrome s'il est installé)
// Lancement : node outils/image-partage.mjs

import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const ACCROCHE = 'Coaching Agile · Formations · Toulouse';

const b64 = async (f) => (await readFile(f)).toString('base64');
const logo = await b64('src/assets/img/logo.svg');
const jost = await b64('src/assets/fonts/jost-350.woff2');
const figtree = await b64('src/assets/fonts/figtree-300.woff2');
const pinyon = await b64('src/assets/fonts/pinyon-script-400.woff2');

const html = `<!doctype html><html><head><style>
@font-face { font-family: Jost; font-weight: 350; src: url(data:font/woff2;base64,${jost}); }
@font-face { font-family: Figtree; font-weight: 300; src: url(data:font/woff2;base64,${figtree}); }
@font-face { font-family: Pinyon; src: url(data:font/woff2;base64,${pinyon}); }
html, body { margin: 0; }
.carte { width: 1200px; height: 630px; box-sizing: border-box; display: flex; align-items: center; gap: 64px;
  padding: 0 96px; background: #3A3B3F; color: #fff; }
img { width: 248px; height: 271px; flex: none; }
h1 { margin: 0; font: 350 72px/1.1 Jost, sans-serif; letter-spacing: 1px; }
.script { margin: 14px 0 0; font: 400 46px/1.2 Pinyon, cursive; }
.trait { width: 96px; height: 3px; margin: 30px 0 26px; background: #8ED3C1; }
.accroche { margin: 0; font: 300 30px/1.3 Figtree, sans-serif; }
</style></head><body><div class="carte">
<img src="data:image/svg+xml;base64,${logo}" alt="">
<div><h1>OBRIOT<br>CONSULTING</h1><p class="script">Working Together</p><div class="trait"></div><p class="accroche">${ACCROCHE}</p></div>
</div></body></html>`;

const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'src/assets/img/partage.png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log('Image de partage écrite : src/assets/img/partage.png');
