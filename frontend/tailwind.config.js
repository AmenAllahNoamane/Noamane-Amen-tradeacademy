/**
 * Configuration Tailwind CSS 3 — reprise fidèle de docs/design-tokens.md (direction « Nocturne »).
 * C'est le SEUL fichier qui contient des couleurs en dur : les composants utilisent les classes générées
 * (ex. bg-surface, text-text-muted, border-border-subtle, rounded-md, shadow-modal, duration-fast).
 *
 * Remarque sur les noms : on garde les noms des tokens tels quels. Tailwind ajoute son préfixe
 * (bg-, text-, border-), d'où des classes comme `bg-bg` (fond de page) ou `text-text` (texte principal).
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  // Fichiers analysés : seules les classes réellement utilisées sont gardées dans le CSS final.
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      // ---------- 1. Couleurs ----------
      colors: {
        // Fonds & surfaces : noir bleuté profond, surfaces étagées (le contraste vient de la lumière)
        bg: {
          DEFAULT: '#07080B', // bg : fond principal
          sunken: '#0B0D12', // bg-sunken : barre latérale, en-têtes de tableau, section formulaire
        },
        surface: {
          DEFAULT: '#10131A', // cartes, panneaux, tableaux
          raised: '#161A23', // survol de surface
          menu: '#171B25', // menus déroulants
          toast: '#1A1F2A', // toasts
        },
        avatar: '#1A1F2B',
        overlay: 'rgba(4, 5, 8, 0.74)', // fond des modales (avec backdrop-blur-overlay)
        glass: 'rgba(7, 8, 11, 0.72)', // header fixe au défilement (avec backdrop-blur-glass)

        // Bordures : traits teintés d'indigo, très discrets
        border: {
          strong: 'rgba(160, 170, 255, 0.24)',
          subtle: 'rgba(160, 170, 255, 0.09)',
          input: 'rgba(160, 170, 255, 0.20)',
          'input-hover': 'rgba(160, 170, 255, 0.40)',
        },

        // Texte
        text: {
          DEFAULT: '#EEF1F6', // texte principal
          muted: '#9AA3B2', // texte secondaire
          faint: '#7A8394', // mentions légales, compteurs, aide
          placeholder: '#7A8394',
          'on-accent': '#07080B', // texte sur bouton indigo
        },

        // Accent indigo (une seule couleur d'accent) + cyan réservé aux dégradés et aux données
        accent: {
          DEFAULT: '#8B9CFF',
          light: '#B9C3FF', // survol, italiques des titres, éléments « en cours »
          tint: 'rgba(139, 156, 255, 0.10)', // fond d'élément sélectionné
          'tint-strong': 'rgba(139, 156, 255, 0.16)',
          glow: 'rgba(139, 156, 255, 0.35)', // lueurs (box-shadow, drop-shadow)
        },
        cyan: '#6FE3FF',

        // États : couleur du texte (DEFAULT), fond de badge/alerte (bg) et bordure (border)
        success: {
          DEFAULT: '#5BE3A6',
          bg: 'rgba(91, 227, 166, 0.08)',
          border: 'rgba(91, 227, 166, 0.32)',
        },
        error: {
          DEFAULT: '#FF9AA3',
          bg: 'rgba(255, 154, 163, 0.07)',
          border: 'rgba(255, 154, 163, 0.40)',
        },
        warning: {
          DEFAULT: '#F5C97A',
          bg: 'rgba(245, 201, 122, 0.07)',
          border: 'rgba(245, 201, 122, 0.32)',
        },
        info: {
          DEFAULT: '#8FD8FF',
          bg: 'rgba(143, 216, 255, 0.07)',
          border: 'rgba(143, 216, 255, 0.32)',
        },
        market: {
          down: '#FF7A85',
          'down-bg': 'rgba(255, 122, 133, 0.10)',
          up: '#5BE3A6',
          'up-bg': 'rgba(91, 227, 166, 0.10)',
        },
      },

      // ---------- 2. Typographie ----------
      // Polices chargées depuis Google Fonts dans src/index.html.
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'], // titres
        serif: ['"Instrument Serif"', 'Georgia', 'serif'], // mots en italique dans les titres (<em>)
        body: ['Inter', 'system-ui', 'sans-serif'], // texte & UI
        sans: ['Inter', 'system-ui', 'sans-serif'], // police par défaut de Tailwind = Inter
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'], // chiffres, prix, étiquettes
      },
      // Tailles : [taille, { interligne, espacement des lettres }].
      // Valeurs desktop ; les variantes « -m » sont les valeurs ≤ 900 px (à utiliser avec mobile:).
      fontSize: {
        'display-xl': ['128px', { lineHeight: '0.94', letterSpacing: '-0.03em' }],
        'display-xl-t': ['96px', { lineHeight: '0.94', letterSpacing: '-0.03em' }], // ≤ 1100 px
        'display-xl-m': ['58px', { lineHeight: '0.94', letterSpacing: '-0.03em' }],
        'display-lg': ['68px', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        'display-lg-m': ['44px', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        'display-md': ['50px', { lineHeight: '1.04', letterSpacing: '-0.02em' }],
        'display-md-m': ['36px', { lineHeight: '1.04', letterSpacing: '-0.02em' }],
        'display-sm': ['44px', { lineHeight: '1.05' }],
        'display-sm-m': ['32px', { lineHeight: '1.05' }],
        'title-lg': ['35px', { lineHeight: '1.1' }],
        'title-lg-m': ['28px', { lineHeight: '1.1' }],
        'title-md': ['28px', { lineHeight: '1.12' }],
        'title-md-m': ['24px', { lineHeight: '1.12' }],
        'stat-xl': ['76px', { lineHeight: '1' }],
        'stat-xl-m': ['48px', { lineHeight: '1' }],
        'stat-lg': ['48px', { lineHeight: '1' }],
        'stat-lg-m': ['34px', { lineHeight: '1' }],
        price: ['64px', { lineHeight: '1' }],
        'price-m': ['54px', { lineHeight: '1' }],
        lead: ['20px', { lineHeight: '1.55' }],
        'lead-m': ['17px', { lineHeight: '1.55' }],
        'body-landing': ['16px', { lineHeight: '1.6' }],
        body: ['15px', { lineHeight: '1.55' }], // texte courant de l'application
        'body-sm': ['14px', { lineHeight: '1.5' }],
        label: ['13px', { lineHeight: '1.4' }],
        caption: ['12px', { lineHeight: '1.4' }],
        eyebrow: ['12px', { lineHeight: '1.4', letterSpacing: '0.16em' }],
        'table-head': ['11px', { lineHeight: '1.4', letterSpacing: '0.12em' }],
        button: ['13px', { lineHeight: '1', letterSpacing: '0.08em' }],
      },
      letterSpacing: {
        eyebrow: '0.16em',
        table: '0.12em',
        button: '0.08em',
      },

      // ---------- 3. Arrondis ----------
      // Formes douces ; rounded-full (9999px) de Tailwind sert pour les boutons, avatars et puces.
      borderRadius: {
        xs: '6px', // étiquettes de niveau, tags
        sm: '10px', // squelettes, petites cartes
        md: '12px', // champs, alertes, menus, cartes de l'application
        lg: '16px', // cartes de la landing, modales, lecteur vidéo
        xl: '24px', // grands panneaux
        pill: '999px', // badges
        chip: '999px', // chips de filtre
      },

      // ---------- 4. Espacements & mise en page ----------
      // La base 4 px est celle de Tailwind (1 = 4px … 16 = 64px) : on ajoute seulement 18 = 72px
      // et des noms pour les mesures de mise en page.
      spacing: {
        18: '72px',
        gutter: '32px',
        'gutter-m': '20px',
        section: '150px',
        'section-m': '96px',
        'section-head': '72px',
        'section-head-m': '44px',
        sidebar: '256px',
        card: '24px',
        'card-landing': '40px',
        'card-m': '20px',
        header: '76px',
        'header-m': '68px',
        touch: '44px', // cible tactile minimale
        input: '46px',
        'input-lg': '52px',
        btn: '44px',
        'btn-sm': '36px',
        'btn-lg': '52px',
      },
      maxWidth: {
        container: '1200px', // landing
        player: '1440px', // lecteur de leçon
      },
      // Points de rupture du design (max-width) : classes `tablet:` et `mobile:`.
      // « raw » permet de mélanger ces requêtes max-width avec les écrans min-width par défaut.
      screens: {
        tablet: { raw: '(max-width: 1100px)' },
        mobile: { raw: '(max-width: 900px)' },
      },

      // ---------- 5. Ombres & effets ----------
      boxShadow: {
        'btn-hover': '0 12px 32px -12px rgba(139, 156, 255, 0.6)', // lueur indigo sous le bouton
        'card-hover': '0 30px 60px -30px rgba(0, 0, 0, 0.9)',
        featured: '0 40px 120px -50px rgba(139, 156, 255, 0.45)', // offre mise en avant
        glow: '0 0 40px -8px rgba(139, 156, 255, 0.35)', // halo lumineux discret
        menu: '0 24px 60px -20px #000',
        toast: '0 20px 50px -20px #000',
        modal: '0 40px 100px -30px #000',
        'ring-input': '0 0 0 4px rgba(139, 156, 255, 0.18)',
        'ring-input-error': '0 0 0 4px rgba(255, 154, 163, 0.18)',
        'play-halo': '0 0 0 10px rgba(139, 156, 255, 0.14)',
      },
      backdropBlur: {
        overlay: '6px', // fond des modales
        glass: '16px', // header fixe
      },
      outlineOffset: {
        focus: '3px',
      },

      // ---------- 6. Animations ----------
      transitionTimingFunction: {
        premium: 'cubic-bezier(0.22, 1, 0.36, 1)', // courbe principale (cartes, boutons, sections)
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)', // apparitions, modales
        standard: 'cubic-bezier(0.2, 0.8, 0.2, 1)', // survols, boutons, cartes
        pop: 'cubic-bezier(0.2, 1.4, 0.4, 1)', // icônes de succès
      },
      transitionDuration: {
        instant: '150ms',
        fast: '200ms',
        base: '300ms',
        modal: '400ms',
        toast: '450ms',
        success: '550ms',
        'page-rise': '900ms',
        reveal: '1100ms',
        word: '1150ms',
        hero: '1300ms',
        counter: '1800ms',
      },
      keyframes: {
        // Entrée d'un toast (glisse depuis le bas)
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        // Entrée d'une modale
        'modal-in': {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        // Entrée des blocs d'un écran de l'application
        'page-rise': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        // Pop de l'icône de succès
        pop: {
          from: { transform: 'scale(0.6)', opacity: '0' },
          to: { transform: 'scale(1)', opacity: '1' },
        },
        // Squelette de chargement (dégradé qui balaie)
        skeleton: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        // Point « live »
        'pulse-live': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
        // Bande des marchés
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'toast-in': 'toast-in 450ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'modal-in': 'modal-in 400ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'page-rise': 'page-rise 900ms cubic-bezier(0.16, 1, 0.3, 1) both',
        pop: 'pop 550ms cubic-bezier(0.2, 1.4, 0.4, 1) both',
        skeleton: 'skeleton 1400ms linear infinite',
        spinner: 'spin 800ms linear infinite',
        'pulse-live': 'pulse-live 2000ms ease-in-out infinite',
        marquee: 'marquee 70s linear infinite',
      },

      // ---------- 7. Couches (z-index) ----------
      zIndex: {
        menu: '30',
        'mobile-cta': '48',
        header: '50',
        cursor: '60',
        modal: '70',
        toast: '90',
      },
    },
  },
  plugins: [],
};
