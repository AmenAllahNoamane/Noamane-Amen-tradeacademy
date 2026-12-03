import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * Carte de statistique « libellé / grand chiffre / précision » (maquette « Apprenant · Tableau de bord »).
 * Composant PRÉSENTATIONNEL : il affiche ce qu'on lui donne (@Input), sans aucune logique métier.
 *
 * Utilisation : <app-stat-card label="Leçons terminées" [value]="12" hint="sur 30 leçons" />
 * Utilisé par : tableau de bord apprenant (formations terminées / en cours), page profil (progression).
 */
@Component({
  selector: 'app-stat-card',
  template: `
    <section class="h-full rounded-md border border-border-subtle bg-surface p-card mobile:p-card-m">
      <p class="text-body-sm text-text-muted">{{ label }}</p>
      <p class="mt-3 font-display text-stat-lg mobile:text-stat-lg-m">
        {{ value }}
        @if (unit) {
          <span class="text-body text-text-muted">{{ unit }}</span>
        }
      </p>
      @if (hint) {
        <p class="mt-1 font-mono text-caption text-text-muted">{{ hint }}</p>
      }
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
}
