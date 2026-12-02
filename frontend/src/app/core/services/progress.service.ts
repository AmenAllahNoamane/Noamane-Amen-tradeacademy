import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Progress, ProgressSummary } from '../models';

/** Progression de l'apprenant connecté (rôle STUDENT). */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /** GET /progress — pourcentage par formation + dernière leçon consultée. */
  getMine(): Observable<ProgressSummary> {
    return this.http.get<ProgressSummary>(`${this.api}/progress`);
  }

  /** POST /lessons/:id/complete — marque la leçon comme terminée. */
  markComplete(lessonId: string): Observable<Progress> {
    return this.http.post<Progress>(`${this.api}/lessons/${lessonId}/complete`, {});
  }

  /** DELETE /lessons/:id/complete — annule « terminée ». */
  unmarkComplete(lessonId: string): Observable<Progress> {
    return this.http.delete<Progress>(`${this.api}/lessons/${lessonId}/complete`);
  }
}
