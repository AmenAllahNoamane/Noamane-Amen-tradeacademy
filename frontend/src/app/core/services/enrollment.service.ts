import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Enrollment, EnrollmentUpdate, RenewRequest } from '../models';

/** Inscriptions d'un apprenant : correction et renouvellement (ADMIN). */
@Injectable({ providedIn: 'root' })
export class EnrollmentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  /** PUT /users/:id/enrollment — corrige l'inscription la plus récente (endDate recalculée). */
  update(userId: string, changes: EnrollmentUpdate): Observable<Enrollment> {
    return this.http.put<Enrollment>(`${this.url}/${userId}/enrollment`, changes);
  }

  /** POST /users/:id/enrollment/renew — nouvelle période (200, ou 201 si première inscription). */
  renew(userId: string, body: RenewRequest): Observable<Enrollment> {
    return this.http.post<Enrollment>(`${this.url}/${userId}/enrollment/renew`, body);
  }
}
