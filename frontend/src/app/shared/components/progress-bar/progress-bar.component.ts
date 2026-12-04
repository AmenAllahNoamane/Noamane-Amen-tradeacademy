import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * Barre de progression (import d'un fichier, avancement d'une formation…).
 * Composant PRÉSENTATIONNEL : il reçoit un pourcentage (@Input value) et l'affiche.
 * role="progressbar" + aria-valuenow : un lecteur d'écran annonce l'avancement.
 *
 * Utilisation : <app-progress-bar [value]="42" label="Import de la vidéo" [showValue]="true" />
 */
@Component({
  selector: 'app-progress-bar',
  template: `
    <div class="flex items-center gap-3">
      <div
        class="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="percent"
        [attr.aria-label]="label"
      >
        <div class="h-full rounded-full bg-gradient-to-r from-accent to-cyan shadow-glow transition-[width] duration-modal ease-premium" [style.width.%]="percent"></div>
      </div>
      @if (showValue) {
        <span class="w-11 text-right font-mono text-caption text-text-muted">{{ percent }} %</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressBarComponent {
  /** Avancement de 0 à 100 (les valeurs hors bornes sont ramenées dans l'intervalle). */
  @Input() value = 0;
  /** Description pour les lecteurs d'écran. */
  @Input() label = 'Progression';
  /** Affiche le pourcentage à droite de la barre. */
  @Input() showValue = false;

  /** Pourcentage entier, borné entre 0 et 100. */
  protected get percent(): number {
    return Math.round(Math.min(100, Math.max(0, this.value || 0)));
  }
}
