import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnDestroy,
  Output,
  inject,
} from '@angular/core';

/**
 * Cadre commun des graphiques : carte, titre, sous-titre et les 4 états (chargement, erreur, vide, contenu).
 * Composant PRÉSENTATIONNEL réutilisé par LineChart, DonutChart et BarChart.
 * - @Input title / subtitle / loading / error / empty / emptyMessage / height ;
 * - @Output retry : clic sur « Réessayer » ; @Output visible : émis UNE fois quand la carte entre
 *   dans l'écran (IntersectionObserver). Le graphique parent ne crée son canvas qu'à ce moment-là,
 *   pour que l'animation d'apparition soit vue par l'utilisateur.
 * Le graphique lui-même est projeté (ng-content).
 */
@Component({
  selector: 'app-chart-frame',
  template: `
    <section
      class="flex h-full flex-col rounded-md border border-border-subtle bg-surface p-card mobile:p-card-m"
      [attr.aria-label]="title"
      [attr.aria-busy]="loading"
    >
      <header>
        <h2 class="text-lead font-semibold mobile:text-lead-m">{{ title }}</h2>
        @if (subtitle) {
          <p class="text-body-sm text-text-muted">{{ subtitle }}</p>
        }
      </header>

      <div class="relative mt-5 flex-1" [style.min-height.px]="height">
        @if (loading) {
          <!-- Squelette : barres grises qui balaient (pas de spinner seul). -->
          <div class="flex h-full items-end gap-3" [style.height.px]="height" data-testid="chart-skeleton" aria-hidden="true">
            @for (bar of skeletonBars; track $index) {
              <div class="flex-1 animate-pulse rounded-sm bg-surface-raised" [style.height.%]="bar"></div>
            }
          </div>
          <span class="sr-only">Chargement du graphique…</span>
        } @else if (error) {
          <div role="alert" class="flex h-full flex-col items-start justify-center" [style.height.px]="height">
            <p class="text-body font-semibold text-error">{{ error }}</p>
            <button type="button" class="btn-secondary mt-4" (click)="retry.emit()">Réessayer</button>
          </div>
        } @else if (empty) {
          <div class="flex flex-col items-center justify-center text-center" [style.height.px]="height" data-testid="chart-empty">
            <p class="font-display text-title-md mobile:text-title-md-m">Pas encore de données</p>
            <p class="mt-2 max-w-sm text-body-sm text-text-muted">{{ emptyMessage }}</p>
          </div>
        } @else {
          <ng-content />
        }
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartFrameComponent implements AfterViewInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);

  /** Titre de la carte (aussi nom accessible de la section). */
  @Input({ required: true }) title!: string;
  /** Précision sous le titre (période, règle de calcul). */
  @Input() subtitle = '';
  /** true : squelette de chargement. */
  @Input() loading = false;
  /** Message d'erreur (vide = pas d'erreur). */
  @Input() error = '';
  /** true : aucune donnée à dessiner, message d'état vide. */
  @Input() empty = false;
  /** Texte de l'état vide. */
  @Input() emptyMessage = 'Les données apparaîtront ici dès qu’elles seront disponibles.';
  /** Hauteur de la zone du graphique, en pixels. */
  @Input() height = 260;

  /** Clic sur « Réessayer ». */
  @Output() readonly retry = new EventEmitter<void>();
  /** La carte est entrée dans l'écran (émis une seule fois). */
  @Output() readonly visible = new EventEmitter<void>();

  protected readonly skeletonBars = [45, 70, 55, 85, 60, 75];
  private observer: IntersectionObserver | null = null;

  ngAfterViewInit(): void {
    // Navigateur sans IntersectionObserver (ou test) : on considère la carte visible tout de suite.
    if (typeof IntersectionObserver === 'undefined') {
      this.visible.emit();
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          // Le rappel de l'observateur peut s'exécuter hors zone : on y revient pour la détection de changements.
          this.zone.run(() => this.visible.emit());
          this.disconnect(); // une seule fois
        }
      },
      { threshold: 0.2 },
    );
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  private disconnect(): void {
    this.observer?.disconnect();
    this.observer = null;
  }
}
