import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthStore } from '../stores/auth.store';

/**
 * Laisse passer un utilisateur connecté ; sinon redirige vers /connexion?returnUrl=<page demandée>
 * pour y revenir après la connexion.
 * Renvoyer un UrlTree (plutôt que router.navigate + false) annule proprement la navigation en cours.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const authStore = inject(AuthStore);
  if (authStore.isLoggedIn()) {
    return true;
  }
  return inject(Router).createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } });
};
