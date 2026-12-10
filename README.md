# Et Après ? — site d'orientation et de stages

Landing page + test d'orientation React + espace utilisateur connecté, avec une
API Node et une base JSON. Le front et le back sont séparés pour être hébergés
indépendamment : **Netlify** pour le front, **Render** pour l'API et la base.

## Architecture

| Dossier | Contenu | Hébergement |
| --- | --- | --- |
| racine | HTML/CSS/JS, images, bundles React | Netlify (`dist/`) |
| `backend/` | serveur API + `data/db.json` | Render Web Service |

Le serveur local peut aussi servir le front (pratique pour développer) : dans ce
cas tout passe par `http://localhost:3000`.

## Lancer le site en local

```bash
npm start
```

Le site est disponible sur **http://localhost:3000** :

- `/` ou `/et_apr_s_orientation_et_stages.html` : page principale (secteurs, test, stages, rendez-vous)
- `/mon-espace.html` : espace personnel (profil, candidatures, résultats, rendez-vous)

Le serveur sert les fichiers statiques **et** l'API (même origine). Laisser
`config.js` vide en local : `window.ETAPRES_API_BASE = ""`.

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm start` | Lance le backend local sur le port 3000 (front + API) |
| `npm run build` | Recompile le questionnaire React (`questionnaire.js` / `questionnaire.css`) |
| `npm run dev` | Serveur de développement Vite (uniquement pour le questionnaire) |
| `npm run preview` | Prévisualisation du build Vite |
| `node scripts/pack-frontend.mjs` | Prépare `dist/` (front seul) pour Netlify |

Après une modification de `src/Questionnaire.jsx` ou `src/questionnaire.css`,
relancer `npm run build` : les bundles à la racine sont générés par Vite.

## Typographie

- **Textes** : Zain Regular (`fonts/Zain-Regular.ttf`), appliquée au `body`.
- **Titres** : Caveat Brush (`fonts/CaveatBrush-Regular.ttf`), appliquée aux
  `h1`/`h2`/`h3`, à `.font-display` et à `.font-zain`.
- Les deux polices sont auto-hébergées et déclarées dans `fonts.css` : aucun
  appel à Google Fonts n'est nécessaire. Le build Netlify copie `fonts.css` et
  le dossier `fonts/` dans `dist/`.

## Données et comptes

- Toutes les données métier vivent dans `backend/data/db.json` : questions du
  test, offres de stage, utilisateurs, sessions, candidatures et résultats.
- Les mots de passe sont hachés (`crypto.scryptSync` + sel) et ne sont jamais
  renvoyés au navigateur.
- La session (jeton + profil public) est conservée dans le `localStorage` du
  navigateur ; le jeton expire au bout de 7 jours.
- `backend/`, `data/` et les sources ne sont pas accessibles via le serveur HTTP.
- La variable `DB_PATH` permet de pointer la base ailleurs (disque persistant
  Render, par exemple `/var/data/db.json`). Au premier démarrage, la base seed
  est copiée automatiquement vers ce chemin.

### Réinitialiser la base

Pour repartir de zéro (comptes, candidatures et résultats supprimés, questions
et stages conservés) :

```bash
node -e "const fs=require('fs');const p='backend/data/db.json';const db=JSON.parse(fs.readFileSync(p,'utf8'));db.users=[];db.sessions=[];db.applications=[];db.quizSessions=[];db.meta={...(db.meta||{}),updatedAt:new Date().toISOString()};fs.writeFileSync(p,JSON.stringify(db,null,2));console.log('Base réinitialisée');"
```

Arrêter puis relancer `npm start` après la réinitialisation.

## Rendez-vous conseiller

- Cinq conseillers sont proposés avec un prénom, un rôle et une courte
  description : Océane, Lilou, Iliana, Alex et Jessy.
- `GET /api/counselors` renvoie la liste publique.
- `POST /api/me/appointment` attend `{ "counselorId": "oceane" }` et enregistre
  le choix dans le profil : `appointmentRequested` (booléen),
  `appointmentCounselor` et `appointmentRequestedAt`.
- Une seule demande est possible : la suivante renvoie `409`.
- La page d'accueil présente les conseillers et renvoie vers
  `mon-espace.html#rendez-vous` (connexion demandée si nécessaire).
- Après la demande, l'espace affiche le conseiller choisi et le message de
  confirmation ; le bouton du bandeau redevient « Refaire le test ».

## Déploiement

### 1. API + base sur Render

1. Créer un **Web Service** relié au dépôt.
2. **Root Directory** : `backend`
3. **Build Command** : laisser vide
4. **Start Command** : `node server.js`
5. Variables d'environnement :
   - `CORS_ORIGIN` : l'URL du site Netlify, ex. `https://et-apres.netlify.app`
   - `DB_PATH` (recommandé) : `/var/data/db.json` avec un **disque persistant**
     monté sur `/var/data`. Sans disque, le système de fichiers Render est
     éphémère : les comptes et candidatures sont perdus à chaque redéploiement.
6. Noter l'URL publique, ex. `https://et-apres-api.onrender.com`.

### 2. Front sur Netlify

1. Créer un site Netlify relié au même dépôt.
2. Le fichier `netlify.toml` configure le build : il exécute
   `node scripts/pack-frontend.mjs` et publie `dist/` (front uniquement, sans le
   backend ni la base).
3. Variable d'environnement Netlify :
   - `ETAPRES_API_BASE` : l'URL Render, ex. `https://et-apres-api.onrender.com`
   Le script génère `dist/config.js` avec cette valeur.
4. Déployer. Le front appelle alors l'API Render directement (CORS autorisé via
   `CORS_ORIGIN`).

Ordre conseillé : déployer d'abord Render, puis renseigner `ETAPRES_API_BASE`
sur Netlify et déployer le front.

## API

| Méthode | Route | Accès |
| --- | --- | --- |
| GET | `/api/health` | public |
| GET | `/api/questions` | public |
| GET | `/api/stages` | public |
| GET | `/api/counselors` | public |
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| POST | `/api/auth/logout` | connecté |
| GET / PATCH | `/api/me` | connecté |
| POST | `/api/me/quiz-sessions` | connecté |
| POST | `/api/applications` | connecté |
| POST | `/api/me/appointment` | connecté |

## Structure utile

| Fichier | Contenu |
| --- | --- |
| `backend/server.js` | API HTTP, CORS, persistance JSON |
| `backend/data/db.json` | Base de données locale / seed |
| `backend/package.json` | Démarrage Render (`node server.js`) |
| `auth-client.js` | Client partagé : session, appels API, connexion/inscription |
| `config.js` | URL de l'API (vide en local, générée sur Netlify) |
| `fonts.css` + `fonts/` | Polices locales : Zain (textes) et Caveat Brush (titres) |
| `et_apr_s_orientation_et_stages.html` | Page principale (secteurs, quiz, stages, rendez-vous) |
| `mon-espace.html` | Espace utilisateur (profil, dates de stage, candidatures, résultats, rendez-vous) |
| `src/Questionnaire.jsx` | Test d'orientation React (8 questions) |
| `src/questionnaire.css` | Styles du questionnaire |
| `scripts/pack-frontend.mjs` | Prépare `dist/` pour Netlify |
| `netlify.toml` | Configuration du build Netlify |
