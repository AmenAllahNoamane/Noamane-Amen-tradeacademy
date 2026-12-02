import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthStore } from '../stores/auth.store';

/**
 * Compte créé ou réinitialisé par l'administrateur : tant que le mot de passe temporaire
 * n'est pas remplacé, toute page protégée redirige vers /changer-mot-de-passe.
 * (Le backend applique la même règle : 403 MUST_CHANGE_PASSWORD sur ses routes protégées.)
 * À placer APRÈS authGuard. La page /changer-mot-de-passe, elle, n'a que authGuard.
 */
export const mustChangePasswordGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  if (authStore.mustChangePassword()) {
    return inject(Router).createUrlTree(['/changer-mot-de-passe']);
  }
  return true;
};
