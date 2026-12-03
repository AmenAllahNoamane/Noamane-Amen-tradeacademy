import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validateur personnalisé : longueur d'un texte APRÈS suppression des espaces de début et de fin.
 * Même règle que l'API (zod .trim().min().max()) : « ␣␣ab␣␣ » compte 2 caractères, pas 6.
 * (Validators.minLength compterait les espaces, d'où ce validateur dédié.)
 *   { trimmedLength: { min, max, actual } } si la longueur sort de l'intervalle.
 * Un champ vide est laissé à Validators.required.
 */
export function trimmedLengthValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = typeof control.value === 'string' ? control.value.trim() : '';
    if (value === '') {
      return null;
    }
    return value.length < min || value.length > max ? { trimmedLength: { min, max, actual: value.length } } : null;
  };
}

/**
 * Validateur personnalisé d'un FormArray : nombre d'éléments compris entre min et max.
 *   { arrayLength: { min, max, actual } } sinon.
 */
export function arrayLengthValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const length = control instanceof FormArray ? control.length : 0;
    return length < min || length > max ? { arrayLength: { min, max, actual: length } } : null;
  };
}
