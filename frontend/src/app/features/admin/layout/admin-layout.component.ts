import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';

/**
 * Cadre de l'espace administrateur : navigation + déconnexion + <router-outlet>.
 * TODO : barre latérale de la maquette « Admin · Tableau de bord ».
 */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent {
  protected readonly authStore = inject(AuthStore);

  /** exact : « /admin » ne doit pas rester actif sur « /admin/users ». */
  protected readonly links = [
    { path: '/admin', label: 'Tableau de bord', exact: true },
    { path: '/admin/users', label: 'Apprenants', exact: false },
    { path: '/admin/requests', label: 'Demandes', exact: false },
    { path: '/admin/courses', label: 'Formations', exact: false },
    { path: '/admin/levels', label: 'Niveaux', exact: false },
  ];
}
