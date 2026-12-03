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

// ---------------------------------------------------------------------------
// Données de démonstration pour les graphiques du tableau de bord admin (issue #45).
// Toutes les adresses sont en demo.*@example.com (domaine réservé, fictif) : le seed les
// retrouve par leur e-mail et ne les crée qu'une fois. Les comptes existants ne sont jamais modifiés.
// Les dates sont RELATIVES au jour de la première exécution du seed :
// - weeksAgo : âge de l'inscription en semaines (0 = cette semaine), pour la courbe sur 12 semaines ;
// - expiresInDays : si présent, l'accès (6 mois) se termine dans ce nombre de jours (liste « accès qui expirent ») ;
// - completedLessons : nombre de leçons terminées (dans l'ordre du catalogue accessible), pour la progression.
// ---------------------------------------------------------------------------
export const demoStudents = [
  { firstName: 'Ines', lastName: 'Mansour', email: 'demo.ines.mansour@example.com', levelNumber: 1, weeksAgo: 11, completedLessons: 6 },
  { firstName: 'Omar', lastName: 'Jaziri', email: 'demo.omar.jaziri@example.com', levelNumber: 2, weeksAgo: 10, completedLessons: 12 },
  { firstName: 'Nour', lastName: 'Chebbi', email: 'demo.nour.chebbi@example.com', levelNumber: 1, weeksAgo: 9, completedLessons: 3 },
  { firstName: 'Amine', lastName: 'Belhadj', email: 'demo.amine.belhadj@example.com', levelNumber: 3, weeksAgo: 9, completedLessons: 18 },
  { firstName: 'Rania', lastName: 'Kefi', email: 'demo.rania.kefi@example.com', levelNumber: 2, weeksAgo: 7, completedLessons: 9 },
  { firstName: 'Mehdi', lastName: 'Sassi', email: 'demo.mehdi.sassi@example.com', levelNumber: 1, weeksAgo: 6, completedLessons: 5 },
  { firstName: 'Sana', lastName: 'Hamdi', email: 'demo.sana.hamdi@example.com', levelNumber: 1, weeksAgo: 5, completedLessons: 2 },
  { firstName: 'Bilel', lastName: 'Riahi', email: 'demo.bilel.riahi@example.com', levelNumber: 2, weeksAgo: 4, completedLessons: 7 },
  { firstName: 'Yosra', lastName: 'Ayari', email: 'demo.yosra.ayari@example.com', levelNumber: 3, weeksAgo: 3, completedLessons: 10 },
  { firstName: 'Hamza', lastName: 'Toumi', email: 'demo.hamza.toumi@example.com', levelNumber: 1, weeksAgo: 2, completedLessons: 1 },
  { firstName: 'Lina', lastName: 'Dridi', email: 'demo.lina.dridi@example.com', levelNumber: 2, weeksAgo: 1, completedLessons: 0 },
  { firstName: 'Walid', lastName: 'Karray', email: 'demo.walid.karray@example.com', levelNumber: 1, weeksAgo: 1, completedLessons: 2 },
  // Accès qui se terminent dans les 60 prochains jours (inscriptions plus anciennes, hors courbe).
  { firstName: 'Mariem', lastName: 'Zouari', email: 'demo.mariem.zouari@example.com', levelNumber: 1, expiresInDays: 9, completedLessons: 8 },
  { firstName: 'Fares', lastName: 'Ghanmi', email: 'demo.fares.ghanmi@example.com', levelNumber: 2, expiresInDays: 24, completedLessons: 14 },
  { firstName: 'Asma', lastName: 'Bouzid', email: 'demo.asma.bouzid@example.com', levelNumber: 3, expiresInDays: 41, completedLessons: 20 },
  { firstName: 'Skander', lastName: 'Labidi', email: 'demo.skander.labidi@example.com', levelNumber: 2, expiresInDays: 55, completedLessons: 4 },
];

// Demandes d'inscription fictives réparties sur 12 semaines, avec les 4 statuts.
export const demoContactRequests = [
  { fullName: 'Aziz Fourati', email: 'demo.request01@example.com', desiredLevel: 1, status: 'NEW', daysAgo: 1 },
  { fullName: 'Molka Ben Amor', email: 'demo.request02@example.com', desiredLevel: 2, status: 'NEW', daysAgo: 3 },
  { fullName: 'Khalil Mejri', email: 'demo.request03@example.com', desiredLevel: 3, status: 'NEW', daysAgo: 6 },
  { fullName: 'Emna Gharsallah', email: 'demo.request04@example.com', desiredLevel: 1, status: 'IN_PROGRESS', daysAgo: 9 },
  { fullName: 'Achraf Khelifi', email: 'demo.request05@example.com', desiredLevel: 2, status: 'IN_PROGRESS', daysAgo: 15 },
  { fullName: 'Chaima Jendoubi', email: 'demo.request06@example.com', desiredLevel: 1, status: 'ACCEPTED', daysAgo: 22 },
  { fullName: 'Youssef Haddad', email: 'demo.request07@example.com', desiredLevel: 2, status: 'ACCEPTED', daysAgo: 30 },
  { fullName: 'Oumaima Sfaxi', email: 'demo.request08@example.com', desiredLevel: 3, status: 'ACCEPTED', daysAgo: 41 },
  { fullName: 'Nizar Ouertani', email: 'demo.request09@example.com', desiredLevel: 1, status: 'REJECTED', daysAgo: 48 },
  { fullName: 'Hiba Trabelsi', email: 'demo.request10@example.com', desiredLevel: 2, status: 'ACCEPTED', daysAgo: 57 },
  { fullName: 'Rami Baccar', email: 'demo.request11@example.com', desiredLevel: 1, status: 'REJECTED', daysAgo: 66 },
  { fullName: 'Sirine Maalej', email: 'demo.request12@example.com', desiredLevel: 2, status: 'ACCEPTED', daysAgo: 79 },
];
