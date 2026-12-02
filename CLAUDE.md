# TradeAcademy — Projet Angular (DS individuel)

Plateforme de formation au trading : vitrine publique (landing 3D), espace apprenant, espace administrateur.
Aucun paiement en ligne : le visiteur envoie une demande, l'admin crée le compte et attribue le niveau.

**Remise : samedi 05/12/2026.** Priorité absolue au périmètre *Must* du cahier des charges.

## Documents de référence (à lire avant de coder)
- `docs/Cahier_des_charges_TradeAcademy_V1.1.pdf` — fonctionnalités F01→F09, règles métier, collections.
- `docs/maquettes/png/` (+ `docs/maquettes/html/`) — maquettes Claude Design, **source de vérité visuelle**.
- `docs/design-tokens.md` — couleurs, polices, arrondis, espacements, animations.

## Stack
| Couche | Choix |
|---|---|
| Frontend | Angular 19 (standalone, Signals, control flow `@if/@for`), Tailwind CSS 3, GSAP, Three.js |
| Backend | Node.js 20, Express (JavaScript ES modules), Mongoose |
| Base | MongoDB 7 |
| Sécurité | JWT, bcryptjs, helmet, cors, express-rate-limit, zod (validation) |
| Médias | Multer, stockage privé `/app/media` (volume `media_data`), streaming HTTP Range |
| Doc API | swagger-jsdoc + swagger-ui-express sur `/swagger` |
| Déploiement | Docker Compose : `frontend` (Nginx :4200), `backend` (:5000), `mongodb` |

## Structure du dépôt
```
├── CLAUDE.md  README.md  docker-compose.yml  .env.example  .gitignore
├── frontend/   Angular + Dockerfile + nginx.conf
├── backend/    API Express + Dockerfile + seed-media/
├── docs/       cahier des charges, maquettes, design tokens, captures Swagger
├── rapport/    rapport PDF
└── presentation/
```

## Exigences du professeur (checklist — ne jamais en perdre une)
- [ ] Composants réutilisables avec `@Input` / `@Output`
- [ ] Directives `@if` / `@for` + **au moins un pipe personnalisé** (`levelLabel`, `duration`, `statusLabel`)
- [ ] Services + injection de dépendances (logique et accès données dans les services)
- [ ] Routage avec paramètres (`/courses/:id`, `/lessons/:id`, `/admin/users/:id/edit`)
- [ ] Formulaires réactifs + **validateur personnalisé** (`passwordMatch`, `phoneValidator`, `uniqueEmailValidator`)
- [ ] HttpClient : CRUD complet (users, courses, modules, lessons, contact-requests)
- [ ] État : services + Signals (`AuthStore`, `CourseStore`)
- [ ] Tests unitaires : `AuthService` + `CourseCardComponent` (+ pipe, validateur)
- [ ] Bonus : Guards (`authGuard`, `adminGuard`, `levelGuard`, `mustChangePasswordGuard`) et Interceptors (`authInterceptor`, `errorInterceptor`)
- [ ] Swagger : **chaque** endpoint avec description, paramètres, corps, codes de réponse
- [ ] `docker compose up --build` lance tout, depuis un clone vierge
- [ ] Dockerfile frontend multi-étapes (Node → Nginx), Dockerfile backend, `.dockerignore`, `.env.example`
- [ ] README : prérequis, commande, URL (http://localhost:4200, http://localhost:5000/swagger), capture Swagger, sources

## Règles de travail
1. **L'étudiant doit pouvoir expliquer chaque ligne** (soutenance + règle anti-plagiat). Après chaque tâche, termine par un résumé : fichiers créés/modifiés, rôle de chacun, concepts Angular/Node utilisés, et 2-3 questions que le prof pourrait poser avec leur réponse.
2. Propose un plan avant toute tâche de plus de 3 fichiers.
3. Code simple et lisible > code astucieux. Pas de dépendance non listée ci-dessus sans le demander.
4. **Dépôt public** : aucun secret, aucun `.env`, aucune vraie vidéo du client. Seulement `.env.example` et `backend/seed-media/` (fichiers ≤ 2 Mo).
5. Le backend vérifie **tous** les droits (rôle, compte actif, inscription valide, niveau ≥ niveau du contenu). Angular seul ne suffit jamais.
6. Workflow Git : voir la skill `git-workflow` (une branche par issue, commits réguliers, PR avec `Closes #n`, merge sans squash).
7. Textes de l'interface en français.

## Agents disponibles (`.claude/agents/`)
- `backend-api` — API Express/Mongo, auth, CRUD, médias, Swagger, seed
- `angular-frontend` — écrans Angular à partir des maquettes
- `devops-docker` — Dockerfiles, compose, Nginx, `.env.example`
- `test-writer` — tests unitaires Angular

## Commandes utiles
```bash
# Backend (dev)
cd backend && npm install && npm run dev          # http://localhost:5000/swagger
# Frontend (dev, proxy /api → :5000)
cd frontend && npm install && npm start           # http://localhost:4200
cd frontend && npm test -- --watch=false --browsers=ChromeHeadless
# Tout en Docker
docker compose up --build
```
