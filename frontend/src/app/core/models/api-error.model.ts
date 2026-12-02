// Format UNIQUE des erreurs renvoyées par l'API : { message, code?, details? }.

/** Codes stables envoyés par le backend avec certains 403 (le message, lui, peut changer). */
export type AccessCode = 'LEVEL_LOCKED' | 'ENROLLMENT_EXPIRED' | 'MUST_CHANGE_PASSWORD';

export interface ApiError {
  message: string;
  /** Code stable pour le frontend (ex. 'MUST_CHANGE_PASSWORD'). */
  code?: AccessCode;
  /** Erreurs par champ : { email: "Format d'e-mail invalide" }. */
  details?: Record<string, string>;
}
