# TradeAcademy — Design tokens · Direction « Platine »

Thème sombre unique. Valeurs reprises des maquettes (landing S + espace apprenant/admin).

---

## 1. Couleurs

### Fonds & surfaces
| Token | Hex / valeur | Usage |
|---|---|---|
| `bg` | `#0A0B0C` | Fond principal de page |
| `bg-sunken` | `#0E0F11` | Barre latérale, en-têtes de tableau, champs en lecture seule, section formulaire |
| `surface` | `#131416` | Cartes, panneaux, tableaux |
| `surface-raised` | `#18191C` | Survol de surface, éléments au-dessus des cartes |
| `surface-menu` | `#191A1D` | Menus déroulants |
| `surface-toast` | `#1C1D20` | Toasts |
| `avatar` | `#1B1D20` | Fond des avatars à initiales |
| `overlay` | `rgba(5,5,6,0.74)` + `backdrop-filter: blur(6px)` | Fond des modales |

### Bordures
| Token | Valeur | Usage |
|---|---|---|
| `border-strong` | `rgba(201,206,214,0.24)` | Bordures accentuées (carte mise en avant, boutons secondaires, modales) |
| `border-subtle` | `rgba(236,238,241,0.09)` | Séparateurs, bordures de cartes et de tableaux |
| `border-input` | `rgba(236,238,241,0.20)` | Champs au repos (`0.36` au survol) |

### Texte
| Token | Hex | Usage | Contraste sur `bg` |
|---|---|---|---|
| `text` | `#F1F2F4` | Texte principal | ≈ 17:1 |
| `text-muted` | `#A3A7AD` | Texte secondaire, légendes | ≈ 8:1 |
| `text-placeholder` | `#80848A` | Placeholders | ≈ 5:1 |
| `text-on-accent` | `#0A0B0C` | Texte sur bouton platine | — |

### Accent (platine)
| Token | Hex | Usage |
|---|---|---|
| `accent` | `#C9CED6` | Boutons primaires, focus, barres de progression, icônes actives |
| `accent-light` | `#EEF0F3` | Survol du bouton primaire, italiques des titres, éléments « en cours » |
| `accent-tint` | `rgba(201,206,214,0.07–0.10)` | Fond d'élément sélectionné (nav active, option cochée) |

### États
| Token | Hex | Fond (badge / alerte) | Bordure | Usage |
|---|---|---|---|---|
| `success` | `#A9D3B6` | `rgba(169,211,182,0.07)` | `rgba(169,211,182,0.30)` | Actif, terminé, enregistré |
| `error` | `#EBA79E` | `rgba(235,167,158,0.07)` | `rgba(235,167,158,0.45)` | Erreurs, expiré, actions destructrices |
| `warning` | `#E6C27F` | `rgba(230,194,127,0.07)` | `rgba(230,194,127,0.32)` | Expire bientôt, en cours, brouillon |
| `info` | `#AFC1D6` | `rgba(175,193,214,0.07)` | `rgba(175,193,214,0.32)` | Nouvelle demande, informations |
| `market-down` | `#E3A49C` | `rgba(227,164,156,0.10)` | — | Baisse dans la bande des marchés |
| `market-up` | `#C9CED6` | `rgba(201,206,214,0.10)` | — | Hausse dans la bande des marchés |

> À harmoniser : le formulaire de la landing utilise encore `#FF8A7A` pour les erreurs. Remplacer par `error` `#EBA79E`.

---

## 2. Typographie

### Familles
| Rôle | Police | Graisses | Repli |
|---|---|---|---|
| Titres (display) | **Instrument Serif** (+ italique) | 400 | `Georgia, serif` |
| Texte & UI | **Manrope** | 400 · 500 · 600 · 700 | `system-ui, sans-serif` |
| Chiffres, prix, étiquettes | **JetBrains Mono** | 400 · 500 · 600 | `ui-monospace, monospace` |

### Lien Google Fonts
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

