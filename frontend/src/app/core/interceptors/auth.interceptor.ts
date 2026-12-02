import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { environment } from '../../../environments/environment';
import { AuthStore } from '../stores/auth.store';

/**
 * Ajoute « Authorization: Bearer <jeton> » aux requêtes vers NOTRE API uniquement
 * (jamais vers un site tiers, ex. Google Fonts : le jeton ne doit pas fuiter).
 * Intercepteur fonctionnel : une simple fonction, enregistrée par withInterceptors([...]).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthStore).token();
  const isApiRequest = req.url.startsWith(environment.apiUrl);

  if (!token || !isApiRequest) {
    return next(req); // requête inchangée
  }

  // Une requête HTTP est immuable : on en crée une copie avec l'en-tête en plus.
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
