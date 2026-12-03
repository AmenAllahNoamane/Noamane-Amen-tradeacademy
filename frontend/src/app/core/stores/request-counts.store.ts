import { Injectable, computed, inject, signal } from '@angular/core';

import { ContactStatus } from '../models';
import { StatsService } from '../services/stats.service';

/**
 * Nombre de demandes d'inscription par statut, partagé entre :
 * - la barre latérale de l'administration (badge « Demandes 4 » = demandes NEW) ;
 * - les onglets de la page Demandes (Toutes 8 · Nouvelles 4 · En cours 2…).
 * Les compteurs viennent de GET /stats (contactRequests.byStatus) : un seul appel pour tous les statuts.
 * Store en Signals : la page appelle refresh() après chaque changement de statut, et la barre latérale
 * se met à jour toute seule car elle lit le même signal.
 */
@Injectable({ providedIn: 'root' })
export class RequestCountsStore {
  private readonly statsService = inject(StatsService);

  private readonly _byStatus = signal<Record<ContactStatus, number> | null>(null);

  /** Compteurs par statut (null tant qu'ils ne sont pas chargés ou si l'appel a échoué). */
  readonly byStatus = this._byStatus.asReadonly();
  /** Total toutes demandes confondues. */
  readonly total = computed(() => {
    const counts = this._byStatus();
    return counts ? Object.values(counts).reduce((sum, count) => sum + count, 0) : null;
  });
  /** Demandes à traiter (NEW) : badge de la barre latérale. */
  readonly newCount = computed(() => this._byStatus()?.NEW ?? 0);

  /** Recharge les compteurs. En cas d'erreur on garde les anciens (le badge n'est qu'une aide). */
  refresh(): void {
    this.statsService.get().subscribe({
      next: (stats) => this._byStatus.set(stats.contactRequests.byStatus),
      error: () => undefined, // l'errorInterceptor a déjà géré les 401 ; rien d'autre à faire ici
    });
  }
}
