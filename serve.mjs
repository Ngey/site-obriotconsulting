// Serveur local d'aperçu, sans dépendance, qui imite GitHub Pages :
// /coaching-agile sert coaching-agile.html, un dossier sert son index.html, sinon 404.html,
// et les fichiers texte sont compressés (gzip) comme sur GitHub Pages.
//
// Lancement : node serve.mjs [dossier] [port]   (par défaut : dist 8080)

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] || 'dist');
const PORT = Number(process.argv[3] || 8080);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

async function isFile(p) {
  try { return (await stat(p)).isFile(); } catch { return false; }
}

async function resolve(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  const base = path.join(ROOT, clean);
  if (!base.startsWith(ROOT)) return null;
  for (const candidate of [base, path.join(base, 'index.html'), base + '.html']) {
    if (await isFile(candidate)) return candidate;
  }
  return null;
}

createServer(async (req, res) => {
  // « //chemin » ferait planter new URL : on ramène les barres multiples à une seule
  const { pathname } = new URL(req.url.replace(/^\/+/, '/'), 'http://localhost');
  let file = await resolve(pathname);
  let status = 200;
  if (!file) {
    status = 404;
    file = path.join(ROOT, '404.html');
    if (!(await isFile(file))) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 : page introuvable');
    }
  }
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  let corps = await readFile(file);
  const entetes = { 'Content-Type': type, 'Cache-Control': 'no-store' };
  if (/text|javascript|json|xml|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    corps = gzipSync(corps);
    entetes['Content-Encoding'] = 'gzip';
  }
  res.writeHead(status, entetes);
  res.end(corps);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Aperçu de ${path.relative(process.cwd(), ROOT) || '.'} sur http://localhost:${PORT}`);
});
