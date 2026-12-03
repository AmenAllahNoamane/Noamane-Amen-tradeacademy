---
name: ui-ux-premium
description: Règles de design et d'interaction pour un rendu professionnel « fintech premium » sur tout le frontend TradeAcademy (hiérarchie, typographie, espacements, micro-interactions, animations, états, responsive, accessibilité). À appliquer à chaque écran créé ou retouché, en particulier la landing.
---

# UI/UX premium — TradeAcademy

Objectif : un site qui paraît conçu par un studio, pas un template. Chaque écran doit passer la checklist finale avant la PR.

## 1. Direction visuelle
- Source de vérité : `docs/design-tokens.md` + `docs/maquettes/png/`. Aucune couleur, police ou rayon hors tokens.
- Fond sombre profond, surfaces légèrement plus claires, **une seule couleur d'accent** utilisée avec parcimonie (CTA, données haussières, focus). Le rouge/baissier sert uniquement aux données ou erreurs.
- Contraste par la **lumière** plutôt que par les bordures : surfaces étagées, lueurs douces (`box-shadow` colorée faible), dégradés radiaux discrets derrière les éléments clés.
- Texture : grain/bruit très léger sur les grands fonds (pseudo-élément, opacité ≤ 0.05).
- Interdits : dégradés arc-en-ciel, ombres grises lourdes, emoji comme icônes, cartes toutes identiques sans hiérarchie, texte centré sur de longs paragraphes.

## 2. Typographie et rythme
- Titres très grands sur la landing (clamp(), ex. `clamp(2.75rem, 6vw, 5.5rem)`), interlignage serré (1.0–1.1), lettrage légèrement négatif.
- Sur-titres en MAJUSCULES espacées (letter-spacing 0.2em, petite taille, couleur atténuée).
- Texte courant 16–18 px, interlignage 1.6, largeur de ligne 60–75 caractères max.
- Chiffres (prix, stats, progression) en `font-variant-numeric: tabular-nums`.
- Échelle d'espacement 4/8 px ; sections de landing espacées de 96–160 px en desktop.

## 3. Hiérarchie et composition
- Un seul message principal et **un CTA primaire** par section ; le secondaire est visuellement plus faible.
- Alterner les compositions (pleine largeur, 2 colonnes asymétriques, grille de cartes, bandeau) pour éviter la monotonie.
- L'offre recommandée (niveau 2) est clairement mise en avant (échelle, bordure lumineuse, badge).

## 4. Mouvement (GSAP + CSS)
- Durées : micro-interactions 150–250 ms, apparitions 500–900 ms. Easing `power3.out` / `cubic-bezier(.22,1,.36,1)` ; jamais `linear` sauf boucles.
- Apparitions au scroll avec ScrollTrigger : translation 24–40 px + opacité, **décalage (stagger) 0.06–0.1 s** dans les groupes. Une seule fois (`once: true`).
- Titres du hero : révélation ligne par ligne ou mot par mot (masque `overflow:hidden`).
- Compteurs animés pour les chiffres, barres de progression qui se remplissent à l'apparition.
- Survol des cartes : légère inclinaison 3D (≤ 6°) suivant la souris + lueur qui suit le curseur (variable CSS `--mx/--my` sur un radial-gradient).
- Boutons : effet « magnétique » léger sur le CTA principal, état pressé (scale .98), focus visible.
- Toujours nettoyer : `ScrollTrigger.getAll().forEach(t => t.kill())` / `ctx.revert()` dans `ngOnDestroy`. Exécuter GSAP hors zone (`NgZone.runOutsideAngular`).
- `prefers-reduced-motion: reduce` → aucune animation de déplacement, contenus visibles immédiatement.

## 5. États et feedback
- Chaque liste/page : squelettes de chargement (pas de spinner seul), état vide illustré avec action, état d'erreur avec « Réessayer ».
- Formulaires : validation au `blur`, message sous le champ, icône d'état, bouton en chargement pendant l'envoi, confirmation claire (toast + état succès dans le formulaire).
- Actions destructrices : `ConfirmDialog`.

## 6. Responsive
- Concevoir mobile **et** desktop : vérifier 375, 768, 1280, 1440 px.
- Sur mobile : navigation en menu plein écran animé, CTA principal toujours accessible (barre basse ou header compact), tableaux admin en défilement horizontal ou cartes.

## 7. Accessibilité
- Contraste AA (4.5:1 texte, 3:1 grands titres/icônes). Focus visible personnalisé (anneau couleur accent).
- Vrais `<button>`/`<a>`, `<label>` sur chaque champ, `aria-label` sur boutons-icônes, `aria-live` pour les toasts.
- Le canvas 3D est décoratif : `aria-hidden="true"` et le message du hero existe en HTML.

## 8. Performance
- Lighthouse visé : Performance ≥ 85 desktop, Accessibilité ≥ 95.
- Three.js et GSAP chargés en `import()` dynamique, uniquement sur la landing.
- Images en `NgOptimizedImage`, polices avec `display=swap`, pas d'animation sur `width/height/top/left` (seulement `transform`/`opacity`).

## Checklist avant PR
- [ ] Fidèle à la maquette et aux tokens
- [ ] Hiérarchie claire, un CTA primaire par section
- [ ] Apparitions au scroll + micro-interactions sur cartes et boutons
- [ ] États chargement / vide / erreur / succès
- [ ] Testé à 375 px et 1440 px
- [ ] `prefers-reduced-motion` respecté
- [ ] Aucune erreur console, animations nettoyées au changement de page
