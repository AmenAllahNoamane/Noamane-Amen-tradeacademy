import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { readApiError, apiErrorMessage } from '../../../core/services/api-error.util';
import { ToastService } from '../../../core/services/toast.service';
import { AuthStore } from '../../../core/stores/auth.store';
import { AuthShellComponent } from '../../../shared/components/auth-shell/auth-shell.component';
import { PasswordFieldComponent } from '../../../shared/components/password-field/password-field.component';
import {
  PASSWORD_RULES,
  PasswordRule,
  passwordMatch,
  passwordStrength,
} from '../../../shared/validators/password-match.validator';

/** Noms des champs du formulaire (sert à typer showError et le report des erreurs de l'API). */
type Field = 'currentPassword' | 'newPassword' | 'confirmPassword';

/**
 * Changement du mot de passe — OBLIGATOIRE après un mot de passe temporaire donné par l'admin
 * (mustChangePasswordGuard renvoie ici tant que ce n'est pas fait), possible aussi volontairement.
 * Validation côté client : champs requis, robustesse (passwordStrength) et confirmation (passwordMatch,
 * validateur de GROUPE). Le backend refait les mêmes vérifications (changePasswordSchema).
 */
@Component({
  selector: 'app-change-password-page',
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, PasswordFieldComponent],
  templateUrl: './change-password-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly authStore = inject(AuthStore);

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
        this.toast.success('Mot de passe modifié. Bienvenue !');
        // mustChangePassword vaut maintenant false : les guards laissent passer vers l'espace du rôle.
        this.router.navigate([this.authStore.isAdmin() ? '/admin' : '/tableau-de-bord']);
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
