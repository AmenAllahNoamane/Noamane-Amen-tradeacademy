import { HttpErrorResponse } from '@angular/common/http';

import { AccessCode, ApiError } from '../models';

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

/**
 * Code de refus « contenu verrouillé » d'une erreur 403 (LEVEL_LOCKED ou ENROLLMENT_EXPIRED),
 * sinon null. Sert aux pages qui affichent leur propre message au lieu d'un simple toast.
 */
export function lockedAccessCode(error: unknown): Extract<AccessCode, 'LEVEL_LOCKED' | 'ENROLLMENT_EXPIRED'> | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403) return null;
  const code = readApiError(error)?.code;
  return code === 'LEVEL_LOCKED' || code === 'ENROLLMENT_EXPIRED' ? code : null;
}
