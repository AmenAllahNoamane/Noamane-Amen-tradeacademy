import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  EmailAvailability,
  Paginated,
  StudentCreatedResponse,
  TemporaryPasswordResponse,
  User,
  UserCreate,
  UserDetail,
  UserFilters,
  UserListItem,
  UserUpdate,
} from '../models';
import { toHttpParams } from './http-params.util';

/** CRUD des apprenants (toutes les routes sont réservées à l'administrateur). */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  /** GET /users?search=&level=&status=&page=&limit= → liste paginée. */
  getAll(filters: UserFilters = {}): Observable<Paginated<UserListItem>> {
    return this.http.get<Paginated<UserListItem>>(this.url, { params: toHttpParams(filters) });
  }

  /** GET /users/:id → apprenant + historique des inscriptions. */
  getById(id: string): Observable<UserDetail> {
    return this.http.get<UserDetail>(`${this.url}/${id}`);
  }

  /** POST /users → compte + première inscription + mot de passe temporaire (affiché une fois). */
  create(user: UserCreate): Observable<StudentCreatedResponse> {
    return this.http.post<StudentCreatedResponse>(this.url, user);
  }

  /** PUT /users/:id — identité et/ou activation (isActive). */
  update(id: string, changes: UserUpdate): Observable<User> {
    return this.http.put<User>(`${this.url}/${id}`, changes);
  }

  /** DELETE /users/:id — suppression logique (204). */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** POST /users/:id/reset-password → nouveau mot de passe temporaire. */
  resetPassword(id: string): Observable<TemporaryPasswordResponse> {
    return this.http.post<TemporaryPasswordResponse>(`${this.url}/${id}/reset-password`, {});
  }

  /**
   * GET /users/check-email?email=&excludeId= → true si l'e-mail est libre.
   * excludeId : en modification, l'e-mail actuel de l'apprenant ne compte pas comme « pris ».
   * Utilisé par le validateur asynchrone uniqueEmailValidator.
   */
  checkEmail(email: string, excludeId?: string): Observable<boolean> {
    let params = new HttpParams().set('email', email);
    if (excludeId) {
      params = params.set('excludeId', excludeId);
    }
    return this.http
      .get<EmailAvailability>(`${this.url}/check-email`, { params })
      .pipe(map((response) => response.available));
  }
}
