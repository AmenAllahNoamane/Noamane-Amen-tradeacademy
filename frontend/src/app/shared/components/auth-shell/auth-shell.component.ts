import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

/** Une bougie du graphique décoratif (coordonnées SVG). */
interface Candle {
  x: number;
  /** Haut et bas du corps de la bougie. */
  top: number;
  bottom: number;
  /** Extrémités de la mèche. */
  high: number;
  low: number;
}

/**
 * Génère une série de bougies qui monte en zigzag (données fixes, purement décoratives).
 * Calculée une seule fois au chargement du fichier : aucune donnée de marché réelle.
 */
function buildCandles(count: number): Candle[] {
  const candles: Candle[] = [];
  for (let i = 0; i < count; i++) {
    const trend = 380 - i * 11; // la tendance monte vers la droite (y diminue en SVG)
    const wave = Math.sin(i * 1.3) * 14; // petite oscillation pour un aspect « marché »
    const center = trend + wave;
    const body = 10 + (i % 3) * 5;
    candles.push({
      x: 30 + i * 21,
      top: center - body,
      bottom: center + body,
      high: center - body - 12,
      low: center + body + 10,
    });
  }
  return candles;
}

/**
 * Mise en page des écrans d'authentification (maquette « Connexion ») :
 * panneau visuel à gauche (logo, titre, graphique décoratif, avertissement sur les risques)
 * et contenu projeté à droite (<ng-content> : le formulaire de la page).
 * Sous 900 px, le panneau gauche est masqué et seul le logo reste au-dessus du formulaire.
 *
 * Utilisé par : LoginPageComponent, ChangePasswordPageComponent.
 */
@Component({
  selector: 'app-auth-shell',
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <div class="grid min-h-screen grid-cols-2 mobile:grid-cols-1">
      <!-- Panneau gauche (visuel) -->
      <aside
        class="relative flex flex-col justify-between overflow-hidden border-r border-border-subtle px-gutter py-14 lg:px-16 mobile:hidden"
      >
        <ng-container *ngTemplateOutlet="logo" />

        <!-- Graphique en chandeliers, décoratif (masqué aux lecteurs d'écran) -->
        <svg
          class="pointer-events-none absolute inset-x-0 bottom-24 h-3/5 w-full text-accent"
          viewBox="0 0 640 420"
          preserveAspectRatio="xMaxYMax meet"
          aria-hidden="true"
        >
          <!-- Grille du sol -->
          @for (y of gridLines; track y) {
            <line x1="0" [attr.y1]="y" x2="640" [attr.y2]="y" stroke="currentColor" stroke-opacity="0.05" />
          }
          @for (candle of candles; track candle.x) {
            <line
              [attr.x1]="candle.x"
              [attr.x2]="candle.x"
              [attr.y1]="candle.high"
              [attr.y2]="candle.low"
              stroke="currentColor"
              stroke-opacity="0.35"
            />
            <rect
              [attr.x]="candle.x - 6"
              [attr.y]="candle.top"
              width="12"
              [attr.height]="candle.bottom - candle.top"
              rx="1"
              fill="currentColor"
              fill-opacity="0.28"
            />
          }
          <!-- Ligne de tendance -->
          <polyline [attr.points]="trendPoints" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="2" />
        </svg>

        <div class="relative">
          <p class="eyebrow">{{ eyebrow }}</p>
          <h2 class="mt-6 font-display text-display-lg text-text tablet:text-display-lg-m">
            {{ headline }} <em class="italic text-accent-light">{{ headlineEmphasis }}</em> {{ headlineEnd }}
          </h2>
          @if (tagline) {
            <p class="mt-8 text-lead text-text-muted">{{ tagline }}</p>
          }
        </div>

        <p class="relative flex items-center gap-3 font-mono text-caption text-text-muted">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M12 3 2 20h20L12 3Zm0 6v5m0 3v.5" />
          </svg>
          Le trading comporte des risques de perte en capital.
        </p>
      </aside>

      <!-- Panneau droit (contenu de la page) -->
      <main class="flex flex-col justify-center bg-bg-sunken px-gutter py-14 mobile:justify-start mobile:px-gutter-m mobile:py-10">
        <div class="hidden mobile:mb-12 mobile:block">
          <ng-container *ngTemplateOutlet="logo" />
        </div>
        <div class="mx-auto w-full max-w-md animate-page-rise">
          <ng-content />
        </div>
      </main>
    </div>

    <!-- Logo réutilisé dans les deux panneaux -->
    <ng-template #logo>
      <a routerLink="/" class="relative inline-flex items-center gap-3 self-start" aria-label="TradeAcademy — accueil">
        <svg width="24" height="24" viewBox="0 0 24 24" class="text-accent" aria-hidden="true">
          <rect x="2" y="12" width="4" height="10" fill="currentColor" fill-opacity="0.5" />
          <rect x="10" y="7" width="4" height="15" fill="currentColor" fill-opacity="0.75" />
          <rect x="18" y="2" width="4" height="20" fill="currentColor" />
        </svg>
        <span class="font-display text-title-md text-text">TradeAcademy</span>
      </a>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShellComponent {
  /** Sur-titre du panneau gauche (« ESPACE MEMBRES »). */
  @Input() eyebrow = 'Espace membres';
  /** Titre en trois morceaux : début, partie en italique, fin. */
  @Input({ required: true }) headline!: string;
  @Input() headlineEmphasis = '';
  @Input() headlineEnd = '';
  /** Phrase sous le titre (facultative). */
  @Input() tagline = '';

  protected readonly candles = buildCandles(28);
  protected readonly gridLines = [340, 370, 400];
  /** Points de la ligne de tendance : le haut de chaque bougie. */
  protected readonly trendPoints = this.candles.map((candle) => `${candle.x},${candle.top - 18}`).join(' ');
}
