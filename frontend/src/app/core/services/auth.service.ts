import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ChangePasswordRequest, LoginRequest, LoginResponse, Me, MessageResponse, UpdateMeRequest } from '../models';

/**
 * Appels HTTP de l'authentification. Ce service ne garde AUCUN état :
 * c'est AuthStore qui mémorise le jeton et l'utilisateur connecté.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  /** POST /auth/login → { token, user } (401 si identifiants incorrects). */
  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.url}/login`, credentials);
  }

  /** GET /auth/me → profil + inscription la plus récente. */
  me(): Observable<Me> {
    return this.http.get<Me>(`${this.url}/me`);
  }

  /** PATCH /auth/me → profil mis à jour (prénom, nom, téléphone) + inscription, comme GET /auth/me. */
  updateMe(body: UpdateMeRequest): Observable<Me> {
    return this.http.patch<Me>(`${this.url}/me`, body);
  }

  /** POST /auth/change-password → remet mustChangePassword à false côté serveur. */
  changePassword(body: ChangePasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.url}/change-password`, body);
  }
}
