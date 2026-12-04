import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';

import { AuthStore } from '../../../core/stores/auth.store';
import { CourseStore } from '../../../core/stores/course.store';
import { CourseCatalogComponent } from '../course-catalog/course-catalog.component';

/**
 * « Mes formations » (/courses) : la même grille que le tableau de bord, seule sur la page.
 * Réutilise CourseCatalogComponent (et donc CourseCard) : aucun code d'affichage dupliqué.
 */
@Component({
  selector: 'app-course-list-page',
  imports: [CourseCatalogComponent],
  template: `
    <p class="eyebrow">Espace apprenant</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Mes <em class="title-em">formations</em></h1>
    <p class="mt-2 text-body text-text-muted">
      L'accès est cumulatif : votre niveau inclut les formations des niveaux précédents.
    </p>

    <div class="mt-10" [attr.aria-busy]="courseStore.loading()">
      @if (courseStore.loading()) {
        <div class="grid grid-cols-3 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
          @for (card of skeletonCards; track card) {
            <div class="h-56 animate-pulse rounded-md bg-surface"></div>
          }
        </div>
      } @else if (courseStore.error()) {
        <div class="rounded-md border border-error-border bg-error-bg p-6" role="alert">
          <p class="text-body font-semibold text-error">{{ courseStore.error() }}</p>
          <button type="button" class="btn-secondary mt-4" (click)="courseStore.loadCatalog()">Réessayer</button>
        </div>
      } @else {
        <app-course-catalog title="Catalogue" [items]="courseStore.catalog()" [accessExpired]="isExpired()" />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseListPageComponent implements OnInit {
  protected readonly courseStore = inject(CourseStore);
  private readonly authStore = inject(AuthStore);

  protected readonly skeletonCards = [1, 2, 3, 4, 5, 6];
  protected readonly isExpired = computed(() => this.authStore.enrollment()?.isExpired ?? false);

  ngOnInit(): void {
    this.courseStore.loadCatalog();
  }
}
