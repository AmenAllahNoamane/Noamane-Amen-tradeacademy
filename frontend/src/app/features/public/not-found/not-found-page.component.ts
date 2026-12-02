import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Page 404 : toute URL inconnue (route « ** »).
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <main class="mx-auto flex min-h-screen max-w-container flex-col items-start justify-center px-gutter">
      <p class="eyebrow">Erreur 404</p>
      <h1 class="mt-4 font-display text-display-md mobile:text-display-md-m">Page introuvable</h1>
      <p class="mt-4 text-text-muted">La page demandée n'existe pas ou a été déplacée.</p>
      <a routerLink="/" class="btn-secondary mt-8">Retour à l'accueil</a>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPageComponent {}
