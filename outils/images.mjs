// Génère les photos du site en WebP, en plusieurs largeurs, à partir des originaux (avec Chrome).
//
//   Liste des photos : PHOTOS ci-dessous (nom, fichier d'origine, largeurs voulues).
//   Résultat : src/assets/img/photos/<nom>-<largeur>.webp
//              src/photos.json (largeurs et dimensions), lu par build.mjs
//
// Dans une page, on écrit <img src="photo:<nom>" sizes="…" alt="…"> : build.mjs complète
// src, srcset, width et height.
//
// Prérequis : npm install --no-save playwright (utilise Google Chrome s'il est installé)
// Lancement : node outils/images.mjs

import { chromium } from 'playwright';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

const PHOTOS = [
  // Remplacements des images de la banque Wix (sources et licences : capture/images.md)
  { nom: 'equipe-post-it-vitre', source: 'capture/images/unsplash/airfocus-v89zhr0iBFY.jpg', largeurs: [600, 800, 1200, 1600, 2000, 2400] },
  { nom: 'post-it-bureau', source: 'capture/images/unsplash/ux-indonesia-ywwuOBJy60c.jpg', largeurs: [400, 600, 700, 900, 1600] },
  // Image générée par IA (Google Gemini), fournie le 14 octobre 2026 (capture/images.md)
  { nom: 'puzzle-lumineux', source: 'capture/images/ia/puzzle-lumineux.jpg', largeurs: [400, 600, 700, 900] },
  { nom: 'animateur-tableau-blanc', source: 'capture/images/unsplash/austin-distel-wD1LRb9OeEo.jpg', largeurs: [400, 600, 700, 900, 1400] },

  // Photos personnelles (capture/images/perso)
  { nom: 'avion-jardins', source: 'capture/images/perso/IMG06.jpg', largeurs: [400, 600] },
  { nom: 'helicoptere-airbus', source: 'capture/images/perso/IMG07.jpg', largeurs: [600, 800, 1000, 1400] },
  { nom: 'hublot-avion', source: 'capture/images/perso/IMG09.jpg', largeurs: [600] },
  { nom: 'statue-justice', source: 'capture/images/perso/IMG10.jpg', largeurs: [400, 600, 1000] },
  { nom: 'atelier-post-it-mur', source: 'capture/images/perso/IMG22.jpg', largeurs: [600, 800, 1000, 1600] },
  { nom: 'embleme-rolls-royce', source: 'capture/images/perso/IMG29.jpg', largeurs: [600, 800, 1000, 1600] },
  { nom: 'capitole-toulouse', source: 'capture/images/perso/IMG30.jpg', largeurs: [600, 800, 1000, 1600] },
  { nom: 'enfant-tablette', source: 'capture/images/perso/IMG31.png', largeurs: [600, 800, 1000, 1600] },
  { nom: 'aeroport-toulouse-blagnac', source: 'capture/images/perso/IMG32.jpg', largeurs: [600, 800, 1000] },
  { nom: 'dgac-batiment', source: 'capture/images/perso/IMG33.jpg', largeurs: [600, 800, 1000, 1600] },
  // Choix du 12 novembre 2026 (capture/images.md)
  { nom: 'reunion-homme-femme', source: 'capture/images/unsplash/andreea-avramescu-uQM4Vk6F_7o.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'antenne-telecom', source: 'capture/images/unsplash/affan-fadhlan-8j6ifqPS67U.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'avion-ciel-nuageux', source: 'capture/images/unsplash/philip-myrtorp-iiqpxCg2GD4.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'champ-de-ble', source: 'capture/images/unsplash/polina-rytova-1dGMs4hhcVA.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'post-it-tableau-main', source: 'capture/images/unsplash/kit-UxAyOE3i2Rw.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'airbus-a380', source: 'capture/images/unsplash/daniel-eledut-Ypg01IW0TRg.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'tubes-laboratoire', source: 'capture/images/unsplash/nathan-rimoux-QHBtGNo580Y.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'equipe-celebre-succes', source: 'capture/images/unsplash/vitaly-gariev-ljG-4b5OXIM.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'participants-formation', source: 'capture/images/unsplash/m-accelerator-zJYMJIrQYTE.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'groupe-jeunes-professionnels', source: 'capture/images/unsplash/embedsocial-1ed0Wco257o.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'deux-hommes-reunion', source: 'capture/images/unsplash/docusign-7RWBSYA9Rro.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'reunion-conseil', source: 'capture/images/unsplash/vitaly-gariev-omGSZqBXkqY.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'bureau-ordinateur-crayons', source: 'capture/images/unsplash/olya-p-T8TxcGtUW2I.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'tableau-post-it-deux-femmes', source: 'capture/images/unsplash/paymo-cD6KxGylYo4.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'formateur-equipe', source: 'capture/images/unsplash/campaign-creators-gMsnXqILjp4.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'deux-hommes-conversation', source: 'capture/images/unsplash/vitaly-gariev-f4TM45jATYU.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'reunion-bureau-ensoleille', source: 'capture/images/unsplash/sable-flow-KHpjeuaWOec.jpg', largeurs: [600, 1000, 1600, 2000] },
  { nom: 'ville-vue-aerienne', source: 'capture/images/unsplash/oj-serrano-iacKpANQHNA.jpg', largeurs: [600, 1000, 1600, 2000] },
];

