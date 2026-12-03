import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { LevelNumber, UserStatus } from '../../../../core/models';
import { LEVEL_LABELS } from '../../../../shared/pipes/level-label.pipe';

/** Nombre d'apprenants par statut (chips) ; null = compteur indisponible. */
export type StatusCounts = Record<'all' | UserStatus, number | null>;

/**
 * Barre de filtres de la liste des apprenants (maquette « Admin · Apprenants ») :
 * recherche texte, liste déroulante des niveaux et chips de statut.
 * Composant PRÉSENTATIONNEL : il affiche les valeurs reçues (@Input) et prévient la page
 * à chaque changement (@Output) ; c'est la page qui recharge la liste.
 */
@Component({
  selector: 'app-user-filters',
  template: `
    <div class="flex flex-wrap items-center gap-4">
      <!-- Recherche -->
      <div class="relative w-full max-w-[420px]">
        <label for="user-search" class="sr-only">Rechercher un apprenant</label>
        <svg class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="user-search"
          type="search"
          class="form-input pl-11"
          placeholder="Rechercher par nom ou e-mail"
          [value]="search"
          (input)="searchChange.emit($any($event.target).value)"
        />
      </div>

      <!-- Niveau -->
      <div class="w-full max-w-[190px] mobile:max-w-none">
        <label for="user-level" class="sr-only">Filtrer par niveau</label>
        <select
          id="user-level"
          class="form-input bg-bg"
          [value]="level ?? ''"
          (change)="onLevelChange($any($event.target).value)"
        >
          <option value="">Tous les niveaux</option>
          @for (option of levelOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
      </div>

      <p class="ml-auto text-body-sm text-text-muted mobile:ml-0" aria-live="polite">
        {{ shown }} {{ shown > 1 ? 'apprenants affichés' : 'apprenant affiché' }}
      </p>
    </div>

    <!-- Chips de statut -->
    <div class="mt-6 flex flex-wrap gap-3" role="group" aria-label="Filtrer par statut">
      @for (chip of chips; track chip.label) {
        <button
          type="button"
          class="inline-flex h-touch items-center gap-2 rounded-chip border px-5 text-body-sm font-semibold transition-colors duration-fast"
          [class]="
            status === chip.value
              ? 'border-accent bg-accent text-text-on-accent'
              : 'border-border-subtle text-text-muted hover:border-border-strong hover:text-text'
          "
          [attr.aria-pressed]="status === chip.value"
          (click)="statusChange.emit(chip.value)"
        >
          {{ chip.label }}
          @if (counts[chip.key] !== null) {
            <span class="font-mono text-caption opacity-80">{{ counts[chip.key] }}</span>
          }
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFiltersComponent {
  @Input() search = '';
  @Input() level: LevelNumber | null = null;
  /** null = « Tous ». */
  @Input() status: UserStatus | null = null;
  @Input() counts: StatusCounts = { all: null, active: null, expired: null, inactive: null };
  /** Nombre total d'apprenants correspondant aux filtres. */
  @Input() shown = 0;

  @Output() searchChange = new EventEmitter<string>();
  @Output() levelChange = new EventEmitter<LevelNumber | null>();
  @Output() statusChange = new EventEmitter<UserStatus | null>();

  /** Options de la liste déroulante, construites à partir des libellés du pipe levelLabel. */
  protected readonly levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({
    value,
    label: `N${value} · ${label}`,
  }));

  /** key : clé dans `counts` ; value : valeur envoyée au filtre (null = pas de filtre). */
  protected readonly chips: { label: string; key: keyof StatusCounts; value: UserStatus | null }[] = [
    { label: 'Tous', key: 'all', value: null },
    { label: 'Actifs', key: 'active', value: 'active' },
    { label: 'Expirés', key: 'expired', value: 'expired' },
    { label: 'Désactivés', key: 'inactive', value: 'inactive' },
  ];

  /** La liste déroulante renvoie du texte ('' ou '1'…'3') : on le convertit en numéro de niveau. */
  protected onLevelChange(value: string): void {
    this.levelChange.emit(value ? (Number(value) as LevelNumber) : null);
  }
}
