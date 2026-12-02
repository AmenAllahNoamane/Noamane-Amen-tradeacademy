import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Vitrine publique (landing 3D). TODO(landing) : maquette « S · Private Bank Platine — Desktop »,
// HeroSceneComponent (Three.js), offres, formulaire de demande d'inscription.
@Component({
  selector: 'app-landing-page',
  imports: [RouterLink],
  template: `
    <main class="mx-auto flex min-h-screen max-w-container flex-col justify-center px-gutter">
      <p class="eyebrow">TradeAcademy</p>
      <h1 class="mt-4 font-display text-display-lg mobile:text-display-lg-m">Vitrine</h1>
      <p class="mt-4 text-lead text-text-muted">Page en construction.</p>
      <a routerLink="/connexion" class="btn-primary mt-8 self-start">Se connecter</a>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPageComponent {}
