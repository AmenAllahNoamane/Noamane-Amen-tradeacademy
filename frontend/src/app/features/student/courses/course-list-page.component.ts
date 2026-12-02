import { ChangeDetectionStrategy, Component } from '@angular/core';

// Catalogue des formations de l'apprenant. TODO : CourseStore.loadCourses() + CourseCard.
@Component({
  selector: 'app-course-list-page',
  template: `
    <p class="eyebrow">Espace apprenant</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Mes formations</h1>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseListPageComponent {}
