import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ContactRequest,
  ContactRequestCreated,
  ContactRequestFilters,
  ContactRequestInput,
  ContactStatus,
  CreateAccountFromRequest,
  Paginated,
  StudentCreatedResponse,
} from '../models';
import { toHttpParams } from './http-params.util';

/** Demandes d'inscription : envoi public depuis la vitrine, traitement par l'administrateur. */
@Injectable({ providedIn: 'root' })
export class ContactRequestService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contact-requests`;

  /** POST /contact-requests (public, 5 envois par heure et par IP). */
  create(request: ContactRequestInput): Observable<ContactRequestCreated> {
    return this.http.post<ContactRequestCreated>(this.url, request);
  }

  /** GET /contact-requests?status=&level=&search=&page=&limit= (ADMIN). */
  getAll(filters: ContactRequestFilters = {}): Observable<Paginated<ContactRequest>> {
    return this.http.get<Paginated<ContactRequest>>(this.url, { params: toHttpParams(filters) });
  }

  /** GET /contact-requests/:id (ADMIN). */
  getById(id: string): Observable<ContactRequest> {
    return this.http.get<ContactRequest>(`${this.url}/${id}`);
  }

  /** PATCH /contact-requests/:id/status (ADMIN). */
  updateStatus(id: string, status: ContactStatus): Observable<ContactRequest> {
    return this.http.patch<ContactRequest>(`${this.url}/${id}/status`, { status });
  }

  /** DELETE /contact-requests/:id (ADMIN). */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** POST /contact-requests/:id/create-account (ADMIN, demande ACCEPTED). */
  createAccount(id: string, body: CreateAccountFromRequest): Observable<StudentCreatedResponse> {
    return this.http.post<StudentCreatedResponse>(`${this.url}/${id}/create-account`, body);
  }
}
