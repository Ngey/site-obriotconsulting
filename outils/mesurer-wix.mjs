// Relève la mise en page d'une page Wix (ordinateur, 1440 px) : position et taille des blocs,
// couleurs de fond, opacité des images. Sert à reproduire fidèlement chaque gabarit.
//
// Lancement : node outils/mesurer-wix.mjs coaching-agile > mesures.txt
// (les ordonnées sont comptées depuis le haut de la page, en-tête Wix compris)

import { chromium } from 'playwright';

const slug = process.argv[2] || '';
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`https://marionobriot.wixsite.com/obriotconsulting/${slug}`, { waitUntil: 'load' });
await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
await page.addStyleTag({ content: '#WIX_ADS, [id^="WIX_ADS"] { display: none !important; }' });
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 200)); }
  scrollTo(0, 0);
});
await page.waitForTimeout(1000);

const lignes = await page.evaluate(() => {
  const haut = document.querySelector('header').getBoundingClientRect().top + scrollY;
  const boite = (el) => { const r = el.getBoundingClientRect(); return [r.x, r.y + scrollY - haut, r.width, r.height].map(Math.round); };
  const sortie = []; const vu = new Set();
  document.querySelectorAll('main section, main [data-testid="columns"] > div, main [data-testid="richTextElement"], main a, main img, main wow-image, [data-testid="colorUnderlay"], main hr, footer').forEach((el) => {
    const b = boite(el); if (!b[2] || !b[3]) return;
    const cs = getComputedStyle(el);
    const texte = el.matches('[data-testid="richTextElement"], a') ? el.innerText.trim().replace(/\s+/g, ' ').slice(0, 50) : '';
    const cle = el.tagName + b.join() + texte; if (vu.has(cle)) return; vu.add(cle);
    const extra = [
      cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? `fond=${cs.backgroundColor}` : '',
      cs.opacity !== '1' ? `opacité=${cs.opacity}` : '',
      el.tagName === 'A' ? `lien=${(el.getAttribute('href') || '').replace(/^https:\/\/marionobriot\.wixsite\.com\/obriotconsulting/, '')}` : '',
      el.tagName === 'IMG' ? `src=${(el.currentSrc || '').split('/').slice(4, 5).join('')}` : '',
      el.matches('[data-testid="richTextElement"]') ? `police=${getComputedStyle(el.querySelector('p, h1, h2, h3, li') || el).fontSize}` : '',
    ].filter(Boolean).join(' ');
    sortie.push(`${el.tagName.toLowerCase().padEnd(10)} ${String(b).padEnd(22)} ${texte.padEnd(50)} ${extra}`);
  });
  return sortie;
});
console.log(lignes.join('\n'));
await browser.close();
