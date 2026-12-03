import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { silentAccessErrors } from '../interceptors/http-context.tokens';
import { Lesson, LessonInput } from '../models';

/** Lecture et CRUD des leçons. Les fichiers (vidéo, PDF) sont gérés par MediaService. */
@Injectable({ providedIn: 'root' })
export class LessonService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /**
   * GET /lessons/:id — 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED si l'apprenant n'y a pas droit.
   * Pas de toast pour ces refus : le lecteur redirige vers la page « accès verrouillé ».
   */
  getById(id: string): Observable<Lesson> {
    return this.http.get<Lesson>(`${this.api}/lessons/${id}`, { context: silentAccessErrors() });
  }

  /** POST /modules/:moduleId/lessons (ADMIN). */
  create(moduleId: string, lesson: LessonInput): Observable<Lesson> {
    return this.http.post<Lesson>(`${this.api}/modules/${moduleId}/lessons`, lesson);
  }

  /** PUT /lessons/:id (ADMIN) — partiel, sans l'ordre. */
  update(id: string, changes: Partial<Omit<LessonInput, 'order'>>): Observable<Lesson> {
    return this.http.put<Lesson>(`${this.api}/lessons/${id}`, changes);
  }

  /** DELETE /lessons/:id (ADMIN). */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/lessons/${id}`);
  }

  /** PUT /modules/:moduleId/lessons/order (ADMIN). */
  reorder(moduleId: string, lessonIds: string[]): Observable<Lesson[]> {
    return this.http.put<Lesson[]>(`${this.api}/modules/${moduleId}/lessons/order`, { lessonIds });
  }
}
