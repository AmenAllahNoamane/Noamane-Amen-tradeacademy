# TradeAcademy

Plateforme web de formation au trading, développée dans le cadre d'un projet individuel Angular.
Elle réunit trois espaces :

- une **vitrine publique** (landing page avec scène 3D interactive) ;
- un **espace apprenant**, où l'on suit ses formations ;
- un **espace administrateur**, où l'on gère les comptes, les accès et les contenus.

Il n'y a **aucun paiement en ligne**. Le visiteur envoie une demande de contact, le responsable
traite l'inscription hors plateforme, puis crée le compte et attribue le niveau d'accès.

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Stack technique](#stack-technique)
3. [Architecture](#architecture)
4. [Prérequis](#prérequis)
5. [Lancement avec Docker](#lancement-avec-docker)
6. [Identifiants de démonstration](#identifiants-de-démonstration)
7. [Captures d'écran](#captures-décran)
8. [Couverture des exigences Angular](#couverture-des-exigences-angular)
9. [Organisation Git](#organisation-git)
10. [Lancement en mode développement](#lancement-en-mode-développement)
11. [Sources](#sources)

---

## Fonctionnalités

### Espace public
- **Landing page** : présentation du formateur, des trois niveaux et de leurs tarifs, fonctionnement,
  FAQ. Scène 3D interactive (Three.js) chargée en différé, animations au défilement (GSAP),
  version allégée sur mobile et respect de `prefers-reduced-motion`.
- **Formulaire de demande** : nom, e-mail, téléphone (formats +216 et +33), niveau souhaité, message.
  La demande est enregistrée en base et apparaît chez l'administrateur.
- **Connexion** avec redirection selon le rôle.

### Espace apprenant
- **Tableau de bord** : formations autorisées, leçons terminées, barres de progression,
  reprise de la dernière leçon.
- **Mes formations** : catalogue avec les formations verrouillées signalées par un cadenas.
- **Détail d'une formation** (`/courses/:id`) : modules et leçons.
- **Lecteur de leçon** (`/lessons/:id`) : vidéo MP4 en streaming, support PDF, marquage « terminée ».
- **Profil** : niveau acquis, dates de début et d'expiration, changement de mot de passe.
- **Accès cumulatif** : un apprenant de niveau 2 voit les niveaux 1 et 2. Après expiration, le compte
  reste accessible mais la lecture des contenus protégés est bloquée.

### Espace administrateur
- **Tableau de bord** : nombre d'apprenants, comptes actifs, répartition par niveau, formations,
  vidéos, dernières inscriptions et demandes, accès bientôt expirés.
- **Apprenants** : création, modification, recherche et filtres, activation ou désactivation,
  suppression logique, réinitialisation du mot de passe (mot de passe temporaire à changer à la
  connexion suivante), attribution et renouvellement des accès (6 ou 12 mois).
- **Niveaux** : modification du titre, de la description et du tarif des trois niveaux fixes.
- **Formations, modules et leçons** : CRUD complet, ordre d'affichage, publication ou masquage,
  import de vidéos (≤ 500 Mo) et de PDF (≤ 20 Mo).
- **Demandes de contact** : recherche, filtres par statut (`NEW`, `IN_PROGRESS`, `ACCEPTED`,
  `REJECTED`), changement de statut, suppression, création du compte pré-remplie depuis une demande
  acceptée.

### Sécurité
Le backend vérifie **tous** les droits : rôle, compte actif et non supprimé, inscription valide,
niveau suffisant pour le contenu demandé. Les médias sont stockés hors du dossier public et lus
via une URL signée à courte durée de vie. Les guards Angular améliorent l'expérience, mais ne
remplacent jamais ces contrôles côté serveur.

---

## Stack technique

| Couche | Technologies |
|---|---|
| Frontend | Angular 19 (composants standalone, Signals, `@if` / `@for`), Tailwind CSS 3, GSAP, Three.js, Chart.js (ng2-charts) |
| Backend | Node.js 20, Express 5 (modules ES), Mongoose |
| Base de données | MongoDB 7 |
| Sécurité | JWT (jsonwebtoken), bcryptjs, helmet, cors, express-rate-limit, validation zod |
| Médias | Multer, stockage privé, streaming HTTP Range (réponses 206) |
| Documentation API | swagger-jsdoc + swagger-ui-express sur `/swagger` |
| Tests | Jasmine + Karma (ChromeHeadless) |
| Déploiement | Docker Compose, Nginx |

---

## Architecture

L'application tourne dans **trois conteneurs** reliés par le réseau interne créé par Docker Compose.
Chaque service joint les autres par son nom (`backend`, `mongodb`).

```
                    Navigateur
                        │
          http://localhost:4200       http://localhost:5000
                        │                    │ (accès direct
                        ▼                    │  à l'API / Swagger)
 ┌───────────────────────────────────┐       │
 │ frontend  (Nginx, port 80 → 4200) │       │
 │  • fichiers Angular compilés      │       │
 │  • routes Angular → index.html    │       │
 │  • /api et /swagger relayés ──────┼───┐   │
 └───────────────────────────────────┘   │   │
                                         ▼   ▼
                    ┌───────────────────────────────────┐
                    │ backend  (Express, port 5000)     │
                    │  • API REST + Swagger             │
                    │  • seed idempotent au démarrage   │      volume
                    │  • médias privés /app/media ──────┼───▶ media_data
                    └─────────────────┬─────────────────┘
                                      │ mongodb://mongodb:27017
                                      ▼
                    ┌───────────────────────────────────┐
                    │ mongodb  (mongo:7, non exposé)    │      volume
                    │  • données de l'application ──────┼───▶ mongo_data
                    └───────────────────────────────────┘
```

Ordre de démarrage : `mongodb` doit être **sain** (il répond au ping) avant que `backend` démarre,
et `backend` doit être sain (`/api/health` répond) avant que `frontend` démarre.

### Structure du dépôt

```
├── docker-compose.yml    .env.example    README.md
├── frontend/   application Angular, Dockerfile multi-étapes (Node → Nginx), nginx.conf
├── backend/    API Express, Dockerfile, seed, médias de démonstration (seed-media/)
└── docs/       cahier des charges, maquettes, design tokens, capture Swagger
```

---

## Prérequis

- **Git**
- **Docker Desktop** (Windows / macOS) ou **Docker Engine + Docker Compose v2** (Linux) :
  la commande `docker compose version` doit répondre.
- Ports libres sur la machine : **4200** (site) et **5000** (API).

Rien d'autre n'est nécessaire pour le lancement avec Docker (ni Node.js, ni MongoDB).

---

## Lancement avec Docker

```bash
git clone https://github.com/AmenAllahNoamane/Noamane-Amen-tradeacademy.git
cd Noamane-Amen-tradeacademy

# 1. Créer le fichier de configuration à partir de l'exemple (valeurs de démonstration)
cp .env.example .env                 # Git Bash / Linux / macOS
# Copy-Item .env.example .env        # équivalent PowerShell

# 2. Construire les images et démarrer les 3 conteneurs
docker compose up --build
```

Le premier lancement prend quelques minutes (téléchargement des images, compilation Angular).
Au démarrage, le backend exécute un **seed idempotent** : niveaux, formations, leçons, comptes et
médias de démonstration ne sont créés que s'ils n'existent pas encore.

| Service | URL |
|---|---|
| **Application** | **http://localhost:4200** |
| **Documentation Swagger de l'API** | **http://localhost:5000/swagger** |
| API via le proxy Nginx | http://localhost:4200/api (ex. http://localhost:4200/api/levels) |
| API en direct | http://localhost:5000/api |

### Arrêt et réinitialisation

```bash
docker compose down        # arrête les conteneurs (données conservées dans les volumes)
docker compose down -v     # supprime AUSSI les volumes mongo_data et media_data
```

Après un `down -v`, le prochain `docker compose up` recrée toutes les données de démonstration.

---

## Identifiants de démonstration

Valeurs factices définies dans `.env.example` (à changer pour un vrai déploiement) :

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@tradeacademy.local` | `Admin123!` |
| Apprenant niveau 1 (Débutant) | `apprenant1@tradeacademy.local` | `Apprenant123!` |
| Apprenant niveau 2 (Intermédiaire) | `apprenant2@tradeacademy.local` | `Apprenant123!` |
| Apprenant niveau 3 (Avancé) | `apprenant3@tradeacademy.local` | `Apprenant123!` |

---

## Captures d'écran

### Documentation Swagger

![Documentation Swagger de l'API](docs/swagger.png)

### Écrans principaux (maquettes de référence)

Les maquettes ci-dessous ont servi de référence visuelle pour l'interface
(dossier [`docs/maquettes/png`](docs/maquettes/png)).

| Landing page | Connexion |
|---|---|
| ![Landing page](<docs/maquettes/png/S · Private Bank Platine — Desktop.png>) | ![Connexion](<docs/maquettes/png/Connexion.png>) |

| Apprenant · Tableau de bord | Apprenant · Lecteur de leçon |
|---|---|
| ![Tableau de bord apprenant](<docs/maquettes/png/Apprenant · Tableau de bord.png>) | ![Lecteur de leçon](<docs/maquettes/png/Apprenant · Lecteur de leçon.png>) |

| Admin · Tableau de bord | Admin · Apprenants |
|---|---|
| ![Tableau de bord admin](<docs/maquettes/png/Admin · Tableau de bord.png>) | ![Gestion des apprenants](<docs/maquettes/png/Admin · Apprenants.png>) |

| Admin · Formations | Admin · Demandes |
|---|---|
| ![Gestion des formations](<docs/maquettes/png/Admin · Formations.png>) | ![Demandes de contact](<docs/maquettes/png/Admin · Demandes.png>) |

---

## Couverture des exigences Angular

| Exigence | Mise en œuvre dans le projet |
|---|---|
| Composants réutilisables `@Input` / `@Output` | `shared/components/` : `CourseCardComponent`, `StatCardComponent`, `ProgressBarComponent`, `StatusBadgeComponent`, `ConfirmDialogComponent`, `FileUploadComponent`, `PasswordFieldComponent`, graphiques… ; sous-composants admin (`UserTableComponent`, `UserFiltersComponent`, `RequestTabsComponent`, `ModuleBlockComponent`, `LessonEditorComponent`…) |
| Directives `@if` / `@for` | Utilisées dans tous les templates (nouveau control flow Angular) |
| Directives personnalisées | `appCountUp` (compteurs animés), `appMagnetic` et `appTilt` (effets de survol de la landing) |
| Pipes personnalisés | `levelLabel` (1 → « Débutant »…), `duration` (secondes → « 9 min », « 1 h 05 »), `statusLabel` (`NEW` → « Nouvelle »…) |
| Services + injection de dépendances | `core/services/` : un service par ressource (`AuthService`, `UserService`, `CourseService`, `ModuleService`, `LessonService`, `ContactRequestService`, `MediaService`, `ProgressService`, `StatsService`…), injectés avec `inject()` |
| Routage avec paramètres | `/courses/:id`, `/lessons/:id`, `/admin/users/:id/edit`, `/admin/courses/:id/edit` ; routes enfants chargées à la demande (`loadChildren`) |
| Formulaires réactifs | Connexion, demande de contact, apprenant, formation, module, leçon, niveau, changement de mot de passe |
| Validateurs personnalisés | `passwordMatch` et `passwordStrength`, `phoneValidator` (+216 / +33), `uniqueEmailValidator` (asynchrone, interroge l'API), `durationValidator`, `positiveNumberValidator`, validateurs de longueur |
| HttpClient : CRUD complet | Utilisateurs, formations, modules, leçons, demandes de contact, niveaux, médias (upload avec progression), progression |
| État : services + Signals | `AuthStore` (utilisateur connecté, rôle, jeton), `CourseStore` (formations et niveau d'accès), `RequestCountsStore` (compteurs de demandes) ; `signal`, `computed`, `input()`, `output()` |
| Guards | `authGuard`, `adminGuard`, `levelGuard`, `mustChangePasswordGuard` |
| Interceptors | `authInterceptor` (ajoute le jeton JWT), `errorInterceptor` (401 → déconnexion, messages d'erreur) |
| Tests unitaires | `AuthService` (login, logout, erreur 401), `CourseCardComponent` (`@Input`, cadenas, `@Output`), pipe `levelLabel`, validateur `passwordMatch`, et autres pipes, validateurs et composants |
| Documentation Swagger | Chaque endpoint documenté (description, paramètres, corps, codes de réponse) sur `/swagger` |
| Docker | `docker compose up --build` lance les 3 services depuis un clone vierge ; Dockerfile frontend multi-étapes, `.dockerignore`, `.env.example` |

Lancer les tests unitaires :

```bash
cd frontend
npm install
npm test -- --watch=false --browsers=ChromeHeadless
```

---

## Organisation Git

- **Kanban** : chaque fonctionnalité est une *issue* GitHub, suivie dans le projet
  « Suivi du projet - TradeAcademy » (colonnes À faire → En cours → Terminé).
- **Une branche par issue** : `feature/<numéro>-<description>`, créée depuis `main`
  (ex. `feature/11-docker`, `feature/20-tests-unitaires`).
- **Commits réguliers** au format *Conventional Commits*, en français :
  `feat(admin): …`, `fix(auth): …`, `test(front): …`, `docs(readme): …`, `build(docker): …`.
- **Pull Request** pour chaque branche, avec `Closes #<numéro>` dans la description pour fermer
  l'issue automatiquement.
- **Merge sans squash** (`--merge`) pour conserver l'historique détaillé des commits.
- Aucun commit direct sur `main`, aucun secret ni fichier `.env` dans le dépôt (dépôt public).

---

## Lancement en mode développement

Utile pour modifier le code avec rechargement automatique. Prérequis supplémentaires :
**Node.js 20.19+** et une base **MongoDB 7** accessible sur `localhost:27017`
(installée localement, ou lancée avec Docker : `docker run -d --name mongo-dev -p 27017:27017 mongo:7`).

```bash
# Backend : http://localhost:5000 (Swagger : http://localhost:5000/swagger)
cd backend
cp .env.example .env          # MongoDB sur localhost ; remplacer les valeurs "change-me"
npm install
npm run seed                  # données de démonstration (idempotent)
npm run dev                   # redémarre automatiquement à chaque modification

# Frontend : http://localhost:4200 (proxy /api → http://localhost:5000)
cd frontend
npm install
npm start
```

Le fichier `frontend/proxy.conf.json` redirige les appels `/api` du serveur de développement Angular
vers le backend : le code Angular utilise la même URL relative `/api` en développement et dans Docker.

---

## Sources

### Bibliothèques utilisées

**Frontend**
- [Angular](https://angular.dev) 19 (core, router, forms, CDK) et [RxJS](https://rxjs.dev)
- [Tailwind CSS](https://tailwindcss.com) 3, [PostCSS](https://postcss.org), [Autoprefixer](https://github.com/postcss/autoprefixer)
- [Three.js](https://threejs.org) : scène 3D de la landing page
- [GSAP](https://gsap.com) : animations au défilement
- [Chart.js](https://www.chartjs.org) et [ng2-charts](https://valor-software.com/ng2-charts/) : graphiques des tableaux de bord
- [Jasmine](https://jasmine.github.io) et [Karma](https://karma-runner.github.io) : tests unitaires

**Backend**
- [Express](https://expressjs.com) 5 et [Mongoose](https://mongoosejs.com)
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- [helmet](https://helmetjs.github.io), [cors](https://github.com/expressjs/cors), [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit)
- [zod](https://zod.dev) : validation des données
- [Multer](https://github.com/expressjs/multer) : import des fichiers
- [swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc) et [swagger-ui-express](https://github.com/scottie1984/swagger-ui-express) : documentation de l'API

**Infrastructure**
- [MongoDB](https://www.mongodb.com) 7, [Node.js](https://nodejs.org) 20, [Nginx](https://nginx.org), [Docker](https://www.docker.com) et Docker Compose

### Médias de démonstration

Les médias de démonstration (`backend/seed-media/`) ont été **générés pour le projet**.
Ils ne contiennent aucune vidéo, image ou donnée réelle du client et sont placés dans le domaine
public (CC0 1.0). Détails et commandes de régénération : [`backend/seed-media/README.md`](backend/seed-media/README.md).

| Fichier | Contenu | Origine |
|---|---|---|
| `demo.mp4` | Vidéo de 15 s « Lire un graphique » avec une courbe fictive animée | Générée avec [FFmpeg](https://ffmpeg.org) à partir de sources synthétiques |
| `demo.pdf` | Fiche « Anatomie d'une bougie » | Générée par le script `generate-demo-pdf.js` du projet |
