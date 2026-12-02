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
