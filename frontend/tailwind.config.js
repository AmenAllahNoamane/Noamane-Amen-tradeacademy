/**
 * Configuration Tailwind CSS 3 — reprise fidèle de docs/design-tokens.md (direction « Platine »).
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
        // Fonds & surfaces
        bg: {
          DEFAULT: '#0A0B0C', // bg : fond principal
          sunken: '#0E0F11', // bg-sunken : barre latérale, en-têtes de tableau, lecture seule
        },
        surface: {
          DEFAULT: '#131416', // cartes, panneaux, tableaux
          raised: '#18191C', // survol de surface
          menu: '#191A1D', // menus déroulants
          toast: '#1C1D20', // toasts
        },
        avatar: '#1B1D20',
        overlay: 'rgba(5, 5, 6, 0.74)', // fond des modales (avec backdrop-blur-overlay)
        glass: 'rgba(8, 8, 9, 0.78)', // header fixe au défilement (avec backdrop-blur-glass)

        // Bordures
        border: {
          strong: 'rgba(201, 206, 214, 0.24)',
          subtle: 'rgba(236, 238, 241, 0.09)',
          input: 'rgba(236, 238, 241, 0.20)',
          'input-hover': 'rgba(236, 238, 241, 0.36)',
        },

        // Texte
        text: {
          DEFAULT: '#F1F2F4', // texte principal
          muted: '#A3A7AD', // texte secondaire
          placeholder: '#80848A',
          'on-accent': '#0A0B0C', // texte sur bouton platine
        },

        // Accent platine
        accent: {
          DEFAULT: '#C9CED6',
          light: '#EEF0F3',
          tint: 'rgba(201, 206, 214, 0.07)', // fond d'élément sélectionné (0.07 à 0.10)
          'tint-strong': 'rgba(201, 206, 214, 0.10)',
        },

        // États : couleur du texte (DEFAULT), fond de badge/alerte (bg) et bordure (border)
        success: {
          DEFAULT: '#A9D3B6',
          bg: 'rgba(169, 211, 182, 0.07)',
          border: 'rgba(169, 211, 182, 0.30)',
        },
        error: {
          DEFAULT: '#EBA79E',
          bg: 'rgba(235, 167, 158, 0.07)',
          border: 'rgba(235, 167, 158, 0.45)',
        },
        warning: {
          DEFAULT: '#E6C27F',
          bg: 'rgba(230, 194, 127, 0.07)',
          border: 'rgba(230, 194, 127, 0.32)',
        },
        info: {
          DEFAULT: '#AFC1D6',
          bg: 'rgba(175, 193, 214, 0.07)',
          border: 'rgba(175, 193, 214, 0.32)',
        },
        market: {
          down: '#E3A49C',
          'down-bg': 'rgba(227, 164, 156, 0.10)',
          up: '#C9CED6',
          'up-bg': 'rgba(201, 206, 214, 0.10)',
        },
      },

      // ---------- 2. Typographie ----------
      // Polices chargées depuis Google Fonts dans src/index.html.
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'], // titres
        body: ['Manrope', 'system-ui', 'sans-serif'], // texte & UI
        sans: ['Manrope', 'system-ui', 'sans-serif'], // police par défaut de Tailwind = Manrope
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
      // rounded-full (9999px) de Tailwind sert pour radius-full (avatars, puces, boutons de lecture).
      borderRadius: {
        xs: '2px', // boutons, étiquettes de niveau, tags
        sm: '4px', // cartes landing, squelettes, barres
        md: '6px', // cartes app, champs, alertes, tableaux, menus
        lg: '10px', // modales, lecteur vidéo, sommaire
        pill: '13px', // badges
        chip: '20px', // chips de filtre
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
        'btn-hover': '0 10px 28px -12px rgba(238, 240, 243, 0.6)',
        'card-hover': '0 24px 50px -30px #000',
        featured: '0 40px 80px -40px rgba(0, 0, 0, 0.9)',
        menu: '0 24px 60px -20px #000',
        toast: '0 20px 50px -20px #000',
        modal: '0 40px 100px -30px #000',
        'ring-input': '0 0 0 3px rgba(201, 206, 214, 0.20)',
        'ring-input-error': '0 0 0 3px rgba(235, 167, 158, 0.20)',
        'play-halo': '0 0 0 10px rgba(201, 206, 214, 0.12)',
      },
      backdropBlur: {
        overlay: '6px', // fond des modales
        glass: '14px', // header fixe
      },
      outlineOffset: {
        focus: '3px',
      },

      // ---------- 6. Animations ----------
      transitionTimingFunction: {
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
