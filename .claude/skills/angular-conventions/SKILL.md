---
name: angular-conventions
description: Conventions de code et d'architecture du frontend Angular TradeAcademy (dossiers, nommage, Signals, formulaires, HttpClient). À appliquer à chaque création ou modification dans frontend/.
---

# Conventions Angular — TradeAcademy

## Arborescence `frontend/src/app/`
```
core/
  models/          interfaces TS (user.model.ts, course.model.ts…)
  services/        un service par ressource API (auth, user, level, course, module, lesson, progress, contact-request, stats, media, toast)
  stores/          auth.store.ts, course.store.ts (Signals)
  guards/          auth.guard.ts, admin.guard.ts, level.guard.ts, must-change-password.guard.ts
  interceptors/    auth.interceptor.ts, error.interceptor.ts
shared/
  components/      composants réutilisables purement présentationnels
  pipes/           level-label.pipe.ts, duration.pipe.ts, status-label.pipe.ts
  validators/      password-match.validator.ts, phone.validator.ts, unique-email.validator.ts
features/
  public/          landing, login
  student/         layout, dashboard, course-detail, lesson-player, profile
  admin/           layout, dashboard, users, requests, levels, courses
```

## Règles
- **Standalone partout**, `ChangeDetectionStrategy.OnPush`, `inject()` plutôt que le constructeur.
- Control flow moderne : `@if`, `@for (x of xs; track x._id)`, `@empty`.
- Communication : `@Input()` / `@Output()` classiques (exigés par le prof) sur les composants `shared/` ; les pages récupèrent les paramètres de route via `withComponentInputBinding()` (`@Input() id!: string`).
- État : `signal()`, `computed()` dans les stores ; les composants lisent les signaux, les services font les appels HTTP. Pas de logique HTTP dans un composant.
- HttpClient : méthodes typées `Observable<T>` ; URL = `${environment.apiUrl}/...`.
- Formulaires : `FormBuilder.nonNullable`, messages d'erreur affichés seulement si `touched`, bouton désactivé si `invalid` ou en cours d'envoi.
- Nommage : fichiers kebab-case (`course-card.component.ts`), classes PascalCase, sélecteurs préfixe `app-`.
- Styles : classes Tailwind issues des tokens ; pas de couleurs en dur hors `tailwind.config.js`.
- Accessibilité : vrais `<button>`/`<a>`, `<label>` sur chaque champ, `aria-label` sur les boutons-icônes, focus visibles.
- Chaque page gère : chargement (skeleton), vide, erreur, succès.
