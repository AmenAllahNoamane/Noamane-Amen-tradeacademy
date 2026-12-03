import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { ContactStatus, Stats } from '../../../core/models';
import { apiErrorMessage } from '../../../core/services/api-error.util';
import { StatsService } from '../../../core/services/stats.service';
import { AuthStore } from '../../../core/stores/auth.store';
import { RequestCountsStore } from '../../../core/stores/request-counts.store';
import { ChartPoint, ChartUnit } from '../../../shared/charts/chart-theme';
import { BarChartComponent } from '../../../shared/components/charts/bar-chart/bar-chart.component';
import { DonutChartComponent } from '../../../shared/components/charts/donut-chart/donut-chart.component';
import { LineChartComponent } from '../../../shared/components/charts/line-chart/line-chart.component';
import { ProgressBarComponent } from '../../../shared/components/progress-bar/progress-bar.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';
import { StatusLabelPipe } from '../../../shared/pipes/status-label.pipe';
import { ExpiringAccessesComponent } from './expiring-accesses/expiring-accesses.component';
import { RecentEnrollmentsComponent } from './recent-enrollments/recent-enrollments.component';
import { RecentRequestsComponent } from './recent-requests/recent-requests.component';

/** Résultat d'un chargement : en cours, réussi (avec les données) ou en erreur. */
type LoadState<T> = { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string };

/** Accord simple : plural(2, 'leçon', 'leçons') → « 2 leçons » (0 et 1 au singulier, règle française). */
function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}

/** Ordre d'affichage des statuts de demande dans le graphique (cycle de vie). */
const STATUS_ORDER: ContactStatus[] = ['NEW', 'IN_PROGRESS', 'ACCEPTED', 'REJECTED'];

/** Date courte d'un début de semaine : « 14 sept. » (UTC, comme le regroupement côté API). */
const WEEK_FORMAT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Unités des info-bulles (« 1 inscription », « 3 inscriptions »). */
const UNITS: Record<'enrollment' | 'student' | 'request', ChartUnit> = {
  enrollment: { singular: 'inscription', plural: 'inscriptions' },
  student: { singular: 'apprenant', plural: 'apprenants' },
  request: { singular: 'demande', plural: 'demandes' },
};

/**
 * Tableau de bord administrateur (F09, maquette « Admin · Tableau de bord »), URL /admin.
 * UN SEUL appel GET /stats alimente toute la page : compteurs, apprenants par niveau,
 * 5 dernières demandes et 5 dernières inscriptions. Chaque bloc affiche ses propres états
 * (squelette / vide / erreur avec « Réessayer ») à partir de ce même chargement.
 * Le backend refuse /stats à tout autre rôle qu'ADMIN (requireRole) : l'adminGuard n'est qu'un confort.
 */
