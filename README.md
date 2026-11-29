# Site Services des Lys

Site vitrine et configurateur de buffet de Services des Lys, traiteur à Saint-Dizier.

- `public/` : le site publié par Netlify (pages statiques, sans étape de compilation)
  - `index.html` accueil, `carte/` la carte, `commander/` le configurateur
  - `assets/config.js` : adresse de l'ERP (`ERP_URL`). Vide, le configurateur lit `assets/carte-exemple.json`
- `netlify.toml` : dossier publié et en-têtes
- `docs/contrat-api-erp.md` : format des échanges avec l'ERP
- `docs/mise-en-ligne.md` : liaison Netlify et domaine OVH

Formulaire Netlify : `devis` (copie de chaque demande du configurateur, après réponse 200 de l ERP).
