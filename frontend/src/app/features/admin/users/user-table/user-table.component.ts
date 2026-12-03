import { DatePipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UserListItem } from '../../../../core/models';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';
import { UserDisplayStatus } from '../../../../shared/pipes/status-label.pipe';

/** En dessous de ce nombre de jours restants, un accès actif est affiché « Expire bientôt ». */
export const EXPIRING_SOON_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Nombre de jours entre maintenant et une date (négatif si la date est passée). */
export function daysUntil(isoDate: string, now = Date.now()): number {
  return Math.ceil((new Date(isoDate).getTime() - now) / DAY_MS);
}

/** Statut affiché : celui de l'API, sauf « active » qui devient « expiring » à moins de 30 jours de la fin. */
export function displayStatus(user: UserListItem, now = Date.now()): UserDisplayStatus {
  if (user.status === 'active' && user.enrollment && daysUntil(user.enrollment.endDate, now) <= EXPIRING_SOON_DAYS) {
    return 'expiring';
  }
  return user.status;
}

/**
 * Tableau des apprenants (maquette « Admin · Apprenants »).
 * Composant PRÉSENTATIONNEL : reçoit les lignes (@Input users) et signale à la page la demande
 * d'activation / désactivation (@Output toggleActive). Il n'appelle aucun service.
 * Les pipes levelLabel (niveau) et statusLabel (via StatusBadge) traduisent les codes de l'API.
 */
@Component({
  selector: 'app-user-table',
  imports: [RouterLink, DatePipe, UpperCasePipe, LevelLabelPipe, StatusBadgeComponent],
  template: `
    <div class="overflow-x-auto rounded-md border border-border-subtle bg-surface">
      <table class="w-full min-w-[920px] border-collapse text-left">
        <thead class="bg-bg-sunken">
          <tr class="font-mono text-table-head uppercase text-text-muted">
            <th scope="col" class="px-6 py-5 font-medium">Apprenant</th>
            <th scope="col" class="px-4 py-5 font-medium">Niveau</th>
            <th scope="col" class="px-4 py-5 font-medium">Accès</th>
            <th scope="col" class="px-4 py-5 font-medium">Expiration</th>
            <th scope="col" class="px-4 py-5 font-medium">Statut</th>
            <th scope="col" class="px-6 py-5 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (user of users; track user._id) {
            <tr class="border-t border-border-subtle transition-colors duration-instant hover:bg-surface-raised">
              <!-- Apprenant -->
              <td class="px-6 py-4">
                <div class="flex items-center gap-4">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-strong bg-avatar font-mono text-caption text-text-muted" aria-hidden="true">
                    {{ initials(user) }}
                  </span>
                  <div class="min-w-0">
                    <p class="truncate text-body-sm font-semibold">{{ user.firstName }} {{ user.lastName }}</p>
                    <p class="truncate text-body-sm text-text-muted">{{ user.email }}</p>
                  </div>
                </div>
              </td>

              <!-- Niveau -->
              <td class="px-4 py-4">
                @if (user.enrollment; as enrollment) {
                  <span class="inline-flex h-9 items-center whitespace-nowrap rounded-xs border border-border-strong px-3 font-mono text-caption font-medium">
                    N{{ enrollment.level.number }}&nbsp;{{ enrollment.level | levelLabel | uppercase }}
                  </span>
                } @else {
                  <span class="text-body-sm text-text-muted">Aucun</span>
                }
              </td>

              <!-- Accès (durée) -->
              <td class="px-4 py-4 font-mono text-body-sm" [class.text-text-muted]="user.status === 'inactive'">
                @if (user.enrollment; as enrollment) {
                  {{ enrollment.durationMonths === 12 ? '1 an' : '6 mois' }}
                } @else {
                  —
                }
              </td>

              <!-- Expiration -->
              <td class="px-4 py-4">
                @if (user.enrollment; as enrollment) {
                  <p class="font-mono text-body-sm">{{ enrollment.endDate | date: 'dd/MM/yyyy' }}</p>
                  <p class="text-body-sm text-text-muted">{{ expirationHint(user) }}</p>
                } @else {
                  <span class="text-body-sm text-text-muted">—</span>
                }
              </td>

              <!-- Statut -->
              <td class="px-4 py-4">
                <app-status-badge [status]="statusOf(user)" />
              </td>

              <!-- Actions -->
              <td class="px-6 py-4">
                <div class="flex justify-end gap-1">
                  <a
                    [routerLink]="['/admin/users', user._id, 'edit']"
                    class="flex h-touch w-touch items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-surface-raised hover:text-text"
                    [attr.aria-label]="'Modifier ' + user.firstName + ' ' + user.lastName"
                    title="Modifier"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
                    </svg>
                  </a>
                  <button
                    type="button"
                    class="flex h-touch w-touch items-center justify-center rounded-md transition-colors duration-fast hover:bg-surface-raised"
                    [class]="user.isActive ? 'text-text-muted hover:text-error' : 'text-text-muted hover:text-success'"
                    [attr.aria-label]="(user.isActive ? 'Désactiver ' : 'Réactiver ') + user.firstName + ' ' + user.lastName"
                    [title]="user.isActive ? 'Désactiver le compte' : 'Réactiver le compte'"
                    (click)="toggleActive.emit(user)"
                  >
                    @if (user.isActive) {
                      <!-- Cercle barré : désactiver -->
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="8.5" />
                        <path d="m6 6 12 12" />
                      </svg>
                    } @else {
                      <!-- Bouton marche : réactiver -->
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                        <path d="M12 3v8M7 6.3a7.5 7.5 0 1 0 10 0" />
                      </svg>
                    }
                  </button>
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserTableComponent {
  @Input({ required: true }) users: UserListItem[] = [];

  /** Clic sur « Désactiver » / « Réactiver » : la page demande confirmation puis appelle l'API. */
  @Output() toggleActive = new EventEmitter<UserListItem>();

  protected initials(user: UserListItem): string {
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }

  protected statusOf(user: UserListItem): UserDisplayStatus {
    return displayStatus(user);
  }

  /** Ligne sous la date : « dans 195 j », « expiré depuis 11 j » ou « accès suspendu ». */
  protected expirationHint(user: UserListItem): string {
    if (!user.isActive) {
      return 'accès suspendu';
    }
    if (!user.enrollment) {
      return '';
    }
    const days = daysUntil(user.enrollment.endDate);
    if (days > 0) {
      return `dans ${days} j`;
    }
    return days === 0 ? "expire aujourd'hui" : `expiré depuis ${-days} j`;
  }
}
