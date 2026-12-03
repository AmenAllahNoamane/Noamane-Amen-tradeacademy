import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { apiErrorMessage, readApiError } from '../../../core/services/api-error.util';
import { AuthStore } from '../../../core/stores/auth.store';
import { PASSWORD_RULES, PasswordRule, passwordMatch, passwordStrength } from '../../validators/password-match.validator';
import { PasswordFieldComponent } from '../password-field/password-field.component';

/** Noms des champs du formulaire (sert à typer showError et le report des erreurs de l'API). */
type Field = 'currentPassword' | 'newPassword' | 'confirmPassword';

/**
 * Formulaire de changement de mot de passe (ancien, nouveau, confirmation), partagé par :
 * - la page /changer-mot-de-passe (changement obligatoire après un mot de passe temporaire) ;
 * - la page profil, bloc « Sécurité ».
 * Validation côté client : champs requis, robustesse (passwordStrength, critères cochés en direct) et
 * confirmation (passwordMatch, validateur de GROUPE). Le backend refait les mêmes vérifications.
 *
 * Le composant envoie lui-même la demande via AuthStore (même appel pour les deux pages), puis
 * prévient la page parente avec @Output changed : c'est elle qui décide de la suite (toast,
 * redirection...). Le formulaire est vidé après un succès.
 */
@Component({
  selector: 'app-change-password-form',
  imports: [ReactiveFormsModule, PasswordFieldComponent],
  templateUrl: './change-password-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);

  /** Texte du bouton d'envoi. */
  @Input() submitLabel = 'Enregistrer le mot de passe';
  /** Bouton sur toute la largeur (page dédiée) ou à sa taille naturelle (bloc du profil). */
  @Input() fullWidth = false;

  /** Émis quand l'API a accepté le nouveau mot de passe. */
  @Output() changed = new EventEmitter<void>();

  protected readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', Validators.required],
    },
    // Validateur personnalisé de groupe : compare deux champs du même formulaire.
    { validators: passwordMatch('newPassword', 'confirmPassword') },
  );

  /** Liste des critères de robustesse, affichée sous le nouveau mot de passe. */
  protected readonly rules = Object.keys(PASSWORD_RULES) as PasswordRule[];
  protected readonly ruleLabels = PASSWORD_RULES;

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authStore.changePassword(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.form.reset(); // nonNullable : les champs reviennent à '' et ne sont plus « touchés »
        this.changed.emit();
      },
      error: (err) => {
        this.showApiErrors(err);
        this.submitting.set(false);
      },
    });
  }

  /**
   * 400 de l'API : { message, details: { champ: message } }.
   * Chaque message est posé sur le champ concerné (erreur « server ») pour s'afficher sous ce champ ;
   * sans détail par champ, on affiche le message général au-dessus du bouton.
   */
  private showApiErrors(err: unknown): void {
    const details = readApiError(err)?.details ?? {};
    let fieldErrorShown = false;
    for (const [field, message] of Object.entries(details)) {
      const control = this.form.get(field);
      if (control) {
        control.setErrors({ ...(control.errors ?? {}), server: message });
        control.markAsTouched();
        fieldErrorShown = true;
      }
    }
    if (!fieldErrorShown) {
      this.errorMessage.set(apiErrorMessage(err, 'Le mot de passe n’a pas pu être modifié.'));
    }
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  protected showError(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** Vrai si la règle de robustesse est respectée par la saisie actuelle (coche verte). */
  protected ruleOk(rule: PasswordRule): boolean {
    return PASSWORD_RULES[rule].test(this.form.controls.newPassword.value);
  }
}
