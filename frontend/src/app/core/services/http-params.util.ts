import { HttpParams } from '@angular/common/http';

/**
 * Transforme un objet de filtres en paramètres d'URL (?level=2&search=ali).
 * Les valeurs vides (undefined, null, '') sont ignorées : on n'envoie que les filtres remplis.
 * Utilisé par les services (courses, users, contact-requests).
 */
export function toHttpParams(filters: object = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      params = params.set(key, String(value)); // HttpParams est immuable : set() renvoie une copie
    }
  }
  return params;
}
