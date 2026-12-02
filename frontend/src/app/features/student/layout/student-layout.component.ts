import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';

/**
 * Cadre de l'espace apprenant : en-tête (navigation + déconnexion) et <router-outlet> pour les pages.
 * TODO : barre latérale de la maquette « Apprenant · Tableau de bord ».
 */
@Component({
  selector: 'app-student-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './student-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentLayoutComponent {
  protected readonly authStore = inject(AuthStore);

  /** Liens de navigation (affichés avec @for). */
  protected readonly links = [
    { path: '/tableau-de-bord', label: 'Tableau de bord' },
    { path: '/courses', label: 'Formations' },
    { path: '/profil', label: 'Profil' },
  ];
}
