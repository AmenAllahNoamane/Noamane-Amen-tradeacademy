import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { AuthStore } from './core/stores/auth.store';

// Données de la locale française : dates (« 2 décembre 2026 »), nombres (« 1 234,5 »), devises.
registerLocaleData(localeFr);

// Configuration globale de l'application (équivalent standalone de l'ancien AppModule).
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // withComponentInputBinding : les paramètres de route (:id) arrivent dans les @Input() des pages.
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(),
    // Les pipes date, number, currency utilisent le français par défaut.
    { provide: LOCALE_ID, useValue: 'fr' },
    // Avant le premier affichage : restaure la session (jeton stocké + GET /auth/me).
    // Ainsi les guards connaissent déjà l'utilisateur quand ils s'exécutent après un rechargement.
    provideAppInitializer(() => inject(AuthStore).restoreSession()),
  ],
};
