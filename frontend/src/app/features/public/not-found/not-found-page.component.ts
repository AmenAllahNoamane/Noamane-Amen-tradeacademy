import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Page 404 : toute URL inconnue (route « ** »).
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <main class="relative mx-auto flex min-h-screen max-w-container flex-col items-start justify-center overflow-hidden px-gutter">
      <!-- « 404 » géant en filigrane, avec une lueur (décoratif) -->
      <span
        class="code pointer-events-none absolute -right-8 top-1/2 -translate-y-1/2 select-none font-display text-[clamp(160px,32vw,420px)] leading-none tracking-tighter mobile:hidden"
        aria-hidden="true"
        >404</span
      >
      <p class="eyebrow relative animate-page-rise">Erreur 404</p>
      <h1 class="relative mt-4 animate-page-rise font-display text-display-lg [animation-delay:80ms] mobile:text-display-lg-m">
        Page <em class="title-em">introuvable</em>
      </h1>
      <p class="relative mt-4 max-w-md animate-page-rise text-lead text-text-muted [animation-delay:160ms] mobile:text-lead-m">
        La page demandée n'existe pas ou a été déplacée.
      </p>
      <a routerLink="/" class="btn-primary relative mt-10 h-btn-lg animate-page-rise [animation-delay:240ms]">
        Retour à l'accueil
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M5 12h14m-6-6 6 6-6 6" />
        </svg>
      </a>
    </main>
  `,
  styles: `
    /* Chiffres en contour lumineux : très peu visibles, ils ne gênent pas la lecture du texte. */
    .code {
      color: transparent;
      -webkit-text-stroke: 1px rgba(139, 156, 255, 0.18);
      text-shadow: 0 0 80px rgba(139, 156, 255, 0.25);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPageComponent {}
