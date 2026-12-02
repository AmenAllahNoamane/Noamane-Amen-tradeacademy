// Leçon d'un module (collection Lesson) : vidéo et/ou PDF.

/** Leçon telle qu'elle apparaît dans la liste des modules (GET /courses/:id/modules). */
export interface LessonSummary {
  _id: string;
  title: string;
  durationSeconds: number;
  order: number;
  hasVideo: boolean;
  hasPdf: boolean;
  /** Apprenant uniquement. */
  completed?: boolean;
  /** Administrateur uniquement. */
  description?: string;
  videoPath?: string | null;
  pdfPath?: string | null;
}

/**
 * Leçon complète.
 * - GET /lessons/:id : module = { _id, title }, course, previous/nextLessonId, hasVideo/hasPdf.
 * - Routes CRUD (admin) : document brut, module = identifiant, videoPath/pdfPath.
 */
export interface Lesson {
  _id: string;
  title: string;
  description: string;
  durationSeconds: number;
  order: number;
  module: string | { _id: string; title: string };
  hasVideo?: boolean;
  hasPdf?: boolean;
  videoPath?: string | null;
  pdfPath?: string | null;
  /** GET /lessons/:id uniquement ; level = numéro du niveau de la formation. */
  course?: { _id: string; title: string; level: number };
  previousLessonId?: string | null;
  nextLessonId?: string | null;
  completed?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** POST /modules/:moduleId/lessons (title obligatoire) ; PUT /lessons/:id (au moins un champ, sans order). */
export interface LessonInput {
  title: string;
  description?: string;
  durationSeconds?: number;
  order?: number;
}
