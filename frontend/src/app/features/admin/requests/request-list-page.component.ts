import { ChangeDetectionStrategy, Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';

import { ContactRequest, ContactStatus, Level, Paginated } from '../../../core/models';
import { apiErrorMessage } from '../../../core/services/api-error.util';
import { ContactRequestService } from '../../../core/services/contact-request.service';
import { LevelService } from '../../../core/services/level.service';
import { ToastService } from '../../../core/services/toast.service';
import { RequestCountsStore } from '../../../core/stores/request-counts.store';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { RequestDetailComponent } from './request-detail/request-detail.component';
import { RequestListComponent } from './request-list/request-list.component';
import { RequestTabCounts, RequestTabsComponent } from './request-tabs/request-tabs.component';

/** Nombre de demandes par page. */
const PAGE_SIZE = 10;

/** Résultat d'un chargement : en cours, réussi (avec les données) ou en erreur. */
type LoadState<T> = { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string };

/** Action destructrice en attente de confirmation. */
type PendingAction = { type: 'reject' | 'delete'; request: ContactRequest };

/** Message de succès affiché après chaque changement de statut. */
const STATUS_TOASTS: Record<ContactStatus, string> = {
  NEW: 'Demande remise à « Nouvelle ».',
  IN_PROGRESS: 'Demande marquée « En cours ».',
  ACCEPTED: 'Demande acceptée : vous pouvez créer le compte.',
  REJECTED: 'Demande refusée.',
};

/**
 * Demandes d'inscription (maquette « Admin · Demandes », F08).
 * Page « conteneur » : elle détient l'état (filtres, sélection, action en cours), appelle les services,
 * et le passe à trois composants présentationnels : RequestTabs, RequestList et RequestDetail.
 * Même schéma de chargement que la liste des apprenants : signaux → computed → toObservable →
 * debounceTime → switchMap → toSignal.
 * Le backend vérifie de toute façon que l'appelant est ADMIN et que les transitions sont permises
 * (ex. 409 si on veut refuser une demande dont le compte a déjà été créé).
 */
@Component({
  selector: 'app-request-list-page',
  imports: [RequestTabsComponent, RequestListComponent, RequestDetailComponent, ConfirmDialogComponent],
  template: `
    <header>
      <p class="eyebrow">Administration</p>
      <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Demandes d'inscription</h1>
      <p class="mt-3 text-lead mobile:text-lead-m text-text-muted">
        Recontactez le demandeur, encaissez hors site, puis créez son compte.
      </p>
    </header>

    <section class="mt-10" aria-label="Filtres">
      <app-request-tabs [status]="status()" [counts]="tabCounts()" (statusChange)="setStatus($event)" />

      <div class="mt-6 max-w-[420px]">
        <label for="request-search" class="sr-only">Rechercher une demande</label>
        <input
          id="request-search"
          type="search"
          class="form-input"
          placeholder="Rechercher par nom, e-mail ou téléphone"
          [value]="search()"
          (input)="setSearch($any($event.target).value)"
        />
      </div>
    </section>

    <section class="mt-6" aria-label="Demandes" [attr.aria-busy]="state().status === 'loading'">
      @switch (state().status) {
        @case ('loading') {
          <div class="grid grid-cols-[minmax(0,5fr)_minmax(0,8.5fr)] gap-8 tablet:grid-cols-1">
            <div class="rounded-md border border-border-subtle bg-surface p-6">
              @for (row of skeletonRows; track row) {
                <div class="flex items-center gap-4 py-4">
                  <div class="h-11 w-11 animate-pulse rounded-full bg-surface-raised"></div>
                  <div class="h-4 flex-1 animate-pulse rounded-sm bg-surface-raised"></div>
                </div>
              }
            </div>
            <div class="h-[520px] animate-pulse rounded-md bg-surface"></div>
          </div>
        }
        @case ('error') {
          <div class="rounded-md border border-error-border bg-error-bg p-6" role="alert">
            <p class="text-body font-semibold text-error">{{ errorMessage() }}</p>
            <button type="button" class="btn-secondary mt-4" (click)="reload()">Réessayer</button>
          </div>
        }
        @case ('success') {
          @if (requests().length > 0) {
            <div class="grid grid-cols-[minmax(0,5fr)_minmax(0,8.5fr)] items-start gap-8 tablet:grid-cols-1">
              <div>
                <app-request-list
                  [requests]="requests()"
                  [selectedId]="selected()?._id ?? null"
                  (selectRequest)="selectedId.set($event._id)"
                />

                @if (pageCount() > 1) {
                  <nav class="mt-4 flex items-center justify-between gap-4" aria-label="Pagination">
                    <p class="text-body-sm text-text-muted">Page {{ page() }} / {{ pageCount() }}</p>
                    <div class="flex gap-3">
                      <button type="button" class="btn-secondary h-btn-sm px-4" [disabled]="page() === 1" (click)="page.set(page() - 1)">
                        <span aria-hidden="true">‹</span> Précédent
                      </button>
                      <button type="button" class="btn-secondary h-btn-sm px-4" [disabled]="page() >= pageCount()" (click)="page.set(page() + 1)">
                        Suivant <span aria-hidden="true">›</span>
                      </button>
                    </div>
                  </nav>
                }
              </div>

              @if (selected(); as request) {
                <app-request-detail
                  class="animate-page-rise"
                  [request]="request"
                  [level]="levelOf(request)"
                  [busy]="busy()"
                  (statusChange)="onStatusChange(request, $event)"
                  (remove)="pending.set({ type: 'delete', request })"
                />
              }
            </div>
          } @else {
            <div class="rounded-md border border-border-subtle bg-surface p-10 text-center">
              <p class="font-display text-title-md">Aucune demande</p>
              <p class="mt-2 text-body text-text-muted">
                {{ hasFilters() ? 'Aucune demande ne correspond à ce filtre.' : 'Les demandes envoyées depuis la vitrine apparaîtront ici.' }}
              </p>
              @if (hasFilters()) {
                <button type="button" class="btn-secondary mt-6" (click)="clearFilters()">Voir toutes les demandes</button>
              }
            </div>
          }
        }
      }
    </section>

    <app-confirm-dialog
      [open]="pending() !== null"
      [title]="pending()?.type === 'delete' ? 'Supprimer cette demande ?' : 'Refuser cette demande ?'"
      [message]="confirmMessage()"
      [confirmLabel]="pending()?.type === 'delete' ? 'Supprimer' : 'Refuser'"
      [danger]="true"
      [busy]="busy()"
      (confirmed)="confirmPending()"
      (cancelled)="pending.set(null)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestListPageComponent implements OnInit {
  private readonly requestService = inject(ContactRequestService);
  private readonly levelService = inject(LevelService);
  private readonly toast = inject(ToastService);
  private readonly counts = inject(RequestCountsStore);

  // --- Filtres, pagination et sélection ---
  protected readonly status = signal<ContactStatus | null>(null);
  protected readonly search = signal('');
  protected readonly page = signal(1);
  /** Demande choisie dans la liste (null → la première de la page est affichée). */
  protected readonly selectedId = signal<string | null>(null);
  /** Incrémenté pour forcer un rechargement (après une action ou « Réessayer »). */
  private readonly reloadCount = signal(0);

  /** Paramètres envoyés à GET /contact-requests ; recalculé dès qu'un signal change. */
  private readonly query = computed(() => ({
    status: this.status() ?? undefined,
    search: this.search().trim(),
    page: this.page(),
    limit: PAGE_SIZE,
    reload: this.reloadCount(), // pas envoyé à l'API : sert seulement à déclencher un nouveau calcul
  }));

  /** Liste chargée à chaque changement de `query` (switchMap annule la requête précédente). */
  protected readonly state = toSignal(
    toObservable(this.query).pipe(
      debounceTime(250),
      switchMap(({ reload, ...filters }) => this.load(this.requestService.getAll(filters))),
    ),
    { initialValue: { status: 'loading' } as LoadState<Paginated<ContactRequest>> },
  );

  /** Les 3 niveaux (pour le tarif affiché dans le détail). Erreur → liste vide, le tarif affiche « — ». */
  private readonly levels = toSignal(this.levelService.getAll().pipe(catchError(() => of<Level[]>([]))), {
    initialValue: [] as Level[],
  });

  // --- Valeurs dérivées ---
  protected readonly requests = computed(() => {
    const state = this.state();
    return state.status === 'success' ? state.data.items : [];
  });
  private readonly total = computed(() => {
    const state = this.state();
    return state.status === 'success' ? state.data.total : 0;
  });
  protected readonly errorMessage = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / PAGE_SIZE)));
  /** Demande affichée à droite : celle choisie si elle est dans la page, sinon la première. */
  protected readonly selected = computed<ContactRequest | null>(() => {
    const requests = this.requests();
    return requests.find((request) => request._id === this.selectedId()) ?? requests[0] ?? null;
  });
  protected readonly tabCounts = computed<RequestTabCounts>(() => ({
    total: this.counts.total(),
    byStatus: this.counts.byStatus(),
  }));
  protected readonly hasFilters = computed(() => this.status() !== null || !!this.search().trim());

  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  // --- Actions ---
  /** Vrai pendant un appel PATCH / DELETE. */
  protected readonly busy = signal(false);
  /** Refus ou suppression en attente de confirmation (null = fenêtre fermée). */
  protected readonly pending = signal<PendingAction | null>(null);
  protected readonly confirmMessage = computed(() => {
    const action = this.pending();
    if (!action) return '';
    const name = action.request.fullName;
    return action.type === 'delete'
      ? `La demande de ${name} sera définitivement supprimée. Un compte déjà créé n'est pas touché.`
      : `La demande de ${name} passera au statut « Refusée ». Vous pourrez la rouvrir plus tard.`;
  });

  /**
   * Paramètre d'URL ?id=… (lié automatiquement grâce à withComponentInputBinding) :
   * le tableau de bord ouvre ainsi directement une demande précise.
   * Si elle n'est pas dans la page affichée, la première demande est montrée (comportement habituel).
   */
  @Input() set id(id: string | undefined) {
    this.selectedId.set(id ?? null);
  }

  ngOnInit(): void {
    this.counts.refresh(); // compteurs des onglets à jour en arrivant sur la page
  }

  protected setStatus(status: ContactStatus | null): void {
    this.status.set(status);
    this.page.set(1);
    this.selectedId.set(null);
  }

  protected setSearch(search: string): void {
    this.search.set(search);
    this.page.set(1);
  }

  protected clearFilters(): void {
    this.status.set(null);
    this.search.set('');
    this.page.set(1);
  }

  protected reload(): void {
    this.reloadCount.update((count) => count + 1);
  }

  protected levelOf(request: ContactRequest): Level | null {
    return this.levels().find((level) => level.number === request.desiredLevel) ?? null;
  }

  /** Refuser demande une confirmation ; les autres changements sont appliqués tout de suite. */
  protected onStatusChange(request: ContactRequest, status: ContactStatus): void {
    if (status === 'REJECTED') {
      this.pending.set({ type: 'reject', request });
    } else {
      this.changeStatus(request, status);
    }
  }

  protected confirmPending(): void {
    const action = this.pending();
    if (!action) return;
    if (action.type === 'reject') {
      this.changeStatus(action.request, 'REJECTED');
    } else {
      this.deleteRequest(action.request);
    }
  }

  /** PATCH /contact-requests/:id/status puis rechargement de la liste et des compteurs. */
  private changeStatus(request: ContactRequest, status: ContactStatus): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.requestService.updateStatus(request._id, status).subscribe({
      next: () => {
        this.toast.success(STATUS_TOASTS[status]);
        this.afterAction();
      },
      error: (err) => {
        this.toast.error(apiErrorMessage(err, "Le statut n'a pas pu être modifié."));
        this.afterAction();
      },
    });
  }

  /** DELETE /contact-requests/:id */
  private deleteRequest(request: ContactRequest): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.requestService.delete(request._id).subscribe({
      next: () => {
        this.toast.success('Demande supprimée.');
        this.selectedId.set(null);
        // Dernière ligne d'une page > 1 supprimée : on recule d'une page.
        if (this.requests().length === 1 && this.page() > 1) {
          this.page.update((page) => page - 1);
        }
        this.afterAction();
      },
      error: (err) => {
        this.toast.error(apiErrorMessage(err, "La demande n'a pas pu être supprimée."));
        this.afterAction();
      },
    });
  }

  /** Après une action (réussie ou non) : fenêtre fermée, liste et compteurs rechargés. */
  private afterAction(): void {
    this.busy.set(false);
    this.pending.set(null);
    this.reload();
    this.counts.refresh();
  }

  /** Transforme un Observable de données en suite d'états : loading → success | error. */
  private load<T>(request: Observable<T>): Observable<LoadState<T>> {
    return request.pipe(
      map((data): LoadState<T> => ({ status: 'success', data })),
      catchError((err) => of<LoadState<T>>({ status: 'error', message: apiErrorMessage(err, 'Impossible de charger les demandes.') })),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
  }
}
