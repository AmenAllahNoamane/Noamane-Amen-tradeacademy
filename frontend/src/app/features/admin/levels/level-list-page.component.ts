import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Level, LevelUpdate } from '../../../core/models';
import { apiErrorMessage, readApiError } from '../../../core/services/api-error.util';
import { LevelService } from '../../../core/services/level.service';
import { ToastService } from '../../../core/services/toast.service';
import { LevelCardComponent } from './level-card/level-card.component';
import { LevelFormComponent } from './level-form/level-form.component';

/**
 * Page « Niveaux et tarifs » (F06), URL /admin/levels.
 * Les 3 niveaux sont FIXES : ni création ni suppression, seulement la modification du titre,
 * de la description, des points forts et des tarifs. Une carte (LevelCard) par niveau ; « Modifier » remplace la carte
 * par le formulaire (LevelForm). Après PUT /levels/:id, la carte est mise à jour sans recharger la page.
 * Le backend vérifie lui-même le rôle ADMIN et les règles (tarif > 0) : le formulaire n'est qu'un confort.
 */
@Component({
  selector: 'app-level-list-page',
  imports: [LevelCardComponent, LevelFormComponent],
  template: `
    <header>
      <p class="eyebrow">Administration</p>
      <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Niveaux et tarifs</h1>
      <p class="mt-3 max-w-2xl text-body text-text-muted">
        Les trois niveaux sont fixes. Modifiez leur titre, leur description, leurs points forts et leurs tarifs :
        ils s'affichent sur la page d'accueil et dans les demandes d'inscription.
      </p>
    </header>

    <section class="mt-10" aria-label="Niveaux" [attr.aria-busy]="loading()">
      @if (loading()) {
        <div class="grid grid-cols-3 gap-4 tablet:grid-cols-1">
          @for (card of [1, 2, 3]; track card) {
            <div class="h-[420px] animate-pulse rounded-md border border-border-subtle bg-surface" data-testid="level-skeleton"></div>
          }
        </div>
      } @else if (loadError()) {
        <div class="rounded-md border border-error-border bg-error-bg p-6" role="alert">
          <p class="text-body font-semibold text-error">{{ loadError() }}</p>
          <button type="button" class="btn-secondary mt-4" (click)="load()">Réessayer</button>
        </div>
      } @else {
        <div class="grid grid-cols-3 gap-4 tablet:grid-cols-1">
          @for (level of levels(); track level._id; let i = $index) {
            <!-- En modification, le formulaire prend toute la ligne : il faut de la place pour les points forts. -->
            <div
              class="animate-page-rise"
              [class.col-span-full]="editingId() === level._id"
              [style.animation-delay.ms]="i * 50"
            >
              @if (editingId() === level._id) {
                <app-level-form
                  [level]="level"
                  [submitting]="submitting()"
                  [serverErrors]="serverErrors()"
                  [errorMessage]="saveError()"
                  (save)="save(level, $event)"
                  (cancel)="closeForm()"
                />
              } @else {
                <app-level-card [level]="level" [featured]="level.number === 2" (edit)="openForm($event)" />
              }
            </div>
          } @empty {
            <p class="text-body text-text-muted">Aucun niveau trouvé. Lancez le seed du backend pour créer les 3 niveaux.</p>
          }
        </div>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelListPageComponent {
  private readonly levelService = inject(LevelService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly levels = signal<Level[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');

  /** Identifiant du niveau en cours de modification (null = aucun formulaire ouvert). */
  protected readonly editingId = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly serverErrors = signal<Record<string, string> | null>(null);
  protected readonly saveError = signal('');

  constructor() {
    this.load();
  }

  /** GET /levels (public) : les 3 niveaux avec leurs compteurs de contenu. */
  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.levelService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (levels) => {
          this.levels.set(levels);
          this.loading.set(false);
        },
        error: (err) => {
          this.loadError.set(apiErrorMessage(err, 'Impossible de charger les niveaux.'));
          this.loading.set(false);
        },
      });
  }

  protected openForm(level: Level): void {
    this.editingId.set(level._id); // un seul formulaire ouvert à la fois
    this.serverErrors.set(null);
    this.saveError.set('');
  }

  protected closeForm(): void {
    this.editingId.set(null);
  }

  /** PUT /levels/:id puis remplacement de la carte dans la liste (sans recharger la page). */
  protected save(level: Level, changes: LevelUpdate): void {
    this.submitting.set(true);
    this.serverErrors.set(null);
    this.saveError.set('');
    this.levelService
      .update(level._id, changes)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          // La réponse du PUT n'a pas les compteurs calculés (courseCount…) : on garde ceux de la liste.
          this.levels.update((list) => list.map((item) => (item._id === updated._id ? { ...item, ...updated } : item)));
          this.submitting.set(false);
          this.editingId.set(null);
          this.toast.success(`Niveau « ${updated.title} » enregistré.`);
        },
        error: (err) => {
          this.submitting.set(false);
          const details = readApiError(err)?.details;
          if (details && Object.keys(details).length > 0) {
            this.serverErrors.set(details); // messages sous les champs
          } else {
            this.saveError.set(apiErrorMessage(err, "L'enregistrement a échoué."));
          }
        },
      });
  }
}
