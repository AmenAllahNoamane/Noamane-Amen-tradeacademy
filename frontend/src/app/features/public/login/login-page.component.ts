import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { Me } from '../../../core/models';
import { apiErrorMessage } from '../../../core/services/api-error.util';
import { AuthStore } from '../../../core/stores/auth.store';

/**
 * Page de connexion — version MINIMALE pour tester l'authentification via le proxy.
 * TODO(#14) : reprendre fidèlement la maquette docs/maquettes/png/Connexion.png
 * (panneau visuel à gauche, afficher/masquer le mot de passe, lien « Demander une inscription »).
 */
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule],
  templateUrl: './login-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  /** Paramètre d'URL ?returnUrl=… (lié automatiquement grâce à withComponentInputBinding). */
  @Input() returnUrl?: string;

  /** nonNullable : reset() remet '' (et non null), les valeurs sont typées string. */
  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched(); // affiche les erreurs de tous les champs
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authStore.login(this.form.getRawValue()).subscribe({
      next: (me) => this.redirectAfterLogin(me),
      error: (err) => {
        // 401 → « Identifiants incorrects » (message du backend) ; 429 → trop de tentatives.
        this.errorMessage.set(apiErrorMessage(err, 'Connexion impossible.'));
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
