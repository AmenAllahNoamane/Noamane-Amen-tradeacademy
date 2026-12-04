import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import { ViewportScroller, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthStore } from './core/stores/auth.store';

// Données de la locale française : dates (« 2 décembre 2026 »), nombres (« 1 234,5 »), devises.
registerLocaleData(localeFr);

// Configuration globale de l'application (équivalent standalone de l'ancien AppModule).
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // withComponentInputBinding : les paramètres de route (:id) arrivent dans les @Input() des pages.
    // withInMemoryScrolling({ anchorScrolling }) : une URL avec fragment (/#demande) fait défiler
    // jusqu'à l'élément id="demande" une fois la page affichée.
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ anchorScrolling: 'enabled' })),
    // Intercepteurs exécutés dans cet ordre pour chaque requête : jeton, puis gestion des erreurs.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    // Les pipes date, number, currency utilisent le français par défaut.
    { provide: LOCALE_ID, useValue: 'fr' },
    // Avant le premier affichage : restaure la session (jeton stocké + GET /auth/me).
    // Ainsi les guards connaissent déjà l'utilisateur quand ils s'exécutent après un rechargement.
    provideAppInitializer(() => inject(AuthStore).restoreSession()),
    // Défilement vers une ancre : on s'arrête sous le header fixe de la landing (76 px, 68 px sur mobile)
    // au lieu de cacher le titre de la section derrière lui. Fonction : recalculée à chaque défilement.
    provideAppInitializer(() =>
      inject(ViewportScroller).setOffset(() => [0, window.innerWidth <= 900 ? 80 : 96]),
    ),
  ],
};
