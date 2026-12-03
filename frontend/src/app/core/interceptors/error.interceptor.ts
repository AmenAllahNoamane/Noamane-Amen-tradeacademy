import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { SERVER_UNREACHABLE_MESSAGE, readApiError } from '../services/api-error.util';
import { ToastService } from '../services/toast.service';
import { AuthStore } from '../stores/auth.store';
import { SILENT_ACCESS_ERRORS } from './http-context.tokens';

/**
 * Traitement CENTRALISÉ des erreurs HTTP (les composants n'ont plus à le répéter) :
 * - 401 : session expirée ou compte désactivé → déconnexion + /connexion (avec returnUrl) ;
 * - 403 MUST_CHANGE_PASSWORD → /changer-mot-de-passe ;
 * - 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED → toast explicite, sauf si la requête porte
 *   SILENT_ACCESS_ERRORS (la page affiche alors son propre message : formation verrouillée…) ;
 * - 429 (trop de requêtes) → toast ;
 * - 0 (pas de réponse) ou 5xx → toast « Serveur injoignable ».
 * Les erreurs 400 / 404 / 409 sont laissées aux formulaires (messages par champ).
 * Dans tous les cas l'erreur est RE-LANCÉE : l'appelant peut encore réagir (ex. arrêter un spinner).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }
      const apiError = readApiError(error);

      switch (error.status) {
        case 401:
          // Échec de connexion (mauvais mot de passe) : la page de connexion affiche elle-même le message.
          if (req.url.endsWith('/auth/login')) break;
          if (authStore.isLoggedIn()) {
            // L'utilisateur était connecté : jeton expiré ou compte désactivé entre-temps.
            toast.info('Votre session a expiré. Veuillez vous reconnecter.');
            authStore.logout(false);
            router.navigate(['/connexion'], { queryParams: { returnUrl: router.url } });
          } else {
            // Ex. jeton périmé relu au démarrage : on nettoie sans rediriger (les guards s'en chargent).
            authStore.logout(false);
          }
          break;

        case 403:
          // Compte désactivé à la connexion : la page de connexion affiche elle-même le message.
          if (req.url.endsWith('/auth/login')) break;
          if (apiError?.code === 'MUST_CHANGE_PASSWORD') {
            router.navigate(['/changer-mot-de-passe']);
          } else if (isAccessCode(apiError?.code) && req.context.get(SILENT_ACCESS_ERRORS)) {
            // L'appelant gère lui-même ce refus (message dans la page) : pas de toast en double.
          } else if (apiError?.code === 'LEVEL_LOCKED') {
            toast.warning("Ce contenu n'est pas inclus dans votre niveau de formation.");
          } else if (apiError?.code === 'ENROLLMENT_EXPIRED') {
            toast.warning('Votre inscription a expiré : contactez-nous pour la renouveler.');
          } else {
            toast.error(apiError?.message ?? 'Accès refusé.');
          }
          break;

        case 429:
          toast.error(apiError?.message ?? 'Trop de tentatives. Patientez quelques minutes avant de réessayer.');
          break;

        default:
          // status 0 = aucune réponse (backend arrêté, réseau coupé) ; 5xx = erreur du serveur.
          if (error.status === 0 || error.status >= 500) {
            toast.error(SERVER_UNREACHABLE_MESSAGE);
          }
      }

      return throwError(() => error);
    }),
  );
};

/** Codes de refus liés au niveau ou à l'inscription (et non au rôle ou au mot de passe). */
function isAccessCode(code: string | undefined): boolean {
  return code === 'LEVEL_LOCKED' || code === 'ENROLLMENT_EXPIRED';
}
