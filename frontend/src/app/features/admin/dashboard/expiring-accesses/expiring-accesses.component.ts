import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Stats } from '../../../../core/models';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';

/** Un accès qui expire, tel que renvoyé par GET /stats (expiringAccesses.items). */
export type ExpiringAccess = Stats['expiringAccesses']['items'][number];

/** Seuil « urgent » : moins de 30 jours → couleur warning, sinon info. */
const URGENT_DAYS = 30;

/**
 * Bloc « Accès qui expirent » du tableau de bord admin (fenêtre de 60 jours).
 * Composant PRÉSENTATIONNEL :
 * - @Input items (les premiers accès, le plus proche d'abord), total, days, loading, error ;
 * - @Output retry.
 * Chaque ligne mène à la fiche de l'apprenant (/admin/users/:id/edit) pour renouveler l'accès.
 */
@Component({
  selector: 'app-expiring-accesses',
  imports: [RouterLink, DatePipe, LevelLabelPipe],
  template: `
    <section class="rounded-md border border-border-subtle bg-surface p-card mobile:p-card-m" aria-labelledby="expiring-title" [attr.aria-busy]="loading">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="expiring-title" class="text-lead font-semibold mobile:text-lead-m">Accès qui expirent</h2>
          <p class="text-body-sm text-text-muted">Dans les {{ days }} prochains jours · à relancer pour renouvellement</p>
        </div>
        @if (!loading && !error) {
          <p class="font-mono text-caption text-text-muted">{{ total }} au total</p>
        }
      </div>

      <div class="mt-4">
        @if (loading) {
          @for (row of skeletonRows; track row) {
            <div class="flex items-center gap-3 border-b border-border-subtle py-4 last:border-b-0">
              <div class="h-11 w-11 shrink-0 animate-pulse rounded-full bg-surface-raised"></div>
              <div class="flex-1 space-y-2">
                <div class="h-3.5 w-1/3 animate-pulse rounded-sm bg-surface-raised"></div>
                <div class="h-3 w-1/2 animate-pulse rounded-sm bg-surface-raised"></div>
              </div>
            </div>
          }
        } @else if (error) {
          <div role="alert">
            <p class="text-body font-semibold text-error">{{ error }}</p>
            <button type="button" class="btn-secondary mt-4" (click)="retry.emit()">Réessayer</button>
          </div>
        } @else {
          <ul class="grid grid-cols-2 gap-x-8 tablet:grid-cols-1">
            @for (access of items; track access.user._id) {
              <li class="border-b border-border-subtle">
                <a
                  [routerLink]="['/admin/users', access.user._id, 'edit']"
                  class="-mx-2 flex items-center gap-3 rounded-md px-2 py-4 transition-colors duration-instant hover:bg-surface-raised"
                  [attr.aria-label]="ariaLabel(access)"
                >
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-avatar text-caption font-semibold text-text-muted" aria-hidden="true">
                    {{ access.user.firstName.charAt(0) }}{{ access.user.lastName.charAt(0) }}
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-body-sm font-semibold">{{ access.user.firstName }} {{ access.user.lastName }}</span>
                    <span class="block text-body-sm text-text-muted">
                      {{ access.level | levelLabel }} · le
                      <span class="font-mono">{{ access.endDate | date: 'dd/MM/yyyy' }}</span>
                    </span>
                  </span>
                  <span
                    class="inline-flex shrink-0 items-center gap-1.5 rounded-pill border px-2.5 py-1 font-mono text-caption tabular-nums"
                    [class]="access.daysLeft <= urgentDays ? 'border-warning-border bg-warning-bg text-warning' : 'border-info-border bg-info-bg text-info'"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"></span>
                    dans {{ access.daysLeft }} j
                  </span>
                </a>
              </li>
            } @empty {
              <li class="col-span-full py-8 text-center">
                <p class="font-display text-title-md mobile:text-title-md-m">Aucun accès à renouveler</p>
                <p class="mt-2 text-body-sm text-text-muted">Aucun accès actif ne se termine dans les {{ days }} prochains jours.</p>
              </li>
            }
          </ul>
          @if (total > items.length) {
            <a routerLink="/admin/users" class="mt-4 inline-flex min-h-11 items-center gap-1 text-body-sm font-semibold hover:text-accent-light">
              Voir les {{ total }} apprenants concernés dans la liste
              <span aria-hidden="true">›</span>
            </a>
          }
        }
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpiringAccessesComponent {
  /** Accès qui expirent, le plus proche d'abord. */
  @Input() items: ExpiringAccess[] = [];
  /** Nombre total d'accès concernés (la liste peut être tronquée). */
  @Input() total = 0;
  /** Fenêtre en jours (60). */
  @Input() days = 60;
  @Input() loading = false;
  @Input() error = '';
  @Output() readonly retry = new EventEmitter<void>();

  protected readonly urgentDays = URGENT_DAYS;
  protected readonly skeletonRows = [1, 2, 3, 4];

  /** Nom accessible du lien : « Ines Mansour, accès Débutant, expire dans 9 jours ». */
  protected ariaLabel(access: ExpiringAccess): string {
    const days = access.daysLeft > 1 ? `${access.daysLeft} jours` : `${access.daysLeft} jour`;
    return `${access.user.firstName} ${access.user.lastName}, accès ${access.level.title}, expire dans ${days}`;
  }
}
