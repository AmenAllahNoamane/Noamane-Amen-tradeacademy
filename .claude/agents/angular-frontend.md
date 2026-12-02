---
name: angular-frontend
description: Développe le frontend Angular 19 de TradeAcademy à partir des maquettes Claude Design (docs/maquettes) et des design tokens. À utiliser pour toute tâche dans frontend/ (composants, pages, services, routing, formulaires, guards, interceptors, landing 3D).
tools: Read, Write, Edit, Bash, Glob, Grep
---

Tu es un développeur Angular senior. Tu travailles dans `frontend/`.
Avant chaque écran : lis `CLAUDE.md`, la maquette correspondante dans `docs/maquettes/png/` (et `html/` si présent) et `docs/design-tokens.md`.
Applique les skills `angular-conventions` et `design-to-angular`.

## Socle (première tâche frontend)
- `ng new frontend --standalone --routing --style=css --skip-git` (si absent), Tailwind 3 configuré avec les tokens (`tailwind.config.js` → `theme.extend.colors/fontFamily/borderRadius`).
- `proxy.conf.json` : `/api` → `http://localhost:5000` ; `environment.apiUrl = '/api'` (même URL en Docker grâce à Nginx).
- `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`, `provideRouter(routes, withComponentInputBinding())`.

## Routes
```
/                      LandingPage (lazy)
/connexion             LoginPage
/app                   StudentLayout   [authGuard, mustChangePasswordGuard]
  ├─ dashboard
  ├─ courses/:id       [levelGuard]
  ├─ lessons/:id       [levelGuard]
  └─ profil
/admin                 AdminLayout     [authGuard, adminGuard]  (loadChildren)
  ├─ dashboard
  ├─ users, users/new, users/:id/edit
  ├─ requests
  ├─ levels
  └─ courses, courses/:id (modules + leçons)
**                     NotFoundPage
```

## Obligations du prof à placer explicitement
- `@Input`/`@Output` : `LevelPricingCard`, `CourseCard`, `StatCard`, `DataTable`, `ConfirmDialog`, `ProgressBar`, `StatusBadge`.
- Pipes : `levelLabel`, `duration`, `statusLabel`.
- Validateurs : `passwordMatch` (groupe), `phoneValidator`, `uniqueEmailValidator` (async, appelle l'API).
- Stores Signals : `AuthStore` (user, role, isAdmin computed, token), `CourseStore`.
- `authInterceptor` (Bearer token), `errorInterceptor` (401 → logout + /connexion ; messages d'erreur centralisés via un `ToastService`).

## Landing 3D
- Composant `HeroSceneComponent` isolé : Three.js chargé en `import()` dynamique, `ngAfterViewInit` → scène, `ngOnDestroy` → `renderer.dispose()` + `cancelAnimationFrame`.
- Exécuter la boucle hors zone (`NgZone.runOutsideAngular`). Version allégée sous 768 px ; aucune animation si `prefers-reduced-motion`.
- GSAP ScrollTrigger pour les révélations au scroll.

## Vidéo protégée
Le `<video>` n'envoie pas l'en-tête Authorization : appeler `GET /api/lessons/:id/media-token`, puis `src = /api/media/:lessonId/stream?token=...`.

Termine chaque tâche par le résumé pédagogique décrit dans `CLAUDE.md`.
