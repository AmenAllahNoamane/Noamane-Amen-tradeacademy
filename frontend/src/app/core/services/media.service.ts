import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Lesson, MediaToken } from '../models';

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

  /** GET /lessons/:id/media-token → { token, expiresIn, videoUrl, pdfUrl }. */
  getToken(lessonId: string): Observable<MediaToken> {
    return this.http.get<MediaToken>(`${this.api}/lessons/${lessonId}/media-token`);
  }

  /** POST /lessons/:id/video (ADMIN) — 500 Mo maximum. */
  uploadVideo(lessonId: string, file: File): Observable<Lesson> {
    return this.http.post<Lesson>(`${this.api}/lessons/${lessonId}/video`, this.toFormData('video', file));
  }

  /** POST /lessons/:id/pdf (ADMIN) — 20 Mo maximum. */
  uploadPdf(lessonId: string, file: File): Observable<Lesson> {
    return this.http.post<Lesson>(`${this.api}/lessons/${lessonId}/pdf`, this.toFormData('pdf', file));
  }

  /** DELETE /lessons/:id/video (ADMIN) → leçon mise à jour. */
  deleteVideo(lessonId: string): Observable<Lesson> {
    return this.http.delete<Lesson>(`${this.api}/lessons/${lessonId}/video`);
  }

  /** DELETE /lessons/:id/pdf (ADMIN) → leçon mise à jour. */
  deletePdf(lessonId: string): Observable<Lesson> {
    return this.http.delete<Lesson>(`${this.api}/lessons/${lessonId}/pdf`);
  }

  // Le navigateur ajoute lui-même l'en-tête Content-Type multipart avec sa « boundary » :
  // il ne faut surtout pas le fixer à la main.
  private toFormData(field: 'video' | 'pdf', file: File): FormData {
    const formData = new FormData();
    formData.append(field, file);
    return formData;
  }
}
