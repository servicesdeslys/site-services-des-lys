# Mise en ligne

## 1. Relier Netlify au dépôt GitHub

1. Netlify, projet **servicesdeslys-carte**, menu **Project configuration** puis **Build & deploy**.
2. Section **Continuous deployment**, bouton **Link repository**.
3. Choisir **GitHub**, autoriser l'application Netlify sur le seul dépôt `servicesdeslys/site-services-des-lys`.
4. Réglages proposés : branche `main`, commande de build vide, dossier publié `public` (déjà indiqué par `netlify.toml`).
5. **Deploy**. Chaque envoi sur `main` publie le site, chaque demande de fusion donne une adresse de prévisualisation.
6. **Forms** : vérifier que les formulaires `devis` et `commande` apparaissent après le premier déploiement, et que la notification e-mail vers servicesdeslys@gmail.com est active pour les deux.

## 2. Déclarer le domaine dans Netlify

1. **Domain management**, **Add a domain**, saisir `www.servicesdeslys.fr`.
2. Accepter l'ajout de `servicesdeslys.fr` proposé par Netlify.
3. Mettre `www.servicesdeslys.fr` en **Primary domain**. Le domaine nu redirige alors vers www.

## 3. Zone DNS chez OVH

Espace client OVH, **Web Cloud**, **Noms de domaine**, `servicesdeslys.fr`, onglet **Zone DNS**.

Supprimer d'abord les enregistrements créés par défaut par OVH :
- les lignes **A** et **AAAA** dont le sous-domaine est vide ;
- les lignes **A**, **AAAA** ou **CNAME** dont le sous-domaine est `www`.

Ne pas toucher aux lignes **MX**, **TXT** et **NS**.

Ajouter :

| Type | Sous-domaine | Cible | TTL |
|---|---|---|---|
| A | (vide) | `75.2.60.5` | par défaut |
| CNAME | `www` | `servicesdeslys-carte.netlify.app.` | par défaut |

OVH ne propose pas d'enregistrement ALIAS sur le domaine nu, d'où la ligne A.

## 4. Après la propagation (de quelques minutes à 24 h)

1. Netlify, **Domain management**, **HTTPS** : attendre le certificat Let's Encrypt, ou cliquer **Verify DNS configuration**.
2. Ouvrir https://www.servicesdeslys.fr et https://servicesdeslys.fr (doit renvoyer vers www).
3. Activer dans `netlify.toml` la redirection de l'ancienne adresse netlify.app.
4. Google Search Console : déclarer `https://www.servicesdeslys.fr/sitemap.xml`.
