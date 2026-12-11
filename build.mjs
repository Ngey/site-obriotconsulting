// Construit le site dans dist/ à partir de src/, sans aucune dépendance.
//
//   src/partials/head.html, header.html, footer.html : parties communes à toutes les pages
//   src/pages/<slug>.html : contenu de chaque page (index.html pour l'accueil), précédé d'un
//     commentaire d'en-tête « clé: valeur » : title, description, menu (accueil, references,
//     formations, projets, aucun), et en option fil (nom court dans le fil d'Ariane) et
//     index: non (page exclue des moteurs de recherche et du plan du site)
//   src/donnees-structurees.json : données JSON-LD de l'accueil (ProfessionalService + Person)
//   src/assets/ : polices, CSS, JS et images, copiés dans dist/assets/
//   src/racine/ : fichiers copiés tels quels à la racine de dist/ (favicon.ico…)
//
// Produit aussi dist/sitemap.xml, robots.txt, CNAME et .nojekyll, et signale les problèmes
// de référencement (titre trop long, H1 absent ou en double, texte « À COMPLÉTER »…).
//
// Lancement : node build.mjs

import { readFile, writeFile, readdir, rm, mkdir, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const SITE = 'https://www.obriotconsulting.fr';
const DOMAINE = 'www.obriotconsulting.fr';
const SRC = 'src';
const DIST = 'dist';

const echapper = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Lit le commentaire d'en-tête d'une page : <!-- clé: valeur ... -->
function lireEntete(source, fichier) {
  const m = source.match(/^\s*<!--([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${fichier} : commentaire d'en-tête manquant (title, description, menu)`);
  const meta = {};
  for (const ligne of m[1].split('\n')) {
    const i = ligne.indexOf(':');
    if (i > 0) meta[ligne.slice(0, i).trim()] = ligne.slice(i + 1).trim();
  }
  for (const cle of ['title', 'description', 'menu']) {
    if (!meta[cle]) throw new Error(`${fichier} : « ${cle} » manquant dans le commentaire d'en-tête`);
  }
  return { meta, contenu: source.slice(m[0].length) };
}

const remplir = (gabarit, valeurs) => gabarit.replace(/\{\{(\w+)\}\}/g, (_, cle) => {
  if (!(cle in valeurs)) throw new Error(`Variable inconnue : {{${cle}}}`);
  return valeurs[cle];
});

// Rubriques du menu, pour le fil d'Ariane
const RUBRIQUES = {
  references: { nom: 'Références', url: '/coaching-agile' },
  formations: { nom: 'Formations', url: '/formations' },
  projets: { nom: 'Autres projets', url: '/gestion-de-projet' },
};

const texteSeul = (html) => html.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const jsonld = (donnees) => `<script type="application/ld+json">\n${JSON.stringify(donnees, null, 2).replace(/</g, '\\u003c')}\n</script>`;

function filAriane(meta, url, h1) {
  const elements = [{ nom: 'Accueil', url: '/' }];
  const rubrique = RUBRIQUES[meta.menu];
  if (rubrique && rubrique.url !== url) elements.push(rubrique);
  elements.push({ nom: meta.fil || h1, url });
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: elements.map((e, i) => ({
      '@type': 'ListItem', position: i + 1, name: e.nom, item: `${SITE}${e.url === '/' ? '/' : e.url}`,
    })),
  };
}

// Contrôles de référencement : affichés à chaque construction, sans bloquer.
const alertes = [];
function controler(fichier, meta, contenu) {
  const h1 = contenu.match(/<h1[\s>]/g) || [];
  if (h1.length !== 1) alertes.push(`${fichier} : ${h1.length} titre(s) H1 (il en faut exactement 1)`);
  if (meta.title.length > 60) alertes.push(`${fichier} : titre de ${meta.title.length} caractères (> 60) : « ${meta.title} »`);
  if (meta.description.length > 155) alertes.push(`${fichier} : description de ${meta.description.length} caractères (> 155)`);
  if (/À COMPLÉTER/.test(contenu)) alertes.push(`${fichier} : contient encore « À COMPLÉTER »`);
  if (/photo-a-choisir/.test(contenu)) alertes.push(`${fichier} : photo à choisir`);
  for (const img of contenu.match(/<img\b[^>]*>/g) || []) {
    if (!/\salt="/.test(img)) alertes.push(`${fichier} : image sans attribut alt`);
  }
}

// Menu : la rubrique de la page en noir, et aria-current sur le lien de la page elle-même.
function marquerMenu(entete, menu, url) {
  return entete
    .replace(`class="menu__lien" data-menu="${menu}"`, `class="menu__lien actif" data-menu="${menu}"`)
    .replace(new RegExp(`(<a(?: class="menu__lien[^"]*" data-menu="\\w+")? href="${url}")>`), '$1 aria-current="page">');
}

// Photos : <img src="photo:<nom>" sizes="…"> devient src + srcset + width/height, d'après
// src/photos.json (produit par outils/images.mjs).
const photos = existsSync(path.join(SRC, 'photos.json'))
  ? JSON.parse(await readFile(path.join(SRC, 'photos.json'), 'utf8'))
  : {};

function developperPhotos(html, fichier) {
  return html.replace(/<img\b([^>]*?)\ssrc="photo:([\w-]+)"([^>]*)>/g, (_, avant, nom, apres) => {
    const p = photos[nom];
    if (!p) throw new Error(`${fichier} : photo inconnue « ${nom} » (à ajouter dans outils/images.mjs)`);
    const attributs = avant + apres;
    if (!/\ssizes="/.test(attributs)) throw new Error(`${fichier} : attribut sizes manquant pour la photo « ${nom} »`);
    const url = (l) => `/assets/img/photos/${nom}-${l}.webp`;
    const parDefaut = p.largeurs.find((l) => l >= 800) || p.largeur;
    const srcset = p.largeurs.map((l) => `${url(l)} ${l}w`).join(', ');
    const dimensions = /\swidth="/.test(attributs) ? '' : ` width="${p.largeur}" height="${p.hauteur}"`;
    return `<img${avant} src="${url(parDefaut)}" srcset="${srcset}"${dimensions}${apres}>`;
  });
}

const donneesAccueil = JSON.parse(await readFile(path.join(SRC, 'donnees-structurees.json'), 'utf8'));

const [head, header, footer] = await Promise.all(
  ['head', 'header', 'footer'].map((p) => readFile(path.join(SRC, 'partials', `${p}.html`), 'utf8')),
);

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

const pages = (await readdir(path.join(SRC, 'pages'))).filter((f) => f.endsWith('.html')).sort();
const planDuSite = [];
for (const fichier of pages) {
  const slug = fichier === 'index.html' ? '' : fichier.replace(/\.html$/, '');
  const { meta, contenu } = lireEntete(await readFile(path.join(SRC, 'pages', fichier), 'utf8'), fichier);
  const url = `/${slug}`;
  const indexer = meta.index !== 'non';
  controler(fichier, meta, contenu);

  // Image principale (fetchpriority="high") : préchargée avant les polices pour accélérer l'affichage.
  const corps = developperPhotos(contenu, fichier);
  const principale = corps.match(/<img\b[^>]*fetchpriority="high"[^>]*>/);
  const prechargement = principale
    ? `<link rel="preload" as="image" href="${principale[0].match(/\ssrc="([^"]+)"/)[1]}" imagesrcset="${principale[0].match(/\ssrcset="([^"]+)"/)[1]}" imagesizes="${principale[0].match(/\ssizes="([^"]+)"/)[1]}" fetchpriority="high">\n`
    : '';
  const h1 = texteSeul((contenu.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]);
  const donnees = slug === '' ? donneesAccueil : indexer ? filAriane(meta, url, h1) : null;

  const html = `<!doctype html>
<html lang="fr">
<head>
${remplir(head, {
    titre: echapper(meta.title),
    description: echapper(meta.description),
    canonique: `${SITE}${url}`,
    site: SITE,
    og_type: slug === '' ? 'website' : 'article',
    robots: indexer ? '' : '<meta name="robots" content="noindex">\n',
    jsonld: donnees ? jsonld(donnees) : '',
    prechargement,
  }).trim()}
</head>
<body class="page-${slug || 'accueil'}">
${marquerMenu(header, meta.menu, url).trim()}
<main id="contenu">
${corps.trim()}
</main>
${footer.trim()}
</body>
</html>
`;
  await writeFile(path.join(DIST, fichier), html);
  if (indexer) planDuSite.push(url);
}

await cp(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });
if (existsSync(path.join(SRC, 'racine'))) {
  await cp(path.join(SRC, 'racine'), DIST, { recursive: true });
}

// Plan du site, robots.txt, domaine GitHub Pages
const aujourdhui = new Date().toISOString().slice(0, 10);
await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${planDuSite.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${aujourdhui}</lastmod></url>`).join('\n')}
</urlset>
`);
await writeFile(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(path.join(DIST, 'CNAME'), `${DOMAINE}\n`);
await writeFile(path.join(DIST, '.nojekyll'), '');

console.log(`${pages.length} page(s) générée(s) dans ${DIST}/ (${planDuSite.length} dans le plan du site)`);
if (alertes.length) {
  console.log(`\n${alertes.length} point(s) à revoir :`);
  for (const a of alertes) console.log(`  - ${a}`);
}
