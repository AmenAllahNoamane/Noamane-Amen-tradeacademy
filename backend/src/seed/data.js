// Données de démonstration (fictives) insérées par le seed.
// Structure : niveau → formations → modules → leçons.

export const levels = [
  {
    number: 1,
    title: 'Débutant',
    description: 'Poser des bases solides et comprendre ce que vous voyez sur un graphique.',
    price: 450, // 6 mois
    yearlyPrice: 680, // 1 an (≈ 2 × 6 mois − 25 %)
    features: ['Vidéos et supports PDF', 'Gestion du risque : les fondamentaux', 'Suivi de progression'],
    courses: [
      {
        title: 'Comprendre les marchés financiers',
        description: 'Actions, Forex, matières premières, cryptomonnaies : qui achète, qui vend et pourquoi.',
        modules: [
          {
            title: 'Les acteurs du marché',
            lessons: [
              { title: 'Qu’est-ce qu’un marché financier ?', durationSeconds: 540 },
              { title: 'Brokers, banques et traders particuliers', durationSeconds: 660 },
            ],
          },
          {
            title: 'Passer ses premiers ordres',
            lessons: [
              { title: 'Ordres au marché et ordres limites', durationSeconds: 720 },
              { title: 'Spread, commissions et effet de levier', durationSeconds: 840 },
            ],
          },
        ],
      },
      {
        title: 'Lire un graphique',
        description: 'Chandeliers japonais, unités de temps et premières tendances.',
        modules: [
          {
            title: 'Les chandeliers japonais',
            lessons: [
              { title: 'Anatomie d’une bougie', durationSeconds: 480 },
              { title: 'Les figures de retournement simples', durationSeconds: 900 },
            ],
          },
          {
            title: 'Tendances et unités de temps',
            lessons: [
              { title: 'Identifier une tendance', durationSeconds: 780 },
              { title: 'Choisir son unité de temps', durationSeconds: 600 },
            ],
          },
        ],
      },
    ],
  },
  {
    number: 2,
    title: 'Intermédiaire',
    description: 'Construire votre méthode d’analyse et votre premier plan de trading.',
    price: 890,
    yearlyPrice: 1340,
    features: ['Tout le niveau Débutant', 'Price action, indicateurs, psychologie', 'Plan de trading guidé'],
    courses: [
      {
        title: 'Analyse technique',
        description: 'Supports, résistances et indicateurs pour construire un plan de trading.',
        modules: [
          {
            title: 'Supports et résistances',
            lessons: [
              { title: 'Tracer des niveaux clés', durationSeconds: 900 },
              { title: 'Cassures et faux signaux', durationSeconds: 1020 },
            ],
          },
          {
            title: 'Les indicateurs techniques',
            lessons: [
              { title: 'Moyennes mobiles', durationSeconds: 840 },
              { title: 'RSI et MACD', durationSeconds: 1080 },
            ],
          },
        ],
      },
      {
        title: 'Gestion du risque',
        description: 'Protéger son capital : taille de position, stop-loss et ratio rendement/risque.',
        modules: [
          {
            title: 'Protéger son capital',
            lessons: [
              { title: 'Placer un stop-loss', durationSeconds: 720 },
              { title: 'Calculer la taille de position', durationSeconds: 960 },
            ],
          },
          {
            title: 'Le plan de trading',
            lessons: [
              { title: 'Le ratio rendement/risque', durationSeconds: 660 },
              { title: 'Tenir un journal de trading', durationSeconds: 600 },
            ],
          },
        ],
      },
    ],
  },
  {
    number: 3,
    title: 'Avancé',
    description: 'Maîtriser la structure de marché, le sizing et l’évaluation de vos performances.',
    price: 1490,
    yearlyPrice: 2240,
    features: ['Les niveaux 1 et 2 inclus', 'Stratégies swing et intraday', 'Backtest et journal de performance'],
    courses: [
      {
        title: 'Stratégies avancées',
        description: 'Price action, confluences et trading multi-unités de temps.',
        modules: [
          {
            title: 'Price action',
            lessons: [
              { title: 'Structure de marché', durationSeconds: 1200 },
              { title: 'Zones d’offre et de demande', durationSeconds: 1320 },
            ],
          },
          {
            title: 'Analyse multi-unités de temps',
            lessons: [
              { title: 'Aligner les tendances', durationSeconds: 1080 },
              { title: 'Affiner ses entrées', durationSeconds: 1140 },
            ],
          },
        ],
      },
      {
        title: 'Psychologie et analyse fondamentale',
        description: 'Maîtriser ses émotions et intégrer les annonces économiques.',
        modules: [
          {
            title: 'Psychologie du trader',
            lessons: [
              { title: 'Peur, avidité et discipline', durationSeconds: 900 },
              { title: 'Gérer une série de pertes', durationSeconds: 780 },
            ],
          },
          {
            title: 'Analyse fondamentale',
            lessons: [
              { title: 'Le calendrier économique', durationSeconds: 840 },
              { title: 'Taux d’intérêt et banques centrales', durationSeconds: 1260 },
            ],
          },
        ],
      },
    ],
  },
];

// Un apprenant de test par niveau (téléphones fictifs).
export const students = [
  { firstName: 'Yassine', lastName: 'Ben Ali', email: 'apprenant1@tradeacademy.local', phone: '+216 20 000 001', levelNumber: 1 },
  { firstName: 'Salma', lastName: 'Trabelsi', email: 'apprenant2@tradeacademy.local', phone: '+216 20 000 002', levelNumber: 2 },
  { firstName: 'Karim', lastName: 'Gharbi', email: 'apprenant3@tradeacademy.local', phone: '+216 20 000 003', levelNumber: 3 },
];
