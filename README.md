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

## Charte graphique

| Usage | Couleur | Classe Tailwind |
| --- | --- | --- |
| Principale : boutons, liens, titres forts | bleu `#0054FF` | `brand-500` |
| Principale : accents, progression | orange `#E86B03` | `accent-500` |
| Secondaire : textes, fonds sombres | bleu nuit `#142438` | `navy-900` |
| Secondaire : fond de page | crème `#F7F5E5` | `cream` |

Les autres niveaux (`brand-50`, `sand`…) sont des nuances de ces quatre couleurs.
Seule exception : le rouge des messages d'erreur. Sur l'orange, écrire en bleu nuit :
le blanc y est trop peu contrasté. Le logo `logo-et-apres.svg` est la version
finale, extraite de la charte en vectoriel.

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

### Notification email des rendez-vous

À chaque demande de rendez-vous, le backend appelle le service **EmailLanding**
(`emailLanding/serveur.js`, hébergé séparément sur Render). Ce service envoie un
email via Brevo à **`etapresmydigitalschool@yahoo.com`** contenant le **nom**,
le **prénom** et l'**affinité** de l'utilisateur (le « Top affinité » de son
dernier test d'orientation).

Variables à définir côté **backend Render** :

| Variable | Rôle |
| --- | --- |
| `EMAIL_SERVICE_URL` | URL publique du service EmailLanding, ex. `https://formulaire-et-apres-2.onrender.com` (obligatoire pour activer l'envoi) |
| `EMAIL_REQUEST_TIMEOUT_MS` | Délai max de l'appel au service d'email (facultatif, 90000 ms par défaut : un service Render gratuit en veille met souvent 50 s ou plus à répondre) |

Variables à définir côté **service EmailLanding Render** :

| Variable | Rôle |
| --- | --- |
| `BREVO_API_KEY` | Clé API Brevo (obligatoire) |
| `SENDER_EMAIL` | Expéditeur vérifié dans Brevo |
| `DEST_EMAIL` | Destinataire (facultatif : `etapresmydigitalschool@yahoo.com` par défaut) |

Le service expose `POST /send-appointment` avec
`{ nom, prenom, affinite, email?, conseiller? }`. L'envoi est « best effort » :
si l'email échoue, le rendez-vous reste enregistré et l'erreur est loguée côté
backend.

## Pitch personnalisé

Une fois le test terminé **et** la personne connectée, le site affiche un texte
de présentation à la première personne, avec un bouton « Copier mon pitch » :

- sous les résultats du test ; sans connexion, une invitation à se connecter ;
- dans `mon-espace.html`, à partir du dernier test enregistré et du profil
  (ville, diplôme, dates de stage).

Le texte est construit par `pitch.js`, sans appel externe. Ses phrases suivent
l'ordre des questions et des options du test : si le test change, mettre à jour
`PHRASES` dans ce fichier.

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
3. L'URL de l'API est définie dans `netlify.toml` :
   `ETAPRES_API_BASE = "https://etapresserv.onrender.com"`. Une variable
   d'environnement Netlify du même nom peut la surcharger (autre backend).
   Le script génère `dist/config.js` avec cette valeur.
4. Déployer. Le front appelle alors l'API Render directement (CORS autorisé via
   `CORS_ORIGIN`, actuellement `*` sur le backend).

Ordre conseillé : déployer d'abord Render, puis déployer le front Netlify.

## Dépannage Netlify

### La racine du site renvoie 404

Netlify affiche `index.html` à l'adresse `/`. Le projet contient désormais un
`index.html` qui redirige vers `et_apr_s_orientation_et_stages.html`, et un
fichier `_redirects` fait de même côté Netlify. Vérifie que ces deux fichiers
sont bien poussés sur GitHub, puis relance un déploiement.

### Les données ne se chargent pas (stages, conseillers, connexion)

Le front Netlify doit appeler l'API Render
(`https://etapresserv.onrender.com`). Ouvre
`https://etapresweb.netlify.app/config.js` :

- si la ligne est `window.ETAPRES_API_BASE = "";`, la variable n'est pas
  configurée ;
- elle doit contenir l'URL Render, par exemple
  `window.ETAPRES_API_BASE = "https://etapresserv.onrender.com";`.

`netlify.toml` définit désormais `ETAPRES_API_BASE` par défaut. Une variable
d'environnement Netlify du même nom peut la surcharger.
Configuration à vérifier :

1. `netlify.toml` contient bien
   `ETAPRES_API_BASE = "https://etapresserv.onrender.com"`.
2. Côté Render, `CORS_ORIGIN` vaut `*` (valeur actuelle) ou
   `https://etapresweb.netlify.app`.
3. Relancer un déploiement Netlify :
   **Deploys → Trigger deploy → Clear cache and deploy site**.

Teste directement l'API Render : `https://etapresserv.onrender.com/api/health`
doit renvoyer `{ "ok": true }`.

Le backend doit être déployé depuis le dépôt `etApresServ` (ou tout dépôt
contenant `server.js`), avec **Start Command** `node server.js`. Il ne peut pas
être construit depuis `EtApresApp` puisque le dossier `backend/` y est ignoré
par `.gitignore`.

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
| `pitch.js` | Génère le pitch personnalisé à partir des réponses au test |
| `config.js` | URL de l'API (vide en local, générée sur Netlify) |
| `fonts.css` + `fonts/` | Polices locales : Zain (textes) et Caveat Brush (titres) |
| `et_apr_s_orientation_et_stages.html` | Page principale (secteurs, quiz, stages, rendez-vous) |
| `mon-espace.html` | Espace utilisateur (profil, dates de stage, candidatures, résultats, rendez-vous) |
| `src/Questionnaire.jsx` | Test d'orientation React (8 questions) |
| `src/questionnaire.css` | Styles du questionnaire |
| `scripts/pack-frontend.mjs` | Prépare `dist/` pour Netlify |
| `netlify.toml` | Configuration du build Netlify |
