import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';
import { RequestCountsStore } from '../../../core/stores/request-counts.store';

/**
 * Cadre de l'espace administrateur (maquettes « Admin · … ») :
 * barre latérale (logo, navigation, administrateur connecté + déconnexion) et <router-outlet>.
 */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent implements OnInit {
  protected readonly authStore = inject(AuthStore);
  /** Compteurs des demandes : badge « nouvelles demandes » à côté du lien Demandes. */
  protected readonly requestCounts = inject(RequestCountsStore);

  ngOnInit(): void {
    this.requestCounts.refresh();
  }

  /** Initiales de l'administrateur pour l'avatar (« Karim Haddad » → « KH »). */
  protected readonly initials = computed(() => {
    const user = this.authStore.user();
    return user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() : '';
  });

  /**
   * exact : « /admin » ne doit pas rester actif sur « /admin/users ».
   * icon : tracé SVG (24×24) de l'icône affichée devant le lien.
   * badge : true → on affiche le nombre de nouvelles demandes (RequestCountsStore.newCount).
   */
  protected readonly links = [
    { path: '/admin', label: 'Tableau de bord', exact: true, badge: false, icon: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10' },
    { path: '/admin/requests', label: 'Demandes', exact: false, badge: true, icon: 'M3 13l3-8h12l3 8v6H3v-6Zm0 0h5l1 3h6l1-3h5' },
    {
      path: '/admin/users',
      label: 'Apprenants',
      exact: false,
      badge: false,
      icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 10a6 6 0 0 1 12 0M16 3.5a4 4 0 0 1 0 7.5M21 21a6 6 0 0 0-3.5-5.5',
    },
    { path: '/admin/courses', label: 'Formations', exact: false, badge: false, icon: 'M12 3l9 5-9 5-9-5 9-5Zm-9 9l9 5 9-5' },
    { path: '/admin/levels', label: 'Niveaux', exact: false, badge: false, icon: 'M4 20V14M10 20V9M16 20V4M2 20h20' },
  ];
}