### Échelle des tailles
| Token | Desktop | ≤ 1100 px | ≤ 900 px | Police · interligne | Usage |
|---|---|---|---|---|---|
| `display-xl` | 128px | 96px | 58px | Serif · 0.94 · −0.03em | Titre du hero |
| `display-lg` | 68px | — | 44px | Serif · 1.02 · −0.02em | Titres de section (H2) |
| `display-md` | 50px | — | 36px | Serif · 1.04 · −0.02em | Titre de page app (H1) |
| `display-sm` | 42–46px | — | 32px | Serif · 1.05 | Titres de niveaux, détail, lecteur |
| `title-lg` | 34–36px | — | 28px | Serif · 1.1 | Titres de cartes, modales |
| `title-md` | 25–30px | — | 24px | Serif · 1.12 | Titres de formations, H3 app |
| `stat-xl` | 76px | — | 48px | Serif · 1 · chiffres tabulaires | Compteurs de la landing |
| `stat-lg` | 48px | — | 34px | Serif · 1 | KPI admin |
| `price` | 64px | — | 54px | Serif · 1 | Prix des offres |
| `lead` | 19–20px | — | 17px | Manrope 400 · 1.55 | Chapô, sous-titre du hero |
| `body` | 16px (landing) / 15px (app) | — | — | Manrope 400 · 1.55–1.6 | Texte courant |
| `body-sm` | 14px | — | — | Manrope 400–600 | Navigation, tableaux, méta |
| `label` | 13px | — | — | Manrope 600 | Libellés de champs, messages d'erreur |
| `caption` | 12px | — | — | Manrope 600 / Mono | Badges, aide, légendes |
| `eyebrow` | 11–12px | — | — | Mono 400 · MAJUSCULES · +0.16em | Sur-titres, fil d'Ariane |
| `table-head` | 11px | — | — | Mono 500 · MAJUSCULES · +0.12em | En-têtes de tableau |
| `button` | 12–13px | — | — | Manrope 700 · MAJUSCULES · +0.08em | Boutons |

### Graisses
| Token | Valeur | Usage |
|---|---|---|
| `regular` | 400 | Titres serif, texte courant |
| `medium` | 500 | Nav, valeurs mono |
| `semibold` | 600 | Libellés, badges, onglets, noms |
| `bold` | 700 | Boutons, logo, emphases |

---

## 3. Arrondis
| Token | Valeur | Usage |
|---|---|---|
| `radius-xs` | 2px | Boutons, étiquettes de niveau, tags (style « private bank ») |
| `radius-sm` | 4px | Cartes landing, squelettes, barres |
| `radius-md` | 6px | Cartes app, champs, alertes, tableaux, menus |
| `radius-lg` | 10px | Modales, lecteur vidéo, sommaire |
| `radius-pill` | 13–20px | Badges (13px), chips de filtre (20px) |
| `radius-full` | 50% | Avatars, puces, boutons de lecture |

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
| Token | Valeur | Usage |
|---|---|---|
| `shadow-btn-hover` | `0 10px 28px -12px rgba(238,240,243,0.6)` | Survol du bouton primaire |
| `shadow-card-hover` | `0 24px 50px -30px #000` | Survol des cartes de formation |
| `shadow-featured` | `0 40px 80px -40px rgba(0,0,0,0.9)` | Offre mise en avant |
| `shadow-menu` | `0 24px 60px -20px #000` | Menus déroulants |
| `shadow-toast` | `0 20px 50px -20px #000` | Toasts |
| `shadow-modal` | `0 40px 100px -30px #000` | Modales |
| `ring-focus` | `outline: 2px solid #C9CED6; outline-offset: 2–3px` | Focus clavier (`:focus-visible`) |
| `ring-input` | `0 0 0 3px rgba(201,206,214,0.20)` | Champ actif |
| `ring-input-error` | `0 0 0 3px rgba(235,167,158,0.20)` | Champ en erreur actif |
| `play-halo` | `0 0 0 10–12px rgba(201,206,214,0.12)` | Boutons de lecture |
| `blur-glass` | `backdrop-filter: blur(14px)` sur `rgba(8,8,9,0.78)` | Header fixe au défilement |
| `cursor-halo` | Dégradé radial `accent` à 15 % → transparent, 560px | Curseur lumineux |

---

## 6. Animations

### Courbes
| Token | Valeur | Usage |
|---|---|---|
| `ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Apparitions, modales, mots qui montent |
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
| `tilt` | `rotateX ±7°` · `rotateY ±9°` · perspective 900px |

### Accessibilité
Si `prefers-reduced-motion: reduce` est actif (ou l'option du site) : `animation: none` et `transition: none`. La scène 3D s'arrête sur une image fixe, le curseur lumineux est masqué, les contenus s'affichent directement.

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

## 8. Variables CSS (copier-coller)
```css
:root {
  /* Couleurs */
  --bg: #0A0B0C;
  --bg-sunken: #0E0F11;
  --surface: #131416;
  --surface-raised: #18191C;
  --border-strong: rgba(201, 206, 214, 0.24);
  --border-subtle: rgba(236, 238, 241, 0.09);
  --border-input: rgba(236, 238, 241, 0.20);
  --text: #F1F2F4;
  --text-muted: #A3A7AD;
  --text-placeholder: #80848A;
  --text-on-accent: #0A0B0C;
  --accent: #C9CED6;
  --accent-light: #EEF0F3;
  --success: #A9D3B6;
  --error: #EBA79E;
  --warning: #E6C27F;
  --info: #AFC1D6;

  /* Typo */
  --font-display: 'Instrument Serif', Georgia, serif;
  --font-body: 'Manrope', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;

  /* Arrondis */
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 10px;

  /* Mouvement */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-standard: cubic-bezier(0.2, 0.8, 0.2, 1);
  --duration-fast: 200ms;
  --duration-base: 300ms;
  --duration-reveal: 1100ms;
}
```
