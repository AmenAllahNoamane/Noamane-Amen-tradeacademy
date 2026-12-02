import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Level, LevelUpdate } from '../models';

/** Niveaux et tarifs (lecture publique, modification par l'administrateur). */
@Injectable({ providedIn: 'root' })
export class LevelService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/levels`;

  /** GET /levels — les 3 niveaux avec leurs compteurs (public). */
  getAll(): Observable<Level[]> {
    return this.http.get<Level[]>(this.url);
  }

  /** GET /levels/:id */
  getById(id: string): Observable<Level> {
    return this.http.get<Level>(`${this.url}/${id}`);
  }

  /** PUT /levels/:id (ADMIN) — mise à jour partielle. */
  update(id: string, changes: LevelUpdate): Observable<Level> {
    return this.http.put<Level>(`${this.url}/${id}`, changes);
  }
}
