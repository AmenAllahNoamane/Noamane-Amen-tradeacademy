import { HttpErrorResponse } from '@angular/common/http';

import { ApiError } from '../models';

/** Message affiché quand l'API ne répond pas (backend arrêté, réseau coupé, erreur 5xx). */
export const SERVER_UNREACHABLE_MESSAGE = 'Serveur injoignable. Réessayez dans quelques instants.';

/**
 * Lit le corps d'une erreur HTTP au format de l'API ({ message, code?, details? }).
 * Renvoie null si la réponse n'est pas au format attendu (ex. pas de réponse du tout).
 */
export function readApiError(error: unknown): ApiError | null {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error.message === 'string') {
    return error.error as ApiError;
  }
  return null;
}

/** Message lisible pour l'utilisateur : celui de l'API si possible, sinon un message générique. */
export function apiErrorMessage(error: unknown, fallback = 'Une erreur est survenue.'): string {
  if (error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500)) {
    return SERVER_UNREACHABLE_MESSAGE;
  }
  return readApiError(error)?.message ?? fallback;
}
