// Relève, pour chaque page de détail Wix, la zone principale, les photos et les blocs de texte
// (ordinateur, 1440 px). Ordonnées comptées depuis le haut de l'en-tête.
//
// Lancement : node outils/mesurer-details.mjs rte-airbus airbus … > mesures.txt

import { chromium } from 'playwright';

const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

for (const slug of process.argv.slice(2)) {
  await page.goto(`https://marionobriot.wixsite.com/obriotconsulting/${slug}`, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const haut = document.querySelector('header').getBoundingClientRect().top + scrollY;
    const b = (el) => { const x = el.getBoundingClientRect(); return [x.x, x.y + scrollY - haut, x.width, x.height].map(Math.round).join(','); };
    const pied = b(document.querySelector('footer'));
    const imgs = [...document.querySelectorAll('main img')].filter((i) => i.getBoundingClientRect().width > 150)
      .map((i) => { const w = i.closest('wow-image') || i; return `img ${b(w)} op=${getComputedStyle(w).opacity} ${(i.currentSrc || '').split('/')[4] || ''}`; });
    const fonds = [...document.querySelectorAll('main [data-testid="colorUnderlay"], main section, main [data-testid="columns"] > div')]
      .filter((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && e.getBoundingClientRect().width > 100)
      .map((e) => `fond ${b(e)} ${getComputedStyle(e).backgroundColor}`);
    const cadres = [...document.querySelectorAll('main div')].filter((e) => {
      const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
      return r.width > 150 && r.height > 150 && (cs.backgroundColor === 'rgb(255, 255, 255)' || cs.borderTopWidth !== '0px') && !e.querySelector('img');
    }).slice(0, 3).map((e) => `cadre ${b(e)} ${getComputedStyle(e).backgroundColor} bord=${getComputedStyle(e).borderTopWidth}`);
    const textes = [...document.querySelectorAll('main [data-testid="richTextElement"]')]
      .map((e) => { const t = e.querySelector('h1, h2, p, li'); const cs = t ? getComputedStyle(t) : null;
        return `texte ${b(e)} ${cs ? cs.textAlign + ' ' + cs.fontSize : ''} « ${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 40)} »`; });
    const liens = [...document.querySelectorAll('main a')].map((a) => `lien ${b(a)} ${getComputedStyle(a).backgroundColor} « ${a.innerText.trim().slice(0, 30)} » ${a.getAttribute('href')}`);
    return [`pied ${pied}`, ...fonds, ...cadres, ...imgs, ...textes, ...liens];
  });
  console.log(`## ${slug}\n${r.join('\n')}\n`);
}
await browser.close();
