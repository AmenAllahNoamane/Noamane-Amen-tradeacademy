import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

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
    provideRouter(routes, withComponentInputBinding()),
    // Intercepteurs exécutés dans cet ordre pour chaque requête : jeton, puis gestion des erreurs.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    // Les pipes date, number, currency utilisent le français par défaut.
    { provide: LOCALE_ID, useValue: 'fr' },
    // Avant le premier affichage : restaure la session (jeton stocké + GET /auth/me).
    // Ainsi les guards connaissent déjà l'utilisateur quand ils s'exécutent après un rechargement.
    provideAppInitializer(() => inject(AuthStore).restoreSession()),
  ],
};
