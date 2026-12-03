import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';

import { Course, LevelNumber } from '../../../core/models';
import { apiErrorMessage } from '../../../core/services/api-error.util';
import { CourseService } from '../../../core/services/course.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LEVEL_LABELS, LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';
import { CourseRowComponent } from './course-row/course-row.component';

/** Résultat d'un chargement : en cours, réussi (avec les données) ou en erreur. */
type LoadState<T> = { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string };

/** Filtre de publication : toutes, publiées seulement, brouillons seulement. */
type PublishedFilter = 'all' | 'published' | 'draft';

/**
 * Liste des formations (maquette « Admin · Formations », F06), regroupées par niveau.
 * - Filtres (recherche, niveau, publication) = signaux → computed → toObservable → debounceTime → switchMap → toSignal.
 * - Publier / masquer : PUT /courses/:id { isPublished }.
 * - Suppression confirmée (ConfirmDialog) ; l'API répond 409 si la formation contient des modules.
 * Le détail (modules, leçons, médias) se gère sur /admin/courses/:id/edit.
 */
@Component({
  selector: 'app-admin-course-list-page',
  imports: [RouterLink, CourseRowComponent, ConfirmDialogComponent, LevelLabelPipe],
  template: `
    <header class="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p class="eyebrow">Administration</p>
        <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Formations</h1>
        <p class="mt-3 text-body text-text-muted">
          @if (state().status === 'success') {
            {{ courses().length }} {{ courses().length > 1 ? 'formations' : 'formation' }} · {{ publishedCount() }}
            {{ publishedCount() > 1 ? 'publiées' : 'publiée' }} ·
          }
          l'accès est cumulatif : chaque niveau inclut les précédents.
        </p>
      </div>
      <a routerLink="/admin/courses/new" class="btn-primary">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Nouvelle formation
      </a>
    </header>

    <!-- Onglets de la maquette : « Contenu » (cette page) et « Niveaux et tarifs » (/admin/levels) -->
    <nav class="mt-10 flex gap-2 border-b border-border-subtle" aria-label="Sections des formations">
      <span class="-mb-px flex h-touch items-center gap-2 border-b-2 border-accent px-6 text-body font-semibold" aria-current="page">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5" />
        </svg>
        Contenu
      </span>
      <a routerLink="/admin/levels" class="-mb-px flex h-touch items-center gap-2 border-b-2 border-transparent px-6 text-body font-semibold text-text-muted transition-colors duration-fast hover:text-text">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <rect x="4" y="5" width="16" height="15" rx="1" />
          <path d="M4 10h16M9 3v4M15 3v4" />
        </svg>
        Niveaux et tarifs
      </a>
    </nav>

    <!-- Filtres -->
    <section class="mt-8 flex flex-wrap items-center gap-4" aria-label="Filtres">
      <div class="relative w-full max-w-[380px]">
        <label for="course-search" class="sr-only">Rechercher une formation</label>
        <svg class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="course-search"
          type="search"
          class="form-input pl-11"
          placeholder="Rechercher par titre"
          [value]="search()"
          (input)="search.set($any($event.target).value)"
        />
      </div>
      <div class="w-full max-w-[220px] mobile:max-w-none">
        <label for="course-level" class="sr-only">Filtrer par niveau</label>
        <select id="course-level" class="form-input bg-bg" [value]="level() ?? ''" (change)="onLevelChange($any($event.target).value)">
          <option value="">Tous les niveaux</option>
          @for (option of levelOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
      </div>
      <div class="flex flex-wrap gap-3" role="group" aria-label="Filtrer par publication">
        @for (chip of publishedChips; track chip.value) {
          <button
            type="button"
            class="inline-flex h-touch items-center rounded-chip border px-5 text-body-sm font-semibold transition-colors duration-fast"
            [class]="
              published() === chip.value
                ? 'border-accent bg-accent text-text-on-accent'
                : 'border-border-subtle text-text-muted hover:border-border-strong hover:text-text'
            "
            [attr.aria-pressed]="published() === chip.value"
            (click)="published.set(chip.value)"
          >
            {{ chip.label }}
          </button>
        }
      </div>
    </section>

    <section class="mt-6" aria-label="Liste des formations" [attr.aria-busy]="state().status === 'loading'">
      @switch (state().status) {
        @case ('loading') {
          <div class="rounded-md border border-border-subtle bg-surface p-6">
            @for (row of skeletonRows; track row) {
              <div class="my-4 h-5 animate-pulse rounded-sm bg-surface-raised"></div>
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
          @if (courses().length > 0) {
            <div class="overflow-hidden rounded-md border border-border-subtle bg-surface">
              @for (group of groups(); track group.level) {
                <div [class.border-t]="!$first" class="border-border-subtle">
                  <!-- En-tête de niveau : « N1 DÉBUTANT · 5 formations » -->
                  <div class="flex items-center gap-4 px-5 py-5">
                    <span class="rounded-xs border border-border-strong px-3 py-1.5 font-mono text-caption uppercase tracking-table">
                      N{{ group.level }} {{ group.level | levelLabel }}
                    </span>
                    <span class="font-mono text-caption text-text-muted">
                      {{ group.courses.length }} {{ group.courses.length > 1 ? 'formations' : 'formation' }}
                    </span>
                  </div>
                  @for (course of group.courses; track course._id) {
                    <app-course-row
                      [course]="course"
                      [busy]="busyId() === course._id"
                      (togglePublish)="togglePublish($event)"
                      (remove)="pendingDelete.set($event)"
                    />
                  }
                </div>
              }
            </div>
          } @else {
            <div class="rounded-md border border-border-subtle bg-surface p-10 text-center">
              <p class="font-display text-title-md">Aucune formation trouvée</p>
              <p class="mt-2 text-body text-text-muted">
                {{ hasFilters() ? 'Modifiez ou effacez les filtres pour élargir la recherche.' : 'Créez la première formation.' }}
              </p>
              @if (hasFilters()) {
                <button type="button" class="btn-secondary mt-6" (click)="clearFilters()">Effacer les filtres</button>
              } @else {
                <a routerLink="/admin/courses/new" class="btn-primary mt-6">Nouvelle formation</a>
              }
            </div>
          }
        }
      }
    </section>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Supprimer cette formation ?"
      [message]="deleteMessage()"
      confirmLabel="Supprimer"
      [danger]="true"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCourseListPageComponent {
  private readonly courseService = inject(CourseService);
  private readonly toast = inject(ToastService);

  // --- Filtres ---
  protected readonly search = signal('');
  protected readonly level = signal<LevelNumber | null>(null);
  protected readonly published = signal<PublishedFilter>('all');
  /** Incrémenté pour forcer un rechargement (après une modification ou « Réessayer »). */
  private readonly reloadCount = signal(0);

  /** Paramètres de GET /courses ; recalculé dès qu'un filtre change. */
  private readonly query = computed(() => ({
    search: this.search().trim(),
    level: this.level() ?? undefined,
    published: this.published() === 'all' ? undefined : this.published() === 'published',
    reload: this.reloadCount(), // non envoyé : sert seulement à relancer la requête
  }));

  /** debounceTime : on attend une pause dans la frappe ; switchMap : la requête précédente est annulée. */
  protected readonly state = toSignal(
    toObservable(this.query).pipe(
      debounceTime(250),
      switchMap(({ reload, ...filters }) => this.load(this.courseService.getAll(filters))),
    ),
    { initialValue: { status: 'loading' } as LoadState<Course[]> },
  );

  // --- Valeurs dérivées ---
  protected readonly courses = computed(() => {
    const state = this.state();
    return state.status === 'success' ? state.data : [];
  });
  protected readonly errorMessage = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly publishedCount = computed(() => this.courses().filter((course) => course.isPublished).length);
  /** Formations regroupées par niveau (l'API les trie déjà par niveau puis par titre) ; niveaux vides masqués. */
  protected readonly groups = computed(() =>
    ([1, 2, 3] as LevelNumber[])
      .map((level) => ({ level, courses: this.courses().filter((course) => course.level.number === level) }))
      .filter((group) => group.courses.length > 0),
  );
  protected readonly hasFilters = computed(() => !!this.search().trim() || this.level() !== null || this.published() !== 'all');

  protected readonly levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({
    value: Number(value) as LevelNumber,
    label: `Niveau ${value} · ${label}`,
  }));
  protected readonly publishedChips: { label: string; value: PublishedFilter }[] = [
    { label: 'Toutes', value: 'all' },
    { label: 'Publiées', value: 'published' },
    { label: 'Brouillons', value: 'draft' },
  ];
  protected readonly skeletonRows = [1, 2, 3, 4, 5, 6];

  // --- Actions ---
  /** Formation sur laquelle une action est en cours (boutons de sa ligne désactivés). */
  protected readonly busyId = signal<string | null>(null);
  /** Formation en attente de confirmation de suppression (null = fenêtre fermée). */
  protected readonly pendingDelete = signal<Course | null>(null);
  protected readonly deleting = signal(false);
  protected readonly deleteMessage = computed(() => {
    const course = this.pendingDelete();
    return course
      ? `« ${course.title} » sera supprimée définitivement. Une formation qui contient encore des modules ne peut pas être supprimée : masquez-la ou videz ses modules d'abord.`
      : '';
  });

  protected onLevelChange(value: string): void {
    this.level.set(value ? (Number(value) as LevelNumber) : null);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.level.set(null);
    this.published.set('all');
  }

  protected reload(): void {
    this.reloadCount.update((count) => count + 1);
  }

  /** PUT /courses/:id { isPublished } puis rechargement. */
  protected togglePublish(course: Course): void {
    if (this.busyId()) return;
    this.busyId.set(course._id);
    this.courseService.update(course._id, { isPublished: !course.isPublished }).subscribe({
      next: () => {
        this.toast.success(course.isPublished ? 'Formation masquée aux apprenants.' : 'Formation publiée.');
        this.busyId.set(null);
        this.reload();
      },
      error: (err) => {
        this.toast.error(apiErrorMessage(err, "La formation n'a pas pu être modifiée."));
        this.busyId.set(null);
      },
    });
  }

  /** DELETE /courses/:id ; 409 (modules présents) → message de l'API dans un toast. */
  protected confirmDelete(): void {
    const course = this.pendingDelete();
    if (!course || this.deleting()) return;
    this.deleting.set(true);
    this.courseService.delete(course._id).subscribe({
      next: () => {
        this.toast.success('Formation supprimée.');
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.reload();
      },
      error: (err) => {
        this.toast.error(apiErrorMessage(err, "La formation n'a pas pu être supprimée."));
        this.deleting.set(false);
        this.pendingDelete.set(null);
      },
    });
  }

  /** Transforme un Observable de données en suite d'états : loading → success | error. */
  private load<T>(request: Observable<T>): Observable<LoadState<T>> {
    return request.pipe(
      map((data): LoadState<T> => ({ status: 'success', data })),
      catchError((err) => of<LoadState<T>>({ status: 'error', message: apiErrorMessage(err, 'Impossible de charger les formations.') })),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
  }
}
