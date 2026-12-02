import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Stats } from '../models';

/** Compteurs du tableau de bord administrateur. */
@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);

  /** GET /stats (ADMIN). */
  get(): Observable<Stats> {
    return this.http.get<Stats>(`${environment.apiUrl}/stats`);
  }
}