@Component({
  selector: 'app-admin-dashboard-page',
  imports: [
    RouterLink,
    DatePipe,
    LevelLabelPipe,
    StatCardComponent,
    ProgressBarComponent,
    RecentRequestsComponent,
    RecentEnrollmentsComponent,
    LineChartComponent,
    DonutChartComponent,
    BarChartComponent,
    ExpiringAccessesComponent,
  ],
  template: `
    <header class="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p class="eyebrow">Administration · {{ today | date: 'EEEE d MMMM y' }}</p>
        <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">
          {{ greeting }} @if (firstName()) {<em class="italic">{{ firstName() }}</em>}
        </h1>
        <p class="mt-3 text-body text-text-muted" aria-live="polite">{{ summary() }}</p>
      </div>

      <!-- Raccourcis : un seul bouton primaire (Demandes), le secondaire est plus discret. -->
      <nav class="flex flex-wrap gap-3" aria-label="Raccourcis">
        <a routerLink="/admin/users/new" class="btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nouvel apprenant
        </a>
        <a routerLink="/admin/requests" class="btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 13l3-8h12l3 8v6H3v-6Zm0 0h5l1 3h6l1-3h5" />
          </svg>
          Demandes
          @if (newRequests() > 0) {
            <span class="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-text-on-accent px-1.5 font-mono text-caption text-accent">
              {{ newRequests() }}
              <span class="sr-only">{{ newRequests() > 1 ? 'nouvelles' : 'nouvelle' }}</span>
            </span>
          }
        </a>
      </nav>
    </header>

    <!-- 1. Indicateurs clés -->
    <section class="mt-10" aria-label="Indicateurs clés" [attr.aria-busy]="state().status === 'loading'">
      @switch (state().status) {
        @case ('loading') {
          <div class="grid grid-cols-4 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
            @for (card of [1, 2, 3, 4]; track card) {
              <div class="h-[150px] animate-pulse rounded-md border border-border-subtle bg-surface"></div>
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
          @if (stats(); as s) {
            <div class="grid grid-cols-4 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
              <app-stat-card
                class="block animate-page-rise"
                label="Apprenants"
                [value]="s.students.total"
                [animated]="true"
                [hint]="plural(s.students.inactive, 'compte désactivé', 'comptes désactivés')"
              />
              <app-stat-card
                class="block animate-page-rise [animation-delay:50ms]"
                label="Comptes actifs"
                [value]="s.students.active"
                [animated]="true"
                [hint]="plural(s.students.expired, 'accès expiré', 'accès expirés')"
              />
              <app-stat-card
                class="block animate-page-rise [animation-delay:100ms]"
                label="Expirent sous 30 jours"
                [value]="s.expiringSoon"
                [animated]="true"
                [hint]="s.expiringSoon > 0 ? 'à relancer pour renouvellement' : 'aucun renouvellement urgent'"
              />
              <app-stat-card
                class="block animate-page-rise [animation-delay:150ms]"
                label="Nouvelles demandes"
                [value]="s.contactRequests.byStatus.NEW"
                [animated]="true"
                [hint]="plural(s.contactRequests.total, 'reçue', 'reçues') + ' au total'"
              />
            </div>

            <!-- 2. Apprenants par niveau + contenus -->
            <div class="mt-4 grid grid-cols-[3fr_2fr] gap-4 tablet:grid-cols-1">
              <section aria-labelledby="by-level-title" class="rounded-md border border-border-subtle bg-bg-sunken p-card mobile:p-card-m">
                <h2 id="by-level-title" class="text-lead font-semibold mobile:text-lead-m">Apprenants par niveau</h2>
                <p class="text-body-sm text-text-muted">Niveau de l'inscription la plus récente · accès cumulatif</p>
                <div class="mt-5 grid grid-cols-3 gap-4 mobile:grid-cols-1">
                  @for (row of s.studentsByLevel; track row.level.number) {
                    <app-stat-card
                      [label]="row.level | levelLabel: 'full'"
                      [value]="row.count"
                      [animated]="true"
                      [hint]="share(row.count, s.students.total) + ' % des apprenants'"
                    >
                      <div class="mt-4">
                        <app-progress-bar
                          [value]="share(row.count, s.students.total)"
                          [label]="'Part des apprenants au niveau ' + (row.level | levelLabel)"
                        />
                      </div>
                    </app-stat-card>
                  }
                </div>
              </section>

              <section aria-labelledby="content-title" class="rounded-md border border-border-subtle bg-bg-sunken p-card mobile:p-card-m">
                <h2 id="content-title" class="text-lead font-semibold mobile:text-lead-m">Contenus</h2>
                <p class="text-body-sm text-text-muted">Catalogue des formations</p>
                <div class="mt-5 grid grid-cols-2 gap-4 mobile:grid-cols-1">
                  <app-stat-card
                    label="Formations"
                    [value]="s.courses.total"
                    [animated]="true"
                    [hint]="plural(s.courses.published, 'publiée', 'publiées')"
                  />
                  <app-stat-card
                    label="Vidéos"
                    [value]="s.videos"
                    [animated]="true"
                    [hint]="'sur ' + plural(s.lessons.total, 'leçon', 'leçons')"
                  />
                </div>
              </section>
            </div>
          }
        }
      }
    </section>

    <!-- 3. Graphiques : un seul GET /stats, chaque graphique gère ses états (squelette / vide / erreur). -->
    <div class="mt-10 grid grid-cols-[3fr_2fr] gap-4 tablet:grid-cols-1">
      <app-line-chart
        title="Nouvelles inscriptions"
        subtitle="Par semaine · 12 dernières semaines"
        [data]="weeklyEnrollments()"
        [unit]="units.enrollment"
        tooltipTitlePrefix="Semaine du"
        emptyMessage="Aucune inscription sur les 12 dernières semaines."
        [loading]="loading()"
        [error]="errorMessage()"
        (retry)="reload()"
      />
      <app-donut-chart
        title="Apprenants par niveau"
        subtitle="Niveau de l'inscription la plus récente"
        [data]="studentsByLevel()"
        [unit]="units.student"
        [tones]="['accent-light', 'info', 'success']"
        centerLabel="apprenants"
        emptyMessage="Aucun apprenant inscrit pour le moment."
        [loading]="loading()"
        [error]="errorMessage()"
        (retry)="reload()"
      />
    </div>

    <div class="mt-4 grid grid-cols-[3fr_2fr] gap-4 tablet:grid-cols-1">
      <app-bar-chart
        title="Progression moyenne par formation"
        subtitle="Leçons terminées par les apprenants qui ont accès à la formation"
        [data]="courseProgress()"
        [horizontal]="true"
        format="percent"
        [max]="100"
        emptyMessage="Aucune leçon terminée pour le moment."
        [loading]="loading()"
        [error]="errorMessage()"
        (retry)="reload()"
      />
      <app-bar-chart
        title="Demandes par statut"
        subtitle="Toutes les demandes reçues"
        [data]="requestsByStatus()"
        [unit]="units.request"
        [tones]="['info', 'warning', 'success', 'error']"
        emptyMessage="Aucune demande reçue pour le moment."
        [loading]="loading()"
        [error]="errorMessage()"
        (retry)="reload()"
      />
    </div>

    <div class="mt-4">
      <app-expiring-accesses
        [items]="stats()?.expiringAccesses?.items ?? []"
        [total]="stats()?.expiringAccesses?.total ?? 0"
        [days]="stats()?.expiringAccesses?.days ?? 60"
        [loading]="loading()"
        [error]="errorMessage()"
        (retry)="reload()"
      />
    </div>

    <!-- 4. Dernières demandes et inscriptions -->
    <div class="mt-10 grid grid-cols-[1.6fr_1fr] gap-4 tablet:grid-cols-1">
      <app-recent-requests
        [requests]="stats()?.latestContactRequests ?? []"
        [loading]="state().status === 'loading'"
        [error]="errorMessage()"
        (retry)="reload()"
      />
      <app-recent-enrollments
        [enrollments]="stats()?.latestEnrollments ?? []"
        [loading]="state().status === 'loading'"
        [error]="errorMessage()"
        (retry)="reload()"
      />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardPageComponent {
  private readonly statsService = inject(StatsService);
  private readonly authStore = inject(AuthStore);
  private readonly requestCounts = inject(RequestCountsStore);

  protected readonly today = new Date();
  /** « Bonjour » avant 18 h, « Bonsoir » ensuite (comme la maquette). */
  protected readonly greeting = this.today.getHours() < 18 ? 'Bonjour' : 'Bonsoir';
  protected readonly firstName = computed(() => this.authStore.user()?.firstName ?? '');
  /** Badge du raccourci « Demandes » : même compteur que la barre latérale (store partagé). */
  protected readonly newRequests = this.requestCounts.newCount;

  /** Incrémenté par « Réessayer » : relance GET /stats. */
  private readonly reloadCount = signal(0);

  /** loading → success | error, recalculé à chaque rechargement (switchMap annule l'appel précédent). */
  protected readonly state = toSignal(
    toObservable(this.reloadCount).pipe(
      switchMap(() =>
        this.statsService.get().pipe(
          map((data): LoadState<Stats> => ({ status: 'success', data })),
          catchError((err) =>
            of<LoadState<Stats>>({
              status: 'error',
              message: apiErrorMessage(err, 'Impossible de charger les statistiques.'),
            }),
          ),
          startWith<LoadState<Stats>>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as LoadState<Stats> },
  );

  protected readonly stats = computed(() => {
    const state = this.state();
    return state.status === 'success' ? state.data : null;
  });
  protected readonly errorMessage = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly loading = computed(() => this.state().status === 'loading');

  // ---------- Données des graphiques (format commun { label, value }) ----------
  protected readonly units = UNITS;
  private readonly statusLabel = new StatusLabelPipe(); // pipe pur : utilisable aussi en TypeScript

  /** Courbe : « 14 sept. » → nombre d'inscriptions de la semaine. */
  protected readonly weeklyEnrollments = computed<ChartPoint[]>(() =>
    (this.stats()?.enrollmentsByWeek ?? []).map((week) => ({
      label: WEEK_FORMAT.format(new Date(week.weekStart)),
      value: week.count,
    })),
  );

  /** Anneau : libellé du niveau → nombre d'apprenants. */
  protected readonly studentsByLevel = computed<ChartPoint[]>(() =>
    (this.stats()?.studentsByLevel ?? []).map((row) => ({ label: row.level.title, value: row.count })),
  );

  /** Barres : « Nouvelle », « En cours », « Acceptée », « Refusée » (pipe statusLabel). */
  protected readonly requestsByStatus = computed<ChartPoint[]>(() => {
    const byStatus = this.stats()?.contactRequests.byStatus;
    if (!byStatus) return [];
    return STATUS_ORDER.map((status) => ({ label: this.statusLabel.transform(status), value: byStatus[status] ?? 0 }));
  });

  /** Barres horizontales : titre de la formation → progression moyenne en %. */
  protected readonly courseProgress = computed<ChartPoint[]>(() =>
    (this.stats()?.courseProgress ?? []).map((row) => ({ label: row.course.title, value: row.averagePercent })),
  );

  /** Phrase sous le titre : « 4 nouvelles demandes et 18 accès qui expirent dans les 30 jours. » */
  protected readonly summary = computed(() => {
    const stats = this.stats();
    if (!stats) return 'Vue d’ensemble de la plateforme.';
    const news = stats.contactRequests.byStatus.NEW;
    const requests = news === 0 ? 'Aucune nouvelle demande' : plural(news, 'nouvelle demande', 'nouvelles demandes');
    const expiring = stats.expiringSoon;
    const access = expiring === 0 ? 'aucun accès' : `${expiring} accès`;
    return `${requests} et ${access} qui ${expiring > 1 ? 'expirent' : 'expire'} dans les 30 jours.`;
  });

  protected reload(): void {
    this.reloadCount.update((count) => count + 1);
    this.requestCounts.refresh(); // badge de la barre latérale et du raccourci à jour
  }

  /** Part (en %) d'un niveau dans le total des apprenants. */
  protected share(count: number, total: number): number {
    return total > 0 ? Math.round((count / total) * 100) : 0;
  }

  protected readonly plural = plural;
}
