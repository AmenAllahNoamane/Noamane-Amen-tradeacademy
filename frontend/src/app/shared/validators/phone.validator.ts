import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Formats acceptés — MÊME expression régulière que le backend (common.schemas.js) :
 * tunisien « +216 » suivi de 8 chiffres, ou français « +33 » suivi de 9 chiffres.
 */
export const PHONE_REGEX = /^(\+216\d{8}|\+33\d{9})$/;

export const PHONE_ERROR_MESSAGE = 'Format attendu : +216 suivi de 8 chiffres ou +33 suivi de 9 chiffres.';

/** Retire tous les espaces (« +216 20 123 456 » → « +21620123456 »), comme le fait le backend. */
export function normalizePhone(value: string): string {
  return value.replace(/\s/g, '');
}

/**
 * Validateur de champ téléphone. Les espaces sont tolérés à la saisie.
 * Renvoie { phone: true } si le format est invalide, null sinon (ou si le champ est vide :
 * c'est Validators.required qui gère le champ obligatoire).
 * Utilisation : phone: ['', [Validators.required, phoneValidator]]
 */
export function phoneValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value ?? '';
  if (value.trim() === '') {
    return null;
  }
  return PHONE_REGEX.test(normalizePhone(value)) ? null : { phone: true };
}
