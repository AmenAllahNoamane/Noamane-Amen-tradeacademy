# TradeAcademy — Design tokens · Direction « Nocturne »

Thème sombre unique, style fintech premium : fond noir bleuté profond, **un seul accent indigo**, contraste obtenu par la lumière (surfaces étagées, lueurs douces, grain léger) plutôt que par des bordures épaisses.
Direction validée sur la landing (issue #13) puis reportée ici (issue #51). Elle remplace la direction « Platine ».

**Source unique :** `frontend/tailwind.config.js`. Les variables CSS de la landing (`--nx-*`, dans `src/styles.css`) et des graphiques (`--chart-*`) sont recopiées depuis ce fichier avec `theme()` à la compilation.

---

## 1. Couleurs

### Fonds & surfaces
| Token | Hex / valeur | Usage |
|---|---|---|
| `bg` | `#07080B` | Fond principal de page |
| `bg-sunken` | `#0B0D12` | Barre latérale, en-têtes de tableau, champs en lecture seule, section formulaire |
| `surface` | `#10131A` | Cartes, panneaux, tableaux |
| `surface-raised` | `#161A23` | Survol de surface, éléments au-dessus des cartes |
| `surface-menu` | `#171B25` | Menus déroulants |
| `surface-toast` | `#1A1F2A` | Toasts |
| `avatar` | `#1A1F2B` | Fond des avatars à initiales |
| `overlay` | `rgba(4,5,8,0.74)` + `backdrop-filter: blur(6px)` | Fond des modales |
| `glass` | `rgba(7,8,11,0.72)` + `blur(16px)` | Header fixe au défilement |

### Bordures (traits teintés d'indigo)
| Token | Valeur | Usage |
|---|---|---|
| `border-strong` | `rgba(160,170,255,0.24)` | Bordures accentuées (boutons secondaires, modales, icônes) |
| `border-subtle` | `rgba(160,170,255,0.09)` | Séparateurs, bordures de cartes et de tableaux |
| `border-input` | `rgba(160,170,255,0.20)` | Champs au repos (`0.40` au survol) |

### Texte
| Token | Hex | Usage | Contraste sur `bg` |
|---|---|---|---|
| `text` | `#EEF1F6` | Texte principal | ≈ 17:1 |
| `text-muted` | `#9AA3B2` | Texte secondaire, légendes | ≈ 7,6:1 |
| `text-faint` / `text-placeholder` | `#7A8394` | Mentions, aide, placeholders | ≈ 5:1 |
| `text-on-accent` | `#07080B` | Texte sur bouton indigo | ≈ 8:1 sur `accent` |

### Accent (indigo)
| Token | Valeur | Usage |
|---|---|---|
| `accent` | `#8B9CFF` | Bouton primaire, focus, barres de progression, icônes actives |
| `accent-light` | `#B9C3FF` | Survol, italiques des titres, éléments « en cours » |
| `accent-tint` | `rgba(139,156,255,0.10)` (`0.16` fort) | Fond d'élément sélectionné (nav active, option cochée) |
| `accent-glow` | `rgba(139,156,255,0.35)` | Lueurs (`box-shadow`, `drop-shadow`) |
| `cyan` | `#6FE3FF` | Fin des dégradés de titres et de la courbe 3D uniquement (jamais seul sur un bouton) |

Dégradé des mots mis en valeur : `linear-gradient(100deg, accent-light, accent 45%, cyan)` appliqué au texte (`background-clip: text`).

### États et données
| Token | Hex | Fond (badge / alerte) | Bordure | Usage |
|---|---|---|---|---|
| `success` | `#5BE3A6` | `rgba(91,227,166,0.08)` | `rgba(91,227,166,0.32)` | Actif, terminé, enregistré |
| `error` | `#FF9AA3` | `rgba(255,154,163,0.07)` | `rgba(255,154,163,0.40)` | Erreurs, expiré, actions destructrices |
| `warning` | `#F5C97A` | `rgba(245,201,122,0.07)` | `rgba(245,201,122,0.32)` | Expire bientôt, en cours, brouillon |
| `info` | `#8FD8FF` | `rgba(143,216,255,0.07)` | `rgba(143,216,255,0.32)` | Nouvelle demande, informations |
| `market-up` | `#5BE3A6` | `rgba(91,227,166,0.10)` | — | Hausse (bande des marchés, chandeliers 3D) |
| `market-down` | `#FF7A85` | `rgba(255,122,133,0.10)` | — | Baisse (bande des marchés, chandeliers 3D) |

> Le vert et le rouge servent **uniquement** aux données et aux états, jamais à la décoration.

### Texture et lumière
| Élément | Valeur |
|---|---|
| Grain | bruit SVG fixe en pseudo-élément, opacité `0.04` |
| Lueur radiale de section (`.nx-glow`) | `radial-gradient(closest-side, rgba(139,156,255,0.10), transparent)`, 60vw (max 820px) |
| Halo du curseur | dégradé radial `accent` → transparent, suit la souris (pointeur fin uniquement) |

---

## 2. Typographie

### Familles
| Rôle | Police | Graisses | Repli | Classe Tailwind |
|---|---|---|---|---|
| Titres (display) | **Space Grotesk** | 400 · 500 · 600 | `system-ui, sans-serif` | `font-display` |
| Mots mis en valeur dans les titres | **Instrument Serif** italique | 400 | `Georgia, serif` | `font-serif` |
| Texte & UI | **Inter** | 400 · 500 · 600 · 700 | `system-ui, sans-serif` | `font-body` (défaut) |
| Chiffres, prix, étiquettes | **JetBrains Mono** | 400 · 500 · 600 | `ui-monospace, monospace` | `font-mono` |

Règles : titres très grands avec interlignage serré (1.0–1.1) et lettrage négatif (−0.02 à −0.04em) ; un mot clé du titre en `<em>` (serif italique + dégradé) ; chiffres en `tabular-nums`.

### Lien Google Fonts
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

### Échelle des tailles
| Token | Desktop | ≤ 1100 px | ≤ 900 px | Police · interligne | Usage |
|---|---|---|---|---|---|
| `display-xl` | 128px | 96px | 58px | Display · 0.94 · −0.03em | Titre du hero |
| `display-lg` | 68px | — | 44px | Display · 1.02 · −0.02em | Titres de section (H2) |
| `display-md` | 50px | — | 36px | Display · 1.04 · −0.02em | Titre de page app (H1) |
| `display-sm` | 42–46px | — | 32px | Display · 1.05 | Titres de niveaux, détail, lecteur |
| `title-lg` | 34–36px | — | 28px | Display · 1.1 | Titres de cartes, modales |
| `title-md` | 25–30px | — | 24px | Display · 1.12 | Titres de formations, H3 app |
| `stat-xl` | 76px | — | 48px | Display · 1 · chiffres tabulaires | Compteurs de la landing |
| `stat-lg` | 48px | — | 34px | Display · 1 | KPI admin |
| `price` | 64px | — | 54px | Display · 1 | Prix des offres |
| `lead` | 19–20px | — | 17px | Inter 400 · 1.55 | Chapô, sous-titre du hero |
| `body` | 16px (landing) / 15px (app) | — | — | Inter 400 · 1.55–1.6 | Texte courant |
| `body-sm` | 14px | — | — | Inter 400–600 | Navigation, tableaux, méta |
| `label` | 13px | — | — | Inter 600 | Libellés de champs, messages d'erreur |
| `caption` | 12px | — | — | Inter 600 / Mono | Badges, aide, légendes |
| `eyebrow` | 11–12px | — | — | Mono 400 · MAJUSCULES · +0.16em | Sur-titres, fil d'Ariane |
| `table-head` | 11px | — | — | Mono 500 · MAJUSCULES · +0.12em | En-têtes de tableau |
| `button` | 12–13px | — | — | Inter 700 · MAJUSCULES · +0.08em | Boutons |

### Graisses
| Token | Valeur | Usage |
|---|---|---|
| `regular` | 400 | Titres serif, texte courant |
| `medium` | 500 | Nav, valeurs mono |
| `semibold` | 600 | Libellés, badges, onglets, noms |
| `bold` | 700 | Boutons, logo, emphases |

---

## 3. Arrondis
Formes douces, boutons en pilule.

| Token | Valeur | Usage |
|---|---|---|
| `radius-xs` | 6px | Étiquettes de niveau, tags |
| `radius-sm` | 10px | Squelettes, petites cartes, icônes encadrées |
| `radius-md` | 12px | Champs, alertes, menus, cartes de l'application |
| `radius-lg` | 16px | Cartes de la landing, modales, lecteur vidéo |
| `radius-xl` | 24px | Grands panneaux |
| `radius-pill` | 999px | Badges, chips de filtre |
| `radius-full` | 9999px / 50% | Boutons, avatars, puces, boutons de lecture |

---

## 4. Espacements
Base **4 px**.

| Token | Valeur | | Token | Valeur |
|---|---|---|---|---|
| `space-1` | 4px | | `space-8` | 32px |
| `space-2` | 8px | | `space-10` | 40px |
| `space-3` | 12px | | `space-11` | 44px |
| `space-4` | 16px | | `space-12` | 48px |
| `space-5` | 20px | | `space-14` | 56px |
| `space-6` | 24px | | `space-16` | 64px |
| `space-7` | 28px | | `space-18` | 72px |

### Mise en page
| Token | Valeur |
|---|---|
| `container-max` | 1200px (landing) · 1440px (lecteur) |
| `gutter` | 32px desktop · 20px mobile |
| `section-y` | 150px desktop · 96px ≤ 900px |
| `section-head-gap` | 72px desktop · 44px mobile |
| `sidebar-width` | 256px |
| `app-main-padding` | 30px 44px 80px · mobile 22px 16px 64px |
| `card-padding` | 24px (app) · 36–44px (landing) · 18–22px mobile |
| `grid-gap` | 16px (app) · 24px (landing) |
| `header-height` | 76px desktop · 68px mobile |
| `touch-target-min` | 44px (boutons, liens de nav, champs) |
| `input-height` | 46px (app) · 52px (landing) |
| `button-height` | 44px · 36px (`sm`) · 52px (landing) |

### Points de rupture
| Token | Valeur |
|---|---|
| `bp-tablet` | `max-width: 1100px` |
| `bp-mobile` | `max-width: 900px` |

---

## 5. Ombres & effets
Des lueurs colorées faibles plutôt que des ombres grises lourdes.

| Token | Valeur | Usage |
|---|---|---|
| `shadow-btn-hover` | `0 12px 32px -12px rgba(139,156,255,0.6)` | Survol du bouton primaire |
| `shadow-card-hover` | `0 30px 60px -30px rgba(0,0,0,0.9)` | Survol des cartes |
| `shadow-featured` | `0 40px 120px -50px rgba(139,156,255,0.45)` | Offre mise en avant, panneau du formulaire |
| `shadow-glow` | `0 0 40px -8px rgba(139,156,255,0.35)` | Halo discret (nœuds, option cochée) |
| `shadow-menu` | `0 24px 60px -20px #000` | Menus déroulants |
| `shadow-toast` | `0 20px 50px -20px #000` | Toasts |
| `shadow-modal` | `0 40px 100px -30px #000` | Modales |
| `ring-focus` | `outline: 2px solid #8B9CFF; outline-offset: 3px` | Focus clavier (`:focus-visible`) |
| `ring-input` | `0 0 0 4px rgba(139,156,255,0.18)` | Champ actif |
| `ring-input-error` | `0 0 0 4px rgba(255,154,163,0.18)` | Champ en erreur actif |
| `play-halo` | `0 0 0 10px rgba(139,156,255,0.14)` | Boutons de lecture |
| Lueur qui suit le curseur | `radial-gradient(400px at var(--mx) var(--my), accent-tint, transparent)` | Cartes inclinables (`appTilt`) |

---

## 6. Animations

### Courbes
| Token | Valeur | Usage |
|---|---|---|
| `ease-premium` | `cubic-bezier(0.22, 1, 0.36, 1)` | Courbe principale : cartes, boutons, accordéons, sections |
| `ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Apparitions, modales, mots qui montent |
| GSAP | `power3.out` (apparitions) · `none` (animations liées au scroll avec `scrub`) | Landing |
| `ease-standard` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Survols, boutons, cartes |
| `ease-pop` | `cubic-bezier(0.2, 1.4, 0.4, 1)` | Icônes de succès |
| `linear` | `linear` | Bande des marchés, spinner |

### Durées
| Token | Durée | Usage |
|---|---|---|
| `duration-instant` | 150ms | Survol de ligne de tableau |
| `duration-fast` | 200ms | Couleurs, bordures, bouton |
| `duration-base` | 250–350ms | Cartes, menus, interrupteur, onglets |
| `duration-toast` | 450ms | Entrée du toast (+ 3,2 s affiché) |
| `duration-modal` | 400ms | Entrée de modale (fond : 250ms) |
| `duration-success` | 550ms | Pop de l'icône de succès |
| `duration-page-rise` | 900ms | Entrée des blocs d'écran app |
| `duration-reveal` | 1100ms (opacité/flou) · 1300ms (déplacement) | Apparition au défilement |
| `duration-word` | 1150ms | Mots qui montent dans les titres |
| `duration-hero` | 1300ms | Cascade du hero |
| `duration-counter` | 1800ms | Compteurs animés (ease-out cubique) |
| `duration-skeleton` | 1400ms (boucle) | Squelettes de chargement |
| `duration-spinner` | 800ms (boucle) | Spinner |
| `duration-pulse` | 2000ms (boucle) | Point « live » |
| `duration-marquee` | 70s (boucle) | Bande des marchés |
| `interval-ticker` | 1700ms | Mise à jour des cours |

### Décalages (stagger)
| Token | Valeur |
|---|---|
| `stagger-word` | 55ms par mot |
| `stagger-reveal` | 110ms par élément (7 max) |
| `stagger-cards` | 50ms par carte (8 max) |
| `hero-delays` | sur-titre 0.1s · sous-titre 0.75s · boutons 0.95s · preuves 1.15s |

### Mouvements
| Token | Valeur |
|---|---|
| `reveal-up` | `translateY(70px)` + `blur(10px)` + opacité 0 → état final |
| `reveal-side` | `translateX(±80px)` |
| `reveal-zoom` | `scale(0.86)` |
| `word-rise` | `translateY(108%) rotate(5deg)` dans un masque |
| `hover-lift` | `translateY(-2px)` boutons · `-4px` à `-6px` cartes |
| `tilt` | ≤ 6° (`appTilt`, `tiltMax`) · perspective 900px |
| `magnetic` | 30 % du déplacement du curseur (`appMagnetic`) sur le CTA principal |
| Scène 3D | plongée de caméra pendant 1,5 écran (hero épinglé, ordinateur) · fondu du canvas puis pause à la section des niveaux |

### Accessibilité
Si `prefers-reduced-motion: reduce` est actif (ou l'option du site) : `animation: none` et `transition: none`. La scène 3D n'est pas animée (fond statique), le curseur lumineux est masqué, les contenus s'affichent directement.

---

## 7. Couches (z-index)
| Token | Valeur |
|---|---|
| `z-menu` | 30 |
| `z-mobile-cta` | 48 |
| `z-header` | 50 |
| `z-cursor` | 60 |
| `z-modal` | 70 |
| `z-toast` | 90 |

---

## 8. Variables CSS
Les variables ne sont pas recopiées à la main : `src/styles.css` les lit dans `tailwind.config.js` avec `theme()`.
```css
.nx {
  --nx-bg: theme('colors.bg.DEFAULT');          /* #07080B */
  --nx-surface: theme('colors.surface.DEFAULT'); /* #10131A */
  --nx-line: theme('colors.border.subtle');
  --nx-text: theme('colors.text.DEFAULT');
  --nx-muted: theme('colors.text.muted');
  --nx-accent: theme('colors.accent.DEFAULT');  /* #8B9CFF */
  --nx-accent-hi: theme('colors.accent.light');
  --nx-glow: theme('colors.accent.glow');
  --nx-cyan: theme('colors.cyan');
  --nx-up: theme('colors.market.up');
  --nx-down: theme('colors.market.down');
  --nx-font-display: theme('fontFamily.display');
  --nx-font-serif: theme('fontFamily.serif');
  --nx-font-body: theme('fontFamily.body');
  --nx-ease: theme('transitionTimingFunction.premium');
  --nx-radius: theme('borderRadius.lg');       /* 16px */
}
```
