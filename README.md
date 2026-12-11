# Obriot Consulting — site vitrine

Site de Marion Obriot, coach agile à Toulouse : https://www.obriotconsulting.fr

Site statique en HTML et CSS, sans framework ni dépendance. Publié sur GitHub Pages à chaque modification de la branche `main` (voir `.github/workflows/deploy.yml`).

## Modifier le site

- Texte d'une page : `src/pages/<page>.html` (le commentaire en tête contient le titre d'onglet et la description pour Google).
- En-tête, pied de page, balises communes : `src/partials/`.
- Mise en forme : `src/assets/css/style.css`.

## Construire et prévisualiser

```bash
node build.mjs
node serve.mjs
```

Puis ouvrir http://localhost:8080. Le site construit est dans `dist/` (non versionné).

## Outils (facultatifs, nécessitent `npm install --no-save playwright lighthouse`)

- `outils/images.mjs` : convertit les photos en WebP, en plusieurs largeurs.
- `outils/favicons.mjs`, `outils/image-partage.mjs` : icônes et image de partage.
- `outils/lighthouse.mjs` : audit de performance, accessibilité et référencement.

## Crédits

Photos Unsplash et Pexels (licences libres), polices Google Fonts (SIL Open Font License, voir `src/assets/fonts/LICENCES.md`), icône LinkedIn de Simple Icons (CC0).
