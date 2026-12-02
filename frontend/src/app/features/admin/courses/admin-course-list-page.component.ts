import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Gestion des formations. TODO : maquette « Admin · Formations » (CourseService, publication).
@Component({
  selector: 'app-admin-course-list-page',
  imports: [RouterLink],
  template: `
    <p class="eyebrow">Administration</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Formations</h1>
    <a routerLink="/admin/courses/new" class="btn-primary mt-6">Nouvelle formation</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCourseListPageComponent {}