const QUALITE = 0.75;
const SORTIE = 'src/assets/img/photos';

const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

await rm(SORTIE, { recursive: true, force: true });
await mkdir(SORTIE, { recursive: true });

const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage();
const manifeste = {};

for (const photo of PHOTOS) {
  const type = TYPES[path.extname(photo.source).toLowerCase()];
  const dataUri = `data:${type};base64,${(await readFile(photo.source)).toString('base64')}`;
  const { largeurOrigine, hauteurOrigine, fichiers } = await page.evaluate(async ({ dataUri, largeurs, qualite }) => {
    const blob = await (await fetch(dataUri)).blob();
    const origine = await createImageBitmap(blob);
    const fichiers = [];
    // Jamais d'agrandissement : les largeurs trop grandes sont remplacées par la largeur d'origine.
    const retenues = largeurs.filter((l) => l < origine.width);
    if (retenues.length < largeurs.length) retenues.push(origine.width);
    for (const l of retenues) {
      const h = Math.round((origine.height * l) / origine.width);
      const bitmap = await createImageBitmap(blob, { resizeWidth: l, resizeHeight: h, resizeQuality: 'high' });
      const canvas = new OffscreenCanvas(l, h);
      canvas.getContext('2d').drawImage(bitmap, 0, 0);
      const webp = await canvas.convertToBlob({ type: 'image/webp', quality: qualite });
      const octets = new Uint8Array(await webp.arrayBuffer());
      let binaire = '';
      for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
      fichiers.push({ largeur: l, hauteur: h, base64: btoa(binaire) });
    }
    return { largeurOrigine: origine.width, hauteurOrigine: origine.height, fichiers };
  }, { dataUri, largeurs: photo.largeurs, qualite: QUALITE });

  for (const f of fichiers) {
    await writeFile(path.join(SORTIE, `${photo.nom}-${f.largeur}.webp`), Buffer.from(f.base64, 'base64'));
  }
  const plusGrand = fichiers[fichiers.length - 1];
  manifeste[photo.nom] = { largeurs: fichiers.map((f) => f.largeur), largeur: plusGrand.largeur, hauteur: plusGrand.hauteur };
  const poids = fichiers.map((f) => `${f.largeur} px : ${Math.round((f.base64.length * 3) / 4 / 1024)} Ko`).join(', ');
  console.log(`✓ ${photo.nom} (original ${largeurOrigine}×${hauteurOrigine}) → ${poids}`);
}

await browser.close();
await writeFile('src/photos.json', JSON.stringify(manifeste, null, 2) + '\n');
console.log(`${Object.keys(manifeste).length} photo(s) dans ${SORTIE}, dimensions dans src/photos.json`);
