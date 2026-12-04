import { FormControl, FormGroup, Validators } from '@angular/forms';

import { passwordMatch } from './password-match.validator';

/**
 * passwordMatch est un validateur de GROUPE : on le teste sur un vrai FormGroup,
 * sans TestBed (les formulaires réactifs fonctionnent sans composant).
 */
describe('passwordMatch', () => {
  /** Crée le groupe « nouveau mot de passe + confirmation » avec le validateur. */
  function makeForm(password: string, confirm: string): FormGroup {
    return new FormGroup(
      {
        newPassword: new FormControl(password),
        confirmPassword: new FormControl(confirm, Validators.required),
      },
      { validators: passwordMatch('newPassword', 'confirmPassword') },
    );
  }

  it('renvoie null quand les deux mots de passe sont identiques', () => {
    const form = makeForm('Secret123', 'Secret123');

    expect(form.errors).toBeNull();
    expect(form.valid).toBeTrue();
  });

  it('renvoie { passwordMismatch: true } quand les deux champs diffèrent', () => {
    const form = makeForm('Secret123', 'Autre456');

    expect(form.errors).toEqual({ passwordMismatch: true });
    // L'erreur est aussi posée sur le champ de confirmation (message affiché sous ce champ).
    expect(form.get('confirmPassword')?.hasError('passwordMismatch')).toBeTrue();
    expect(form.valid).toBeFalse();
  });

  it('retire l’erreur dès que la confirmation est corrigée', () => {
    const form = makeForm('Secret123', 'Autre456');

    form.get('confirmPassword')?.setValue('Secret123');

    expect(form.errors).toBeNull();
    expect(form.get('confirmPassword')?.errors).toBeNull();
  });

  it('ne signale pas de différence tant que la confirmation est vide (required s’en charge)', () => {
    const form = makeForm('Secret123', '');

    expect(form.errors).toBeNull();
    expect(form.get('confirmPassword')?.hasError('required')).toBeTrue();
  });
});
