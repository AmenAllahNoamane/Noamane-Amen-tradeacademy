---
name: design-to-angular
description: Méthode pour transformer une maquette Claude Design (docs/maquettes/png et html) en composants Angular + Tailwind fidèles. À utiliser chaque fois qu'on implémente un écran à partir d'une maquette.
---

# De la maquette au composant Angular

## 1. Analyser (avant d'écrire du code)
1. Ouvre la capture `docs/maquettes/png/<ecran>.png` et, si présent, le fichier `docs/maquettes/html/<ecran>.dc.html`.
2. Liste les **blocs** de l'écran (header, hero, cartes, tableau, formulaire…).
3. Repère les **répétitions** : tout bloc répété ≥ 2 fois (ici ou sur un autre écran) devient un composant `shared/` avec `@Input`/`@Output`.
4. Repère les **données** : ce qui est fictif dans la maquette vient d'un service (API) dans l'appli.
5. Présente ce découpage en 5-10 lignes avant de coder.

## 2. Correspondances
| Dans la maquette (.dc.html) | En Angular |
|---|---|
| `<sc-for list="{{items}}" as="item">` | `@for (item of items(); track item._id) { … }` |
| `<sc-if value="{{cond}}">` | `@if (cond()) { … }` |
| `{{item.title}}` | `{{ item.title }}` |
| `onClick="{{pick}}"` | `(click)="pick(item)"` |
| `renderVals()` / données en dur | service + signal (`toSignal()` ou store) |
| `state` / `setState` | `signal()` + `.set()` / `.update()` |
| `<a href="Autre.dc.html">` | `routerLink="/route"` |
| `<dc-import name="Card">` | `<app-card [x]="…" (y)="…" />` |
| styles inline (hex, px) | classes Tailwind issues de `docs/design-tokens.md` |
| faux 3D CSS du hero | `HeroSceneComponent` Three.js |

## 3. Fidélité
- Respecte couleurs, polices, tailles, espacements et arrondis des tokens ; compare visuellement avec la capture à la fin.
- Responsive : vérifie 375 px, 768 px et 1440 px.
- Les textes de démo de la maquette deviennent des données de seed backend, pas du texte en dur (sauf textes fixes de la landing).

## 4. Fin de tâche
- Liste les composants créés, leurs `@Input`/`@Output`, et l'endroit où ils sont réutilisés.
- Signale tout écart volontaire par rapport à la maquette et pourquoi.
