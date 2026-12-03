import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthStore } from '../stores/auth.store';
import { CourseStore } from '../stores/course.store';

/**
 * Contrôle d'accès « niveau » pour /courses/:id et /lessons/:id (confort d'affichage uniquement).
 *
 * LE BACKEND RESTE LA VRAIE BARRIÈRE : il vérifie niveau et inscription à chaque requête et répond
 * 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED. Un guard Angular se contourne facilement (outils du
 * navigateur) : il évite seulement d'afficher une page qui échouerait de toute façon.
 *
 * Règles :
 * 1. niveau accessible = 0 (aucune inscription ou inscription expirée) → page « accès verrouillé » ;
 * 2. formation déjà connue dans CourseStore et verrouillée → page « accès verrouillé » ;
 * 3. sinon (ex. leçon : son niveau n'est pas connu sans appel HTTP) → on laisse passer
 *    et on délègue au backend : en cas de 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED, le lecteur de
 *    leçon redirige lui-même vers la page « accès verrouillé » (et la page formation affiche
 *    « Formation verrouillée »).
 */
export const levelGuard: CanActivateFn = (route) => {
  const authStore = inject(AuthStore);
  const courseStore = inject(CourseStore);
  const router = inject(Router);

  // 1. Rien n'est accessible.
  if (authStore.accessibleLevel() === 0) {
    const reason = authStore.enrollment()?.isExpired ? 'expired' : 'none';
    return router.createUrlTree(['/acces-verrouille'], { queryParams: { reason } });
  }

  // 2. Formation présente dans le catalogue déjà chargé ?
  const id = route.paramMap.get('id');
  const isCoursePage = route.routeConfig?.path?.startsWith('courses/') ?? false;
  if (isCoursePage && id) {
    const course = courseStore.courses().find((item) => item._id === id);
    if (course && courseStore.isCourseLocked(course)) {
      return router.createUrlTree(['/acces-verrouille'], { queryParams: { reason: 'level' } });
    }
  }

  // 3. Information manquante ou accès autorisé : le backend tranchera.
  return true;
};
