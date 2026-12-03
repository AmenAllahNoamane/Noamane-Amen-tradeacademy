import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Durée maximale d'une leçon acceptée par l'API : 10 heures (36 000 secondes). */
export const MAX_DURATION_SECONDS = 36000;

/** Message affiché sous le champ « Durée ». */
export const DURATION_ERROR_MESSAGE = 'Format attendu : mm:ss ou h:mm:ss (ex. 14:15), 10 h au maximum.';

/**
 * « 14:15 » → 855 secondes ; « 1:05:00 » → 3900 ; texte vide → 0.
 * Renvoie null si le texte n'est pas une durée valide (secondes ou minutes ≥ 60, lettres…).
 * L'API stocke la durée en SECONDES (durationSeconds) : l'admin, lui, saisit « mm:ss » comme sur la maquette.
 */
export function parseDuration(text: string): number | null {
  const value = text.trim();
  if (value === '') {
    return 0;
  }
  // 1 ou 2 chiffres de minutes, précédés éventuellement des heures : « 9:10 », « 14:15 », « 1:05:00 ».
  const match = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  // Avec des heures, les minutes doivent rester < 60 (« 1:75:00 » est refusé). Sans heures, « 75:00 » est accepté.
  if (seconds >= 60 || (match[1] !== undefined && minutes >= 60)) {
    return null;
  }
  const total = hours * 3600 + minutes * 60 + seconds;
  return total <= MAX_DURATION_SECONDS ? total : null;
}

/**
 * Validateur personnalisé du champ « Durée » (formulaire réactif) :
 * { duration: true } si la saisie ne peut pas être convertie en secondes.
 */
export const durationValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (value === null || value === undefined) {
    return null;
  }
  return parseDuration(String(value)) === null ? { duration: true } : null;
};
