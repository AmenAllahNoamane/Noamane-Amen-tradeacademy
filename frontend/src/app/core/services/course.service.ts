import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Course, CourseFilters, CourseInput } from '../models';
import { toHttpParams } from './http-params.util';

/** CRUD des formations. */
@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/courses`;

  /** GET /courses?level=&published=&search= — un apprenant reçoit aussi isLocked. */
  getAll(filters: CourseFilters = {}): Observable<Course[]> {
    return this.http.get<Course[]>(this.url, { params: toHttpParams(filters) });
  }

  /** GET /courses/:id (avec moduleCount). */
  getById(id: string): Observable<Course> {
    return this.http.get<Course>(`${this.url}/${id}`);
  }

  /** POST /courses (ADMIN). */
  create(course: CourseInput): Observable<Course> {
    return this.http.post<Course>(this.url, course);
  }

  /** PUT /courses/:id (ADMIN) — partiel, ex. { isPublished: false }. */
  update(id: string, changes: Partial<CourseInput>): Observable<Course> {
    return this.http.put<Course>(`${this.url}/${id}`, changes);
  }

  /** DELETE /courses/:id (ADMIN) — 204 sans corps. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
