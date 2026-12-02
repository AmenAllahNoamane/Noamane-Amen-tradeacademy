import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { mustChangePasswordGuard } from './core/guards/must-change-password.guard';

/**
 * Table de routage de l'application. Toutes les pages sont chargées à la demande (lazy loading) :
 * loadComponent pour une page, loadChildren pour un groupe de pages (espace apprenant, espace admin).
 * Le routeur teste les routes DANS L'ORDRE : les routes publiques d'abord, « ** » (404) en dernier.
 */
export const routes: Routes = [
  // ---------- Public ----------
  {
    path: '',
    pathMatch: 'full', // uniquement l'URL vide exacte, sinon '' correspondrait à tout
    title: 'TradeAcademy — Formations au trading',
    loadComponent: () =>
      import('./features/public/landing/landing-page.component').then((m) => m.LandingPageComponent),
  },
  {
    path: 'connexion',
    title: 'Connexion · TradeAcademy',
    loadComponent: () =>
      import('./features/public/login/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    // Accessible seulement connecté (mais PAS de mustChangePasswordGuard ici, sinon boucle infinie).
    path: 'changer-mot-de-passe',
    title: 'Changer mon mot de passe · TradeAcademy',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/public/change-password/change-password-page.component').then(
        (m) => m.ChangePasswordPageComponent,
      ),
  },

  // ---------- Espace administrateur : /admin/... ----------
  {
    path: 'admin',
    canMatch: [adminGuard], // avant le téléchargement du code admin
    canActivate: [authGuard, mustChangePasswordGuard],
    loadComponent: () =>
      import('./features/admin/layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // ---------- Espace apprenant : /tableau-de-bord, /courses/:id, /lessons/:id, /profil ----------
  // Route parente sans segment d'URL (path '') : elle n'ajoute que le layout et les guards.
  {
    path: '',
    canActivate: [authGuard, mustChangePasswordGuard],
    loadComponent: () =>
      import('./features/student/layout/student-layout.component').then((m) => m.StudentLayoutComponent),
    loadChildren: () => import('./features/student/student.routes').then((m) => m.STUDENT_ROUTES),
  },

  // ---------- 404 ----------
  {
    path: '**',
    title: 'Page introuvable · TradeAcademy',
    loadComponent: () =>
      import('./features/public/not-found/not-found-page.component').then((m) => m.NotFoundPageComponent),
  },
];
