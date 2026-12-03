import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ToastService } from '../../../core/services/toast.service';
import { AuthStore } from '../../../core/stores/auth.store';
import { AuthShellComponent } from '../../../shared/components/auth-shell/auth-shell.component';
import { ChangePasswordFormComponent } from '../../../shared/components/change-password-form/change-password-form.component';

/**
 * Changement du mot de passe — OBLIGATOIRE après un mot de passe temporaire donné par l'admin
 * (mustChangePasswordGuard renvoie ici tant que ce n'est pas fait), possible aussi volontairement.
 * Le formulaire (champs, validateurs passwordStrength / passwordMatch, appel API) est le composant
 * partagé ChangePasswordFormComponent, aussi utilisé par la page profil ; cette page décide de la
 * suite quand il émet (changed) : toast puis redirection vers l'espace du rôle.
 */
@Component({
  selector: 'app-change-password-page',
  imports: [RouterLink, AuthShellComponent, ChangePasswordFormComponent],
  templateUrl: './change-password-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordPageComponent {
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly authStore = inject(AuthStore);

  protected onPasswordChanged(): void {
    this.toast.success('Mot de passe modifié. Bienvenue !');
    // mustChangePassword vaut maintenant false : les guards laissent passer vers l'espace du rôle.
    this.router.navigate([this.authStore.isAdmin() ? '/admin' : '/tableau-de-bord']);
  }
}
