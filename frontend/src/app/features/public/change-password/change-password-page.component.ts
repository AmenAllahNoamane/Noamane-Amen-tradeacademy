import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AuthStore } from '../../../core/stores/auth.store';

// Changement du mot de passe (obligatoire après un mot de passe temporaire).
// TODO : formulaire réactif (mot de passe actuel, nouveau, confirmation) avec passwordMatch
// et passwordStrength, puis AuthStore.changePassword().
@Component({
  selector: 'app-change-password-page',
  template: `
    <main class="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-gutter">
      <p class="eyebrow">Sécurité</p>
      <h1 class="mt-4 font-display text-display-md mobile:text-display-md-m">Changer mon mot de passe</h1>
      @if (authStore.mustChangePassword()) {
        <p class="mt-4 text-text-muted">
          Vous utilisez un mot de passe temporaire : choisissez-en un nouveau pour accéder à votre espace.
        </p>
      }
      <p class="mt-4 text-text-muted">Formulaire en construction.</p>
      <button type="button" class="btn-secondary mt-8 self-start" (click)="authStore.logout()">Se déconnecter</button>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordPageComponent {
  protected readonly authStore = inject(AuthStore);
}
