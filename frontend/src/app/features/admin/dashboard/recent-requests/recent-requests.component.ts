import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Stats } from '../../../../core/models';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';
import { initialsOf, shortDateLabel } from '../../requests/request-list/request-list.component';

/** Une demande telle que renvoyée par GET /stats (latestContactRequests). */
export type RecentRequest = Stats['latestContactRequests'][number];

/**
 * Bloc « Dernières demandes » du tableau de bord admin (maquette « Admin · Tableau de bord »).
 * Composant PRÉSENTATIONNEL :
 * - @Input requests : les 5 dernières demandes ; loading / error : état du chargement de la page ;
 * - @Output retry : clic sur « Réessayer » (la page relance GET /stats).
 * Chaque ligne est un lien vers /admin/requests?id=… (la page Demandes ouvre cette demande).
 */
@Component({
  selector: 'app-recent-requests',
  imports: [RouterLink, StatusBadgeComponent, LevelLabelPipe],
  template: `
    <section class="flex h-full flex-col" aria-labelledby="recent-requests-title" [attr.aria-busy]="loading">
      <div class="mb-4 flex items-center justify-between gap-4">
        <h2 id="recent-requests-title" class="text-lead font-semibold mobile:text-lead-m">Dernières demandes</h2>
        <a routerLink="/admin/requests" class="group inline-flex min-h-11 items-center gap-1 text-body-sm font-semibold text-text hover:text-accent-light">
          Voir toutes les demandes
          <span class="transition-transform duration-fast ease-standard group-hover:translate-x-0.5" aria-hidden="true">›</span>
        </a>
      </div>

      <div class="flex-1 overflow-hidden rounded-md border border-border-subtle bg-surface">
        @if (loading) {
          @for (row of skeletonRows; track row) {
            <div class="flex items-center gap-4 border-b border-border-subtle px-5 py-4 last:border-b-0">
              <div class="h-11 w-11 shrink-0 animate-pulse rounded-full bg-surface-raised"></div>
              <div class="flex-1 space-y-2">
                <div class="h-3.5 w-2/5 animate-pulse rounded-sm bg-surface-raised"></div>
                <div class="h-3 w-1/4 animate-pulse rounded-sm bg-surface-raised"></div>
              </div>
              <div class="h-7 w-24 animate-pulse rounded-pill bg-surface-raised"></div>
            </div>
          }
        } @else if (error) {
          <div class="p-6" role="alert">
            <p class="text-body font-semibold text-error">{{ error }}</p>
            <button type="button" class="btn-secondary mt-4" (click)="retry.emit()">Réessayer</button>
          </div>
        } @else {
          <!-- En-têtes visibles à partir de la tablette (sur mobile, les lignes s'empilent). -->
          <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-4 border-b border-border-subtle bg-bg-sunken px-5 py-3 font-mono text-table-head uppercase text-text-muted mobile:hidden" aria-hidden="true">
            <span>Demandeur</span><span>Niveau souhaité</span><span>Reçue</span><span class="w-28">Statut</span>
          </div>
          <ul>
            @for (request of requests; track request._id) {
              <li class="border-b border-border-subtle last:border-b-0">
                <a
                  routerLink="/admin/requests"
                  [queryParams]="{ id: request._id }"
                  class="grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 transition-colors duration-instant hover:bg-surface-raised mobile:grid-cols-[minmax(0,1fr)_auto]"
                  [attr.aria-label]="'Ouvrir la demande de ' + request.fullName"
                >
                  <span class="flex min-w-0 items-center gap-3">
                    <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-avatar text-caption font-semibold text-text-muted" aria-hidden="true">
                      {{ initials(request.fullName) }}
                    </span>
                    <span class="min-w-0">
                      <span class="block truncate text-body-sm font-semibold">{{ request.fullName }}</span>
                      <span class="block truncate text-body-sm text-text-muted">{{ request.email }}</span>
                      <!-- Sur mobile : niveau et date sous le nom -->
                      <span class="hidden text-caption text-text-muted mobile:block">
                        {{ request.desiredLevel | levelLabel }} · {{ dateLabel(request.createdAt) }}
                      </span>
                    </span>
                  </span>
                  <span class="text-body-sm mobile:hidden">{{ request.desiredLevel | levelLabel }}</span>
                  <span class="font-mono text-body-sm text-text-muted mobile:hidden">{{ dateLabel(request.createdAt) }}</span>
                  <span class="w-28"><app-status-badge [status]="request.status" /></span>
                </a>
              </li>
            } @empty {
              <li class="px-6 py-10 text-center">
                <p class="font-display text-title-md">Aucune demande pour l'instant</p>
                <p class="mt-2 text-body-sm text-text-muted">Les demandes envoyées depuis le site apparaîtront ici.</p>
              </li>
            }
          </ul>
        }
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecentRequestsComponent {
  /** Les dernières demandes (déjà triées par l'API, la plus récente d'abord). */
  @Input() requests: RecentRequest[] = [];
  /** true pendant le chargement : squelettes. */
  @Input() loading = false;
  /** Message d'erreur (vide = pas d'erreur). */
  @Input() error = '';
  /** Clic sur « Réessayer ». */
  @Output() readonly retry = new EventEmitter<void>();

  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  protected initials(fullName: string): string {
    return initialsOf(fullName);
  }

  protected dateLabel(iso: string): string {
    return shortDateLabel(iso);
  }
}
