import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { silentAccessErrors } from '../interceptors/http-context.tokens';
import { CourseModule, CourseModules, ModuleInput } from '../models';

/** CRUD des modules (chapitres) d'une formation. */
@Injectable({ providedIn: 'root' })
export class ModuleService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /**
   * GET /courses/:courseId/modules → formation + modules avec leurs leçons.
   * 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED pour un apprenant sans accès : pas de toast
   * (SILENT_ACCESS_ERRORS), CourseStore affiche à la place la formation comme verrouillée.
   */
  getByCourse(courseId: string): Observable<CourseModules> {
    return this.http.get<CourseModules>(`${this.api}/courses/${courseId}/modules`, { context: silentAccessErrors() });
  }

  /** POST /courses/:courseId/modules (ADMIN). */
  create(courseId: string, module: ModuleInput): Observable<CourseModule> {
    return this.http.post<CourseModule>(`${this.api}/courses/${courseId}/modules`, module);
  }

  /** PUT /modules/:id (ADMIN) — seul le titre se modifie ici. */
  update(id: string, title: string): Observable<CourseModule> {
    return this.http.put<CourseModule>(`${this.api}/modules/${id}`, { title });
  }

  /** DELETE /modules/:id (ADMIN). */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/modules/${id}`);
  }

  /** PUT /courses/:courseId/modules/order (ADMIN) — tous les identifiants dans le nouvel ordre. */
  reorder(courseId: string, moduleIds: string[]): Observable<CourseModule[]> {
    return this.http.put<CourseModule[]>(`${this.api}/courses/${courseId}/modules/order`, { moduleIds });
  }
}
