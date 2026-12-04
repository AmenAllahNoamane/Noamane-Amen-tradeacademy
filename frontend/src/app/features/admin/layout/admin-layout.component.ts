import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';
import { RequestCountsStore } from '../../../core/stores/request-counts.store';
import { MobileTopbarComponent } from '../../../shared/components/mobile-topbar/mobile-topbar.component';

/**
 * Cadre de l'espace administrateur (maquettes « Admin · … ») :
 * barre latérale (logo, navigation, administrateur connecté + déconnexion) et <router-outlet>.
 * Sous 900 px, la barre latérale devient un menu glissant ouvert par le burger (app-mobile-topbar).
 */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MobileTopbarComponent],
  templateUrl: './admin-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent implements OnInit {
  protected readonly authStore = inject(AuthStore);
  /** Compteurs des demandes : badge « nouvelles demandes » à côté du lien Demandes. */
  protected readonly requestCounts = inject(RequestCountsStore);

  // ---------- Menu mobile (≤ 900 px) ----------
  /** État du menu mobile : un signal, lu par le template (classes is-open, aria-expanded). */
  protected readonly menuOpen = signal(false);

  private readonly document = inject(DOCUMENT);
  @ViewChild(MobileTopbarComponent, { static: true }) private topbar!: MobileTopbarComponent;
  @ViewChild('sidebar', { static: true }) private sidebar!: ElementRef<HTMLElement>;

  constructor() {
    // Menu ouvert → la page derrière ne défile plus (classe body.menu-open, voir styles.css).
    effect(() => this.document.body.classList.toggle('menu-open', this.menuOpen()));
    // Le layout disparaît (déconnexion) : on ne laisse pas la page bloquée.
    inject(DestroyRef).onDestroy(() => this.document.body.classList.remove('menu-open'));
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    if (this.menuOpen()) {
      // Accessibilité : le focus va sur le premier lien du panneau (après son affichage).
      requestAnimationFrame(() => this.sidebar.nativeElement.querySelector<HTMLElement>('a[href]')?.focus());
    }
  }

  /** Clic sur un lien ou sur le fond assombri. */
  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  /** Touche Échap : ferme le menu et rend le focus au bouton burger. */
  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (!this.menuOpen()) return;
    this.closeMenu();
    this.topbar.focusButton();
  }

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
