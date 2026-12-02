// Progression d'un apprenant (collection Progress).
import { LevelRef } from './level.model';

/** Ligne de progression sur une leçon (POST/DELETE /lessons/:id/complete). */
export interface Progress {
  _id: string;
  user: string;
  lesson: string;
  completed: boolean;
  completedAt: string | null;
  lastViewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Progression par formation (GET /progress). */
export interface CourseProgress {
  course: { _id: string; title: string; level: LevelRef };
  completedLessons: number;
  totalLessons: number;
  /** Entier de 0 à 100. */
  percent: number;
  /** true si l'inscription a expiré. */
  isLocked: boolean;
}

/** GET /progress — résumé de l'apprenant connecté. */
export interface ProgressSummary {
  courses: CourseProgress[];
  /** Dernière leçon consultée (bouton « Reprendre »), null si aucune. */
  lastLessonViewed: { _id: string; title: string; courseId: string } | null;
}
