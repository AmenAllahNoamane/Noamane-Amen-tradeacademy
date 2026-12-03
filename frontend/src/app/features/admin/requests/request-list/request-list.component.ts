import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { ContactRequest } from '../../../../core/models';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';

/** Initiales d'un nom complet : « Sarra Ben Amor » → « SB » (premier et deuxième mot). */
export function initialsOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
}

/**
 * Date courte d'une demande, comme la maquette :
 * « il y a 2 h » (aujourd'hui), « hier », sinon « 28/11 ».
 * `now` est un paramètre pour pouvoir tester la fonction avec une date fixe.
 */
export function shortDateLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);

  if (date >= startOfToday) {
    const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60000));
    return minutes < 60 ? `il y a ${minutes} min` : `il y a ${Math.floor(minutes / 60)} h`;
  }
  if (date >= startOfYesterday) {
    return 'hier';
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

/**
 * Colonne de gauche de la page Demandes : une ligne par demande (avatar, nom, niveau souhaité,
 * badge de statut, date). Une demande NEW a une puce devant le nom (« non lue »).
 * Composant PRÉSENTATIONNEL : @Input requests / selectedId, @Output selectRequest (demande cliquée).
 */
@Component({
  selector: 'app-request-list',
  imports: [StatusBadgeComponent, LevelLabelPipe],
  template: `
    <ul class="overflow-hidden rounded-md border border-border-subtle bg-surface">
      @for (request of requests; track request._id) {
        <li class="border-b border-border-subtle last:border-b-0">
          <button
            type="button"
            class="flex w-full items-center gap-4 border-l-2 px-6 py-5 text-left transition-colors duration-instant"
            [class]="
              request._id === selectedId
                ? 'border-l-accent bg-surface-raised'
                : 'border-l-transparent hover:bg-surface-raised'
            "
            [attr.aria-current]="request._id === selectedId ? 'true' : null"
            (click)="selectRequest.emit(request)"
          >
            <span
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-strong bg-avatar text-body-sm font-semibold"
              aria-hidden="true"
            >
              {{ initials(request.fullName) }}
            </span>

            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-2 text-body font-semibold">
                @if (request.status === 'NEW') {
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-text" aria-hidden="true"></span>
                  <span class="sr-only">Non traitée :</span>
                }
                <span class="truncate">{{ request.fullName }}</span>
              </span>
              <span class="mt-0.5 block truncate text-body-sm text-text-muted">
                Souhaite : {{ request.desiredLevel | levelLabel }}
              </span>
            </span>

            <span class="flex shrink-0 flex-col items-end gap-2">
              <app-status-badge [status]="request.status" />
              <span class="font-mono text-caption text-text-muted">{{ dateLabel(request.createdAt) }}</span>
            </span>
          </button>
        </li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestListComponent {
  @Input({ required: true }) requests: ContactRequest[] = [];
  /** Demande affichée dans le panneau de détail (ligne surlignée). */
  @Input() selectedId: string | null = null;
  @Output() selectRequest = new EventEmitter<ContactRequest>();

  protected readonly initials = initialsOf;
  protected readonly dateLabel = (iso: string) => shortDateLabel(iso);
}
