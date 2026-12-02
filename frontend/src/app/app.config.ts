import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';

// Données de la locale française : dates (« 2 décembre 2026 »), nombres (« 1 234,5 »), devises.
registerLocaleData(localeFr);

// Configuration globale de l'application (équivalent standalone de l'ancien AppModule).
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // withComponentInputBinding : les paramètres de route (:id) arrivent dans les @Input() des pages.
    provideRouter(routes, withComponentInputBinding()),
    // Les pipes date, number, currency utilisent le français par défaut.
    { provide: LOCALE_ID, useValue: 'fr' },
  ],
};
