import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, filter, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { silentAccessErrors } from '../interceptors/http-context.tokens';
import { Lesson, MediaKind, MediaToken, UploadEvent } from '../models';

/** Limites d'import du serveur (backend/src/middlewares/upload.js), rappelées dans l'interface. */
export const MEDIA_LIMITS: Record<MediaKind, { label: string; mimeType: string; maxSizeMb: number }> = {
  video: { label: 'MP4', mimeType: 'video/mp4', maxSizeMb: 500 },
  pdf: { label: 'PDF', mimeType: 'application/pdf', maxSizeMb: 20 },
};

/**
 * Médias des leçons.
 * Lecture : la balise <video> n'envoie pas l'en-tête Authorization. On demande donc un jeton de média
 * (5 min, une leçon) puis on utilise l'URL /api/media/:lessonId/stream?token=... comme src.
 * Import (ADMIN) : envoi multipart/form-data, champ « video » ou « pdf » (attendu par Multer).
 */
@Injectable({ providedIn: 'root' })
export class MediaService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /**
   * GET /lessons/:id/media-token → { token, expiresIn, videoUrl, pdfUrl }.
   * Un refus de niveau/inscription (403) est géré par le lecteur de leçon : pas de toast.
   */
  getToken(lessonId: string): Observable<MediaToken> {
    return this.http.get<MediaToken>(`${this.api}/lessons/${lessonId}/media-token`, { context: silentAccessErrors() });
  }

  /**
   * POST /lessons/:id/video (500 Mo max) ou /lessons/:id/pdf (20 Mo max) — ADMIN, avec progression.
   * reportProgress + observe: 'events' : HttpClient émet TOUS les événements de la requête
   * (envoi en cours, réponse…) au lieu de la seule réponse finale. On ne garde que :
   * - UploadProgress → { type: 'progress', percent } ;
   * - Response       → { type: 'done', lesson }.
   * Se désabonner (unsubscribe) annule l'envoi en cours.
   */
  upload(lessonId: string, kind: MediaKind, file: File): Observable<UploadEvent> {
    return this.http
      .post<Lesson>(`${this.api}/lessons/${lessonId}/${kind}`, this.toFormData(kind, file), {
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        map((event: HttpEvent<Lesson>): UploadEvent | null => {
          if (event.type === HttpEventType.UploadProgress) {
            // total peut être inconnu : on utilise alors la taille du fichier.
            const total = event.total ?? file.size;
            return { type: 'progress', percent: total ? Math.round((100 * event.loaded) / total) : 0 };
          }
          if (event.type === HttpEventType.Response && event.body) {
            return { type: 'done', lesson: event.body };
          }
          return null; // autres événements (Sent, ResponseHeader…) : ignorés
        }),
        filter((event): event is UploadEvent => event !== null),
      );
  }

  /** DELETE /lessons/:id/video ou /lessons/:id/pdf (ADMIN) → leçon mise à jour. */
  remove(lessonId: string, kind: MediaKind): Observable<Lesson> {
    return this.http.delete<Lesson>(`${this.api}/lessons/${lessonId}/${kind}`);
  }

  // Le navigateur ajoute lui-même l'en-tête Content-Type multipart avec sa « boundary » :
  // il ne faut surtout pas le fixer à la main.
  private toFormData(field: MediaKind, file: File): FormData {
    const formData = new FormData();
    formData.append(field, file);
    return formData;
  }
}
