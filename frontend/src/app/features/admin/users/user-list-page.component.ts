import { ChangeDetectionStrategy, Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';

import { LevelNumber, Paginated, UserListItem, UserStatus } from '../../../core/models';
import { apiErrorMessage } from '../../../core/services/api-error.util';
import { StatsService } from '../../../core/services/stats.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserService } from '../../../core/services/user.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusCounts, UserFiltersComponent } from './user-filters/user-filters.component';
import { UserTableComponent } from './user-table/user-table.component';

/** Nombre d'apprenants par page (maquette : 10 lignes). */
const PAGE_SIZE = 10;

/** Résultat d'un chargement : en cours, réussi (avec les données) ou en erreur. */
type LoadState<T> = { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string };

/**
 * Liste des apprenants (maquette « Admin · Apprenants », F05).
 * - Filtres (recherche, niveau, statut) et page courante = signaux ; dès qu'un signal change,
 *   la liste est rechargée (toObservable → switchMap : l'ancienne requête est annulée).
 * - Activation / désactivation après confirmation (ConfirmDialog), via UserService.update.
 * Le backend vérifie de toute façon que l'appelant est ADMIN (requireRole).
 */
@Component({
  selector: 'app-user-list-page',
  imports: [RouterLink, UserFiltersComponent, UserTableComponent, ConfirmDialogComponent],
  template: `
    <header class="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p class="eyebrow">Administration</p>
        <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Apprenants</h1>
        <p class="mt-3 text-body text-text-muted">
          @if (counts().active !== null) {
            {{ counts().active }} {{ counts().active === 1 ? 'compte actif' : 'comptes actifs' }} ·
          }
          l'inscription publique est désactivée, les comptes sont créés ici.
        </p>
      </div>
      <a routerLink="/admin/users/new" class="btn-primary">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Créer un compte
      </a>
    </header>

    <section class="mt-10" aria-label="Filtres">
      <app-user-filters
        [search]="search()"
        [level]="level()"
        [status]="status()"
        [counts]="counts()"
        [shown]="total()"
        (searchChange)="setFilter(search, $event)"
        (levelChange)="setFilter(level, $event)"
        (statusChange)="setFilter(status, $event)"
      />
    </section>

    <section class="mt-6" aria-label="Liste des apprenants" [attr.aria-busy]="state().status === 'loading'">
      @switch (state().status) {
        @case ('loading') {
          <!-- Squelette de chargement -->
          <div class="rounded-md border border-border-subtle bg-surface p-6">
            @for (row of skeletonRows; track row) {
              <div class="flex items-center gap-4 py-3">
                <div class="h-11 w-11 animate-pulse rounded-full bg-surface-raised"></div>
                <div class="h-4 flex-1 animate-pulse rounded-sm bg-surface-raised"></div>
              </div>
            }
          </div>
        }
        @case ('error') {
          <div class="rounded-md border border-error-border bg-error-bg p-6" role="alert">
            <p class="text-body font-semibold text-error">{{ errorMessage() }}</p>
            <button type="button" class="btn-secondary mt-4" (click)="reload()">Réessayer</button>
          </div>
        }
        @case ('success') {
          @if (users().length > 0) {
            <app-user-table [users]="users()" (toggleActive)="askToggle($event)" />

            <!-- Pagination -->
            <nav class="mt-6 flex flex-wrap items-center justify-between gap-4" aria-label="Pagination">
              <p class="text-body-sm text-text-muted">Affichage de {{ rangeLabel() }} sur {{ total() }}</p>
              <div class="flex gap-3">
                <button type="button" class="btn-secondary h-btn-sm px-4" [disabled]="page() === 1" (click)="page.set(page() - 1)">
                  <span aria-hidden="true">‹</span> Précédent
                </button>
                <button type="button" class="btn-secondary h-btn-sm px-4" [disabled]="page() >= pageCount()" (click)="page.set(page() + 1)">
                  Suivant <span aria-hidden="true">›</span>
                </button>
              </div>
            </nav>
          } @else {
            <div class="rounded-md border border-border-subtle bg-surface p-10 text-center">
              <p class="font-display text-title-md">Aucun apprenant trouvé</p>
              <p class="mt-2 text-body text-text-muted">
                {{ hasFilters() ? 'Modifiez ou effacez les filtres pour élargir la recherche.' : 'Créez le premier compte apprenant.' }}
              </p>
              @if (hasFilters()) {
                <button type="button" class="btn-secondary mt-6" (click)="clearFilters()">Effacer les filtres</button>
              }
            </div>
          }
        }
      }
    </section>

    <app-confirm-dialog
      [open]="pendingToggle() !== null"
      [title]="pendingToggle()?.isActive ? 'Désactiver ce compte ?' : 'Réactiver ce compte ?'"
      [message]="confirmMessage()"
      [confirmLabel]="pendingToggle()?.isActive ? 'Désactiver' : 'Réactiver'"
      [danger]="!!pendingToggle()?.isActive"
      [busy]="toggling()"
      (confirmed)="confirmToggle()"
      (cancelled)="pendingToggle.set(null)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListPageComponent {
  private readonly userService = inject(UserService);
  private readonly statsService = inject(StatsService);
  private readonly toast = inject(ToastService);

  // --- Filtres et pagination (état de la page) ---
  protected readonly search = signal('');
  protected readonly level = signal<LevelNumber | null>(null);
  protected readonly status = signal<UserStatus | null>(null);
  protected readonly page = signal(1);
  /** Incrémenté pour forcer un rechargement (après une modification ou « Réessayer »). */
  private readonly reloadCount = signal(0);

  /** Paramètres envoyés à GET /users ; recalculé dès qu'un des signaux ci-dessus change. */
  private readonly query = computed(() => ({
    search: this.search().trim(),
    level: this.level() ?? undefined,
    status: this.status() ?? undefined,
    page: this.page(),
    limit: PAGE_SIZE,
    reload: this.reloadCount(), // pas envoyé à l'API : sert seulement à déclencher un nouveau calcul
  }));

  /**
   * Liste chargée à chaque changement de `query`.
   * debounceTime(250) : on attend une courte pause dans la frappe avant d'appeler l'API.
   * switchMap : si une nouvelle recherche arrive, la requête précédente est annulée.
   */
  protected readonly state = toSignal(
    toObservable(this.query).pipe(
      debounceTime(250),
      switchMap(({ reload, ...filters }) => this.load(this.userService.getAll(filters))),
    ),
    { initialValue: { status: 'loading' } as LoadState<Paginated<UserListItem>> },
  );

  /** Compteurs des chips (GET /stats), rechargés avec la liste. */
  private readonly stats = toSignal(
    toObservable(this.reloadCount).pipe(
      switchMap(() => this.statsService.get().pipe(catchError(() => of(null)))),
    ),
    { initialValue: null },
  );

  // --- Valeurs dérivées pour le gabarit ---
  protected readonly users = computed(() => {
    const state = this.state();
    return state.status === 'success' ? state.data.items : [];
  });
  protected readonly total = computed(() => {
    const state = this.state();
    return state.status === 'success' ? state.data.total : 0;
  });
  protected readonly errorMessage = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / PAGE_SIZE)));
  /** « 1–10 », « 11–20 »… */
  protected readonly rangeLabel = computed(() => {
    const first = (this.page() - 1) * PAGE_SIZE + 1;
    return `${first}–${first + this.users().length - 1}`;
  });
  protected readonly counts = computed<StatusCounts>(() => {
    const students = this.stats()?.students;
    return students
      ? { all: students.total, active: students.active, expired: students.expired, inactive: students.inactive }
      : { all: null, active: null, expired: null, inactive: null };
  });
  protected readonly hasFilters = computed(() => !!this.search().trim() || this.level() !== null || this.status() !== null);

  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  // --- Activation / désactivation ---
  /** Apprenant en attente de confirmation (null = fenêtre fermée). */
  protected readonly pendingToggle = signal<UserListItem | null>(null);
  protected readonly toggling = signal(false);
  protected readonly confirmMessage = computed(() => {
    const user = this.pendingToggle();
    if (!user) return '';
    const name = `${user.firstName} ${user.lastName}`;
    return user.isActive
      ? `${name} ne pourra plus se connecter ni accéder aux formations. Vous pourrez réactiver le compte à tout moment.`
      : `${name} pourra de nouveau se connecter et retrouvera l'accès à son niveau (si son inscription est valide).`;
  });

  /**
   * Change un filtre et revient à la page 1 (la page 3 d'une recherche n'a pas de sens pour une autre).
   * Le même code sert aux trois filtres : on reçoit le signal à modifier.
   */
  protected setFilter<T>(filter: WritableSignal<T>, value: T): void {
    filter.set(value);
    this.page.set(1);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.level.set(null);
    this.status.set(null);
    this.page.set(1);
  }

  protected reload(): void {
    this.reloadCount.update((count) => count + 1);
  }

  protected askToggle(user: UserListItem): void {
    this.pendingToggle.set(user);
  }

  /** PUT /users/:id { isActive } puis rechargement de la liste et des compteurs. */
  protected confirmToggle(): void {
    const user = this.pendingToggle();
    if (!user || this.toggling()) return;
    this.toggling.set(true);

    this.userService.update(user._id, { isActive: !user.isActive }).subscribe({
      next: () => {
        this.toast.success(user.isActive ? 'Compte désactivé.' : 'Compte réactivé.');
        this.toggling.set(false);
        this.pendingToggle.set(null);
        // Avec un filtre de statut, la ligne disparaît : si c'était la dernière de la page, on recule d'une page.
        if (this.status() !== null && this.users().length === 1 && this.page() > 1) {
          this.page.update((page) => page - 1);
        }
        this.reload();
      },
      error: (err) => {
        this.toast.error(apiErrorMessage(err, "Le compte n'a pas pu être modifié."));
        this.toggling.set(false);
        this.pendingToggle.set(null);
      },
    });
  }

  /** Transforme un Observable de données en suite d'états : loading → success | error. */
  private load<T>(request: Observable<T>): Observable<LoadState<T>> {
    return request.pipe(
      map((data): LoadState<T> => ({ status: 'success', data })),
      catchError((err) => of<LoadState<T>>({ status: 'error', message: apiErrorMessage(err, 'Impossible de charger les apprenants.') })),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
  }
}
