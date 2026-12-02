import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validateur de GROUPE : vérifie que deux champs du même FormGroup sont identiques
 * (nouveau mot de passe et confirmation). Même règle que changePasswordSchema du backend.
 *
 * L'erreur { passwordMismatch: true } est renvoyée sur le groupe ET posée sur le champ de
 * confirmation, pour pouvoir afficher le message juste sous ce champ.
 *
 * Utilisation :
 *   this.fb.nonNullable.group({ newPassword: [''], confirmPassword: [''] },
 *                             { validators: passwordMatch('newPassword', 'confirmPassword') });
 */
export function passwordMatch(passwordField = 'newPassword', confirmField = 'confirmPassword'): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get(passwordField);
    const confirm = group.get(confirmField);
    if (!password || !confirm) {
      return null;
    }

    // Pas de message tant que la confirmation est vide (le validateur « required » s'en charge).
    const mismatch = confirm.value !== '' && password.value !== confirm.value;

    // On garde les autres erreurs éventuelles du champ (ex. required) et on ajoute/retire la nôtre.
    const otherErrors = { ...(confirm.errors ?? {}) };
    delete otherErrors['passwordMismatch'];
    const nextErrors = mismatch ? { ...otherErrors, passwordMismatch: true } : otherErrors;
    confirm.setErrors(Object.keys(nextErrors).length > 0 ? nextErrors : null);

    return mismatch ? { passwordMismatch: true } : null;
  };
}

/** Règles de robustesse : IDENTIQUES à strongPassword (backend/src/validators/auth.schemas.js). */
export const PASSWORD_RULES = {
  minLength: { test: (value: string) => value.length >= 8, message: 'Au moins 8 caractères' },
  uppercase: { test: (value: string) => /[A-Z]/.test(value), message: 'Au moins une majuscule' },
  lowercase: { test: (value: string) => /[a-z]/.test(value), message: 'Au moins une minuscule' },
  digit: { test: (value: string) => /[0-9]/.test(value), message: 'Au moins un chiffre' },
} as const;

export type PasswordRule = keyof typeof PASSWORD_RULES;

/**
 * Validateur de CHAMP : mot de passe robuste.
 * Renvoie { passwordStrength: { minLength: true, digit: true } } avec uniquement les règles NON
 * respectées (pour afficher une liste de critères), ou null si tout est bon / si le champ est vide.
 */
export function passwordStrength(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value ?? '';
  if (value === '') {
    return null; // champ vide : c'est le rôle de Validators.required
  }
  const failed: Partial<Record<PasswordRule, true>> = {};
  for (const rule of Object.keys(PASSWORD_RULES) as PasswordRule[]) {
    if (!PASSWORD_RULES[rule].test(value)) {
      failed[rule] = true;
    }
  }
  return Object.keys(failed).length > 0 ? { passwordStrength: failed } : null;
}
