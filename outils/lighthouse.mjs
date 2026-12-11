// Audit Lighthouse de toutes les pages (mobile et ordinateur) sur l'aperçu local.
//
// Prérequis : npm install --no-save playwright lighthouse ; aperçu lancé (node serve.mjs dist 8080)
// Lancement : node outils/lighthouse.mjs [adresse] [page1,page2…]
// Résultat : un tableau des quatre scores, et le détail dans capture/lighthouse/<page>-<mode>.json

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:8080';
const PAGES = process.argv[3]
  ? process.argv[3].split(',')
  : readdirSync('src/pages').filter((f) => f.endsWith('.html')).map((f) => (f === 'index.html' ? '' : f.replace(/\.html$/, '')));
const SORTIE = 'capture/lighthouse';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
mkdirSync(SORTIE, { recursive: true });

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const minimum = { mobile: [100, 100, 100, 100], desktop: [100, 100, 100, 100] };
console.log('page'.padEnd(40), 'mode'.padEnd(8), 'perf / access. / pratiques / SEO');

for (const slug of PAGES) {
  const nom = slug || 'accueil';
  for (const mode of ['mobile', 'desktop']) {
    const fichier = `${SORTIE}/${nom}-${mode}.json`;
    const args = [`${BASE}/${slug}`, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${fichier}`];
    if (mode === 'desktop') args.push('--preset=desktop');
    try {
      execFileSync('npx', ['--no-install', 'lighthouse', ...args], { env: { ...process.env, CHROME_PATH: CHROME }, stdio: 'ignore' });
    } catch {
      console.log(nom.padEnd(40), mode.padEnd(8), 'échec');
      continue;
    }
    const r = JSON.parse(readFileSync(fichier, 'utf8'));
    const scores = CATEGORIES.map((c) => Math.round(r.categories[c].score * 100));
    scores.forEach((s, i) => { minimum[mode][i] = Math.min(minimum[mode][i], s); });
    const lcp = r.audits['largest-contentful-paint'].displayValue;
    console.log(nom.padEnd(40), mode.padEnd(8), scores.join(' / ').padEnd(20), `LCP ${lcp}`);
  }
}
console.log(`\nMinimum mobile : ${minimum.mobile.join(' / ')} — ordinateur : ${minimum.desktop.join(' / ')}`);
