import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Me } from '../../../core/models';
import { apiErrorMessage } from '../../../core/services/api-error.util';
import { AuthStore } from '../../../core/stores/auth.store';
import { AuthShellComponent } from '../../../shared/components/auth-shell/auth-shell.component';
import { PasswordFieldComponent } from '../../../shared/components/password-field/password-field.component';

/**
 * Page de connexion (maquette docs/maquettes/png/Connexion.png).
 * Formulaire réactif → AuthStore.login() → redirection selon le compte :
 * mot de passe temporaire → /changer-mot-de-passe ; sinon returnUrl ; sinon /admin ou /tableau-de-bord.
 */
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, PasswordFieldComponent],
  templateUrl: './login-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  /** Paramètre d'URL ?returnUrl=… (lié automatiquement grâce à withComponentInputBinding). */
  @Input() returnUrl?: string;

  /** nonNullable : reset() remet les valeurs initiales (et non null), les valeurs sont bien typées. */
  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    remember: [true],
  });

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  /** Affiche l'aide « mot de passe oublié » (pas de réinitialisation en libre-service). */
  protected readonly showForgotHelp = signal(false);

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched(); // affiche les erreurs de tous les champs
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const { email, password, remember } = this.form.getRawValue();
    this.authStore.login({ email: email.trim(), password }, remember).subscribe({
      next: (me) => this.redirectAfterLogin(me),
      error: (err) => {
        // 401 → « E-mail ou mot de passe incorrect » ; 403 → « Compte désactivé » ; 429 → trop de tentatives.
        this.errorMessage.set(apiErrorMessage(err, 'Connexion impossible.'));
        this.form.controls.password.reset(); // on ne laisse pas un mot de passe faux dans le champ
        this.submitting.set(false);
      },
    });
  }

  /** Mot de passe temporaire → changement obligatoire ; sinon returnUrl, sinon l'espace selon le rôle. */
  private redirectAfterLogin(me: Me): void {
    if (me.user.mustChangePassword) {
      this.router.navigate(['/changer-mot-de-passe']);
    } else if (this.isSafeReturnUrl(this.returnUrl)) {
      this.router.navigateByUrl(this.returnUrl);
    } else {
      this.router.navigate([me.user.role === 'ADMIN' ? '/admin' : '/tableau-de-bord']);
    }
  }

  /** N'accepte qu'un chemin interne (« /… », pas « //site.com ») : évite une redirection ouverte. */
  private isSafeReturnUrl(url: string | undefined): url is string {
    return !!url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/connexion');
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  protected showError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
