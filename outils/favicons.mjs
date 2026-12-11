// Génère les icônes du site à partir des SVG (à relancer seulement si le logo change) :
//   src/racine/favicon.ico          32 × 32, d'après src/assets/img/favicon.svg
//   src/racine/apple-touch-icon.png 180 × 180, d'après src/assets/img/logo.svg recadré au carré
//
// Prérequis : npm install --no-save playwright (utilise Google Chrome s'il est installé)
// Lancement : node outils/favicons.mjs

import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const svgEnDataUri = async (fichier, viewBox) => {
  let svg = await readFile(fichier, 'utf8');
  if (viewBox) svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`);
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
};

async function rendrePng(page, src, taille) {
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="${src}" width="${taille}" height="${taille}">`);
  await page.locator('img').evaluate((img) => img.decode());
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: taille, height: taille } });
}

// Fichier .ico contenant une seule image PNG (format accepté par tous les navigateurs actuels).
function ico(png, taille) {
  const entete = Buffer.alloc(22);
  entete.writeUInt16LE(0, 0);          // réservé
  entete.writeUInt16LE(1, 2);          // type : icône
  entete.writeUInt16LE(1, 4);          // nombre d'images
  entete.writeUInt8(taille, 6);        // largeur
  entete.writeUInt8(taille, 7);        // hauteur
  entete.writeUInt8(0, 8);             // palette
  entete.writeUInt8(0, 9);             // réservé
  entete.writeUInt16LE(1, 10);         // plans
  entete.writeUInt16LE(32, 12);        // bits par pixel
  entete.writeUInt32LE(png.length, 14);
  entete.writeUInt32LE(22, 18);        // position des données
  return Buffer.concat([entete, png]);
}

await mkdir('src/racine', { recursive: true });
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ deviceScaleFactor: 1 });

const favicon = await rendrePng(page, await svgEnDataUri('src/assets/img/favicon.svg'), 32);
await writeFile('src/racine/favicon.ico', ico(favicon, 32));

// Logo de 310 × 339 recadré en carré de 310 autour du losange (centré en y = 174,5).
const apple = await rendrePng(page, await svgEnDataUri('src/assets/img/logo.svg', '0 19.5 310 310'), 180);
await writeFile('src/racine/apple-touch-icon.png', apple);

await browser.close();
console.log('Icônes écrites dans src/racine/ : favicon.ico, apple-touch-icon.png');
