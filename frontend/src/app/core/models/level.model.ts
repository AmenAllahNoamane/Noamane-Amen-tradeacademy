// Niveau de formation (collection Level). Les dates arrivent en texte ISO dans le JSON.

/** Numéro de niveau : 1 = Débutant, 2 = Intermédiaire, 3 = Avancé. */
export type LevelNumber = 1 | 2 | 3;

export interface Level {
  _id: string;
  number: LevelNumber;
  title: string;
  description: string;
  /** Tarif pour 6 mois. */
  price: number;
  /** Tarif pour 1 an. */
  yearlyPrice: number;
  /** Points forts affichés sur la carte du niveau. */
  features: string[];
  /** Champs calculés, présents seulement dans GET /levels (liste). */
  courseCount?: number;
  lessonCount?: number;
  totalLessonCount?: number;
  createdAt: string;
  updatedAt: string;
}

/** Niveau « peuplé » dans un autre document (formation, inscription). */
export interface LevelRef {
  _id: string;
  number: LevelNumber;
  title: string;
}

/** PUT /levels/:id — mise à jour partielle (le numéro n'est pas modifiable). */
export type LevelUpdate = Partial<Pick<Level, 'title' | 'description' | 'price' | 'yearlyPrice' | 'features'>>;
