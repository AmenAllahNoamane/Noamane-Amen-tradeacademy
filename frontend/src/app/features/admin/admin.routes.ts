import { Routes } from '@angular/router';

/**
 * Pages de l'espace administrateur (préfixe /admin), affichées dans AdminLayoutComponent.
 * Ce fichier n'est chargé que si adminGuard (canMatch) accepte : un apprenant ne le télécharge jamais.
 * Ordre : « users/new » est déclaré avant « users/:id/edit » par lisibilité (les chemins ne se
 * chevauchent pas, mais on garde les routes fixes avant les routes à paramètre).
 */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Administration · TradeAcademy',
    loadComponent: () =>
      import('./dashboard/admin-dashboard-page.component').then((m) => m.AdminDashboardPageComponent),
  },
  // Ancienne adresse /admin/dashboard : redirigée vers /admin (URL principale du tableau de bord).
  { path: 'dashboard', redirectTo: '', pathMatch: 'full' },
  {
    path: 'users',
    title: 'Apprenants · TradeAcademy',
    loadComponent: () => import('./users/user-list-page.component').then((m) => m.UserListPageComponent),
  },
  {
    path: 'users/new',
    title: 'Nouvel apprenant · TradeAcademy',
    loadComponent: () => import('./users/user-form-page.component').then((m) => m.UserFormPageComponent),
  },
  {
    path: 'users/:id/edit',
    title: "Modifier l'apprenant · TradeAcademy",
    loadComponent: () => import('./users/user-form-page.component').then((m) => m.UserFormPageComponent),
  },
  {
    path: 'requests',
    title: 'Demandes · TradeAcademy',
    loadComponent: () =>
      import('./requests/request-list-page.component').then((m) => m.RequestListPageComponent),
  },
  {
    path: 'courses',
    title: 'Formations · TradeAcademy',
    loadComponent: () =>
      import('./courses/admin-course-list-page.component').then((m) => m.AdminCourseListPageComponent),
  },
  {
    path: 'courses/new',
    title: 'Nouvelle formation · TradeAcademy',
    loadComponent: () => import('./courses/course-form-page.component').then((m) => m.CourseFormPageComponent),
  },
  {
    path: 'courses/:id/edit',
    title: 'Modifier la formation · TradeAcademy',
    loadComponent: () => import('./courses/course-form-page.component').then((m) => m.CourseFormPageComponent),
  },
  {
    path: 'levels',
    title: 'Niveaux · TradeAcademy',
    loadComponent: () => import('./levels/level-list-page.component').then((m) => m.LevelListPageComponent),
  },
];
