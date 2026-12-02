// Formation (collection Course), rattachée à un niveau.
import { LevelNumber, LevelRef } from './level.model';

export interface Course {
  _id: string;
  title: string;
  description: string;
  /** Niveau peuplé (avec son prix de 6 mois). */
  level: LevelRef & { price: number };
  isPublished: boolean;
  /** Présent uniquement pour un apprenant connecté : niveau insuffisant ou inscription expirée. */
  isLocked?: boolean;
  /** Présent uniquement dans GET /courses/:id. */
  moduleCount?: number;
  createdAt: string;
  updatedAt: string;
}

/** Filtres de GET /courses. */
export interface CourseFilters {
  level?: LevelNumber;
  published?: boolean;
  search?: string;
}

/** POST /courses (title et level obligatoires) ; PUT /courses/:id accepte un objet partiel. */
export interface CourseInput {
  title: string;
  description?: string;
  level: LevelNumber; // numéro du niveau, pas son _id
  isPublished?: boolean;
}
