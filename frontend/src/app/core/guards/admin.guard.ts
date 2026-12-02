import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';

import { AuthStore } from '../stores/auth.store';

/**
 * Réservé au rôle ADMIN. C'est un CanMatchFn placé sur la route /admin (loadChildren) :
 * il s'exécute AVANT le chargement paresseux, donc le code de l'espace admin n'est même pas
 * téléchargé par un apprenant ou un visiteur.
 * - non connecté → /connexion?returnUrl=… ;
 * - connecté mais pas administrateur → espace apprenant.
 * Le backend refuse de toute façon les routes d'administration (403) : ce guard sert l'ergonomie.
 */
export const adminGuard: CanMatchFn = (_route, segments) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (!authStore.isLoggedIn()) {
    // Pas de « state.url » dans un CanMatchFn : on reconstruit l'URL à partir des segments.
    const returnUrl = '/' + segments.map((segment) => segment.path).join('/');
    return router.createUrlTree(['/connexion'], { queryParams: { returnUrl } });
  }
  if (!authStore.isAdmin()) {
    return router.createUrlTree(['/tableau-de-bord']);
  }
  return true;
};
