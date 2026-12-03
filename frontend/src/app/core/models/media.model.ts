import { Lesson } from './lesson.model';

// GET /lessons/:id/media-token : la balise <video> ne peut pas envoyer l'en-tête Authorization,
// on obtient donc un jeton court (5 min, une seule leçon) placé dans l'URL (?token=...).
export interface MediaToken {
  token: string;
  /** Durée de validité en secondes. */
  expiresIn: number;
  /** URL relative de la vidéo (ex. /api/media/<id>/stream?token=...), null si pas de vidéo. */
  videoUrl: string | null;
  /** URL relative du PDF, null si pas de PDF. */
  pdfUrl: string | null;
}

/** Type de fichier d'une leçon : c'est aussi le nom du champ multipart attendu par Multer. */
export type MediaKind = 'video' | 'pdf';

/**
 * Étapes d'un import (POST /lessons/:id/video ou /pdf) suivies par l'interface :
 * - progress : pourcentage déjà envoyé (0 à 100) ;
 * - done     : réponse de l'API = la leçon mise à jour (videoPath / pdfPath renseigné).
 */
export type UploadEvent = { type: 'progress'; percent: number } | { type: 'done'; lesson: Lesson };
