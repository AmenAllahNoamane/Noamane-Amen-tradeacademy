import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { ContactStatus } from '../../../../core/models';

/** Compteurs affichés dans les onglets ; null = pas encore chargés. */
export interface RequestTabCounts {
  total: number | null;
  byStatus: Record<ContactStatus, number> | null;
}

/**
 * Onglets de statut de la page Demandes (maquette : « Toutes 8 · Nouvelles 4 · En cours 2… »).
 * Composant PRÉSENTATIONNEL : reçoit le statut actif et les compteurs (@Input),
 * émet le statut choisi (@Output statusChange, null = « Toutes »).
 */
@Component({
  selector: 'app-request-tabs',
  template: `
    <div class="flex gap-2 overflow-x-auto border-b border-border-subtle" role="group" aria-label="Filtrer par statut">
      @for (tab of tabs; track tab.label) {
        <button
          type="button"
          class="-mb-px flex h-touch shrink-0 items-center gap-2 rounded-t-md border-b-2 px-6 text-body font-semibold transition-colors duration-fast mobile:px-4"
          [class]="status === tab.value ? 'border-accent bg-accent-tint text-text' : 'border-transparent text-text-muted hover:bg-surface hover:text-text'"
          [attr.aria-pressed]="status === tab.value"
          (click)="statusChange.emit(tab.value)"
        >
          {{ tab.label }}
          <!-- « !== null » et pas un simple @if (count) : 0 est un compteur valide à afficher -->
          @if (countOf(tab.value) !== null) {
            <span class="font-mono text-caption opacity-80">{{ countOf(tab.value) }}</span>
          }
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestTabsComponent {
  /** Statut sélectionné (null = toutes les demandes). */
  @Input() status: ContactStatus | null = null;
  @Input() counts: RequestTabCounts = { total: null, byStatus: null };
  @Output() statusChange = new EventEmitter<ContactStatus | null>();

  protected readonly tabs: { label: string; value: ContactStatus | null }[] = [
    { label: 'Toutes', value: null },
    { label: 'Nouvelles', value: 'NEW' },
    { label: 'En cours', value: 'IN_PROGRESS' },
    { label: 'Acceptées', value: 'ACCEPTED' },
    { label: 'Refusées', value: 'REJECTED' },
  ];

  /** Compteur d'un onglet (null si inconnu). */
  protected countOf(value: ContactStatus | null): number | null {
    if (value === null) return this.counts.total;
    return this.counts.byStatus ? this.counts.byStatus[value] : null;
  }
}
