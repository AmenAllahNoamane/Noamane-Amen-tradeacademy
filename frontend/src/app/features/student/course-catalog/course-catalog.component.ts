import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CourseCardItem, CourseProgressStatus } from '../../../core/models';
import { CourseCardComponent } from '../../../shared/components/course-card/course-card.component';

/** Filtre de la grille : toutes les formations ou un statut précis. */
type CatalogFilter = 'all' | CourseProgressStatus;

/**
 * Grille « Mes formations » avec ses filtres (maquette : Toutes · En cours · Terminées · À commencer · Verrouillées).
 * Réutilisée par le tableau de bord et par la page /courses.
 * Elle reçoit les cartes en @Input et réagit aux @Output de chaque CourseCard (navigation).
 *
 * Les cartes arrivent par un setter : on les copie dans un signal pour que les computed
 * (compteurs, liste filtrée) se recalculent automatiquement.
 */
@Component({
  selector: 'app-course-catalog',
  imports: [CourseCardComponent],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <h2 class="font-display text-title-lg mobile:text-title-lg-m">{{ title }}</h2>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Filtrer les formations">
        @for (chip of chips(); track chip.value) {
          <button
            type="button"
            class="inline-flex h-touch items-center gap-2 rounded-chip border px-4 text-body-sm font-semibold transition-colors duration-fast"
            [class]="
              filter() === chip.value
                ? 'border-accent bg-accent text-text-on-accent'
                : 'border-border-subtle text-text-muted hover:border-border-strong hover:text-text'
            "
            [attr.aria-pressed]="filter() === chip.value"
            (click)="filter.set(chip.value)"
          >
            {{ chip.label }}
            <span class="font-mono text-caption opacity-70">{{ chip.count }}</span>
          </button>
        }
      </div>
    </div>

    <div class="mt-6 grid grid-cols-3 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
      @for (item of filtered(); track item.course._id) {
        <app-course-card
          [item]="item"
          [accessExpired]="accessExpired"
          (open)="openCourse($event)"
          (requestAccess)="requestAccess()"
        />
      } @empty {
        <p class="col-span-full rounded-md border border-border-subtle bg-surface p-6 text-body text-text-muted">
          Aucune formation dans cette catégorie.
        </p>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseCatalogComponent {
  private readonly router = inject(Router);

  private readonly _items = signal<CourseCardItem[]>([]);

  /** Cartes à afficher (CourseStore.catalog). */
  @Input({ required: true }) set items(value: CourseCardItem[]) {
    this._items.set(value);
  }
  /** Titre de la section. */
  @Input() title = 'Mes formations';
  /** Inscription expirée : transmis aux cartes verrouillées. */
  @Input() accessExpired = false;

  protected readonly filter = signal<CatalogFilter>('all');

  /** Chips de filtre avec leur compteur (recalculés quand les cartes changent). */
  protected readonly chips = computed(() => {
    const items = this._items();
    const count = (status: CourseProgressStatus) => items.filter((item) => item.status === status).length;
    return [
      { value: 'all' as const, label: 'Toutes', count: items.length },
      { value: 'started' as const, label: 'En cours', count: count('started') },
      { value: 'completed' as const, label: 'Terminées', count: count('completed') },
      { value: 'not_started' as const, label: 'À commencer', count: count('not_started') },
      { value: 'locked' as const, label: 'Verrouillées', count: count('locked') },
    ];
  });

  protected readonly filtered = computed(() => {
    const filter = this.filter();
    return filter === 'all' ? this._items() : this._items().filter((item) => item.status === filter);
  });

  /** @Output open d'une carte → page de détail /courses/:id (route avec paramètre). */
  protected openCourse(courseId: string): void {
    this.router.navigate(['/courses', courseId]);
  }

  /** @Output requestAccess → formulaire de demande de la page d'accueil (#inscription). */
  protected requestAccess(): void {
    this.router.navigate(['/'], { fragment: 'inscription' });
  }
}
