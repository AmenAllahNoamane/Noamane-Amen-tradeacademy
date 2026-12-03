import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * Option attachée à UNE requête HTTP (HttpContext) et lue par errorInterceptor.
 * true → pas de toast pour un 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED : la page qui a fait l'appel
 * affiche elle-même un message adapté (formation verrouillée, redirection vers « accès verrouillé »).
 * Valeur par défaut : false (toast affiché).
 */
export const SILENT_ACCESS_ERRORS = new HttpContextToken<boolean>(() => false);

/** Raccourci : http.get(url, { context: silentAccessErrors() }). */
export function silentAccessErrors(): HttpContext {
  return new HttpContext().set(SILENT_ACCESS_ERRORS, true);
}
