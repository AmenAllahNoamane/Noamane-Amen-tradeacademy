import { Routes } from '@angular/router';

import { levelGuard } from '../../core/guards/level.guard';

/**
 * Pages de l'espace apprenant, affichées dans StudentLayoutComponent.
 * Chaque page est chargée à la demande (loadComponent → un fichier JS séparé).
 * Les guards authGuard et mustChangePasswordGuard sont posés sur la route parente (app.routes.ts).
 */
export const STUDENT_ROUTES: Routes = [
  {
    path: 'tableau-de-bord',
    title: 'Tableau de bord · TradeAcademy',
    loadComponent: () =>
      import('./dashboard/student-dashboard-page.component').then((m) => m.StudentDashboardPageComponent),
  },
  {
    path: 'courses',
    title: 'Mes formations · TradeAcademy',
    loadComponent: () => import('./courses/course-list-page.component').then((m) => m.CourseListPageComponent),
  },
  {
    path: 'courses/:id',
    title: 'Formation · TradeAcademy',
    canActivate: [levelGuard],
    loadComponent: () =>
      import('./course-detail/course-detail-page.component').then((m) => m.CourseDetailPageComponent),
  },
  {
    path: 'lessons/:id',
    title: 'Leçon · TradeAcademy',
    canActivate: [levelGuard],
    loadComponent: () =>
      import('./lesson-player/lesson-player-page.component').then((m) => m.LessonPlayerPageComponent),
  },
  {
    path: 'profil',
    title: 'Mon profil · TradeAcademy',
    loadComponent: () => import('./profile/profile-page.component').then((m) => m.ProfilePageComponent),
  },
  {
    path: 'acces-verrouille',
    title: 'Accès verrouillé · TradeAcademy',
    loadComponent: () =>
      import('./access-locked/access-locked-page.component').then((m) => m.AccessLockedPageComponent),
  },
];
