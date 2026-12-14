# Contrat entre le site et l'ERP

Le site public (www.servicesdeslys.fr) appelle deux adresses de l'ERP (erp-sdl). Aucune ne demande de connexion. L'ERP ne doit exposer ni coûts, ni marges, ni fournisseurs, ni ingrédients, ni articles.

État au 29/11/2026 : ces deux adresses n'existent pas encore dans le dépôt ERP-services-des-lys (le routeur `netlify/functions/core.mjs` exige un jeton pour tout sauf `/status`, `/setup`, `/login` et `/sensor`). Elles sont à ajouter avant la vérification du jeton.

## 1. Lire la carte

`GET /api/public/carte`

En-têtes de réponse :
- `Content-Type: application/json`
- `Access-Control-Allow-Origin: https://www.servicesdeslys.fr` (ajouter `https://servicesdeslys-carte.netlify.app` pendant la transition)
- `Cache-Control: public, max-age=300`

Corps :

```json
{
  "version": "2026-11-29T12:00:00Z",
  "devise": "EUR",
  "rubriques": [ { "id": "plats-chauds", "nom": "Plats chauds" } ],
  "plats": [
    {
      "id": "carri-poulet",
      "rubrique": "plats-chauds",
      "nom": "Carri poulet",
      "description": "Mijoté créole, riz blanc et grains.",
      "unite": "convive",
      "minimum": 10,
      "prixHT": 10.0,
      "tva": 10,
      "liaison": ["chaude"],
      "variantes": [
        {
          "id": "viande",
          "nom": "Viande",
          "multiple": false,
          "options": [
            { "id": "poulet", "nom": "Poulet", "supplementHT": 0 },
            { "id": "canard", "nom": "Canard", "supplementHT": 1.2, "detail": "facultatif" }
          ]
        }
      ]
    }
  ],
  "menus": [
    {
      "id": "creole",
      "nom": "Le menu créole",
      "description": "Accras, achard, carri poulet, gâteau de patate douce.",
      "occasions": ["entreprise", "mariage", "anniversaire", "association", "autre"],
      "lignes": [ { "plat": "menu-creole", "choix": { "entree": "achard", "plat": "carri" } } ]
    }
  ]
}
```

Règles :
- `unite` : `convive`, `piece`, `plateau` ou `planche`. Pour `convive` et `plateau`, la quantité proposée suit le nombre de convives.
- `prixHT` et `supplementHT` en euros HT, nombres décimaux. `tva` en pourcentage.
- Variante `multiple: true` : le client coche plusieurs options. Le supplément retenu est le plus élevé des options cochées.
- `menus` alimente le parcours « j'ai besoin d'aide ». `occasions` prend les valeurs `entreprise`, `mariage`, `anniversaire`, `association`, `autre`.
- Ne publier que les recettes et formules marquées « visibles sur le site » dans l'ERP.

Correspondance avec l'ERP : une recette ou formule devient un `plat`, une liste de choix (`params.listesChoix`) devient une `variante`, le prix de vente HT vient de `venteHT`. Le champ `supplementHT` par option n'existe pas encore dans l'ERP.

## 2. Envoyer une demande

`POST /api/public/demande` avec `Content-Type: application/json`.

Corps envoyé par le site :

```json
{
  "source": "site",
  "parcours": "composer",
  "menuPropose": null,
  "client": { "type": "Particulier", "societe": "", "nom": "", "telephone": "", "email": "", "recontact": "Téléphone" },
  "evenement": { "occasion": "", "date": "2026-12-12", "heure": "12:00", "duree": "2 à 4 h", "convives": 30, "enfants": 0, "groupes": "", "regimes": [], "allergies": "" },
  "logistique": { "mode": "Livraison", "adresse": { "rue": "", "cp": "", "ville": "" }, "acces": [], "accesNote": "", "equipements": [], "liaison": "froide", "installation": "Oui", "maintienChaud": "Non", "repriseMateriel": "Oui, vous le reprenez", "vaisselle": "", "personnel": "", "extras": [] },
  "panier": [ { "plat": "menu-creole", "nom": "Menu créole", "quantite": 30, "unite": "convive", "choix": { "entree": "achard", "plat": "carri" }, "prixHTUnitaire": 18.18, "tva": 10 } ],
  "estimation": { "totalHT": 545.45, "totalTTC": 600.0, "versionCarte": "2026-11-29T12:00:00Z" },
  "message": "",
  "cgvAcceptees": true,
  "honeypot": ""
}
```

Traitement attendu côté ERP :
1. Si `honeypot` n'est pas vide : répondre 201 sans rien créer.
2. Refuser (400) si `cgvAcceptees` est faux, si le panier est vide, ou si nom, téléphone, e-mail ou date manquent.
3. Limiter le débit par adresse IP (par exemple 5 demandes par heure).
4. Recalculer les prix avec les données de l'ERP. Les prix du site servent seulement d'indication.
5. Créer un devis au statut `à traiter`, avec le client, la date de livraison, les convives et les lignes.
6. Répondre `201 { "ok": true, "id": "<numéro de devis>" }`.

CORS : répondre aussi à la requête `OPTIONS` préalable (`Access-Control-Allow-Methods: POST`, `Access-Control-Allow-Headers: Content-Type`).

En parallèle, le site envoie une copie à Netlify Forms (formulaire `commande`) pour l'e-mail de notification. Si l'un des deux envois réussit, le client voit le message de confirmation.
