import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validateur personnalisé : la valeur doit être un nombre STRICTEMENT positif (tarif > 0).
 * Même règle que l'API (zod .positive()). Un champ vide est laissé à Validators.required.
 *   { positiveNumber: true } si la valeur vaut 0, est négative ou n'est pas un nombre.
 * (Validators.min(0) accepterait 0, d'où ce validateur dédié.)
 */
export const positiveNumberValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? null : { positiveNumber: true };
};
