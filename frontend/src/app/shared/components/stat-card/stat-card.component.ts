import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { CountUpDirective } from '../../directives/count-up.directive';

/**
 * Carte de statistique « libellé / grand chiffre / précision » (maquette « Apprenant · Tableau de bord »).
 * Composant PRÉSENTATIONNEL : il affiche ce qu'on lui donne (@Input), sans aucune logique métier.
 *
 * Utilisation : <app-stat-card label="Leçons terminées" [value]="12" hint="sur 30 leçons" />
 * Contenu projeté (ng-content) facultatif sous la précision, ex. <app-progress-bar /> à l'intérieur.
 * Utilisé par : tableau de bord apprenant (formations terminées / en cours), page profil (progression),
 * tableau de bord administrateur (avec [animated]="true" : compteur animé de 0 à la valeur).
 */
@Component({
  selector: 'app-stat-card',
  imports: [CountUpDirective],
  template: `
    <!-- Filet lumineux en haut de la carte : pseudo-élément ::before (décoratif, aucun nœud HTML en plus) -->
    <section
      class="card h-full overflow-hidden p-card mobile:p-card-m before:absolute before:inset-x-6 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-accent before:to-transparent before:opacity-60 before:content-['']"
    >
      <p class="text-body-sm text-text-muted">{{ label }}</p>
      <p class="mt-3 font-display text-stat-lg tabular-nums tracking-tight mobile:text-stat-lg-m">
        @if (animated && isNumber) {
          <!-- Chiffres intermédiaires masqués aux lecteurs d'écran ; la valeur finale est lue via sr-only. -->
          <span class="tabular-nums" aria-hidden="true" [appCountUp]="numericValue"></span>
          <span class="sr-only">{{ value }}</span>
        } @else {
          {{ value }}
        }
        @if (unit) {
          <span class="text-body text-text-muted">{{ unit }}</span>
        }
      </p>
      @if (hint) {
        <p class="mt-1 font-mono text-caption text-text-muted">{{ hint }}</p>
      }
      <!-- Contenu facultatif projeté par le parent (ex. une barre de progression) -->
      <ng-content />
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  /** Libellé au-dessus du chiffre (ex. « Formations terminées »). */
  @Input({ required: true }) label!: string;
  /** Valeur principale, affichée en grand. */
  @Input({ required: true }) value!: string | number;
  /** Unité facultative affichée en petit à côté de la valeur (ex. « % »). */
  @Input() unit = '';
  /** Précision facultative sous la valeur (ex. « sur 4 accessibles »). */
  @Input() hint = '';
  /** true : la valeur (si c'est un nombre) monte de 0 à sa valeur à l'affichage (directive countUp). */
  @Input() animated = false;

  protected get isNumber(): boolean {
    return typeof this.value === 'number';
  }

  protected get numericValue(): number {
    return Number(this.value);
  }
}
