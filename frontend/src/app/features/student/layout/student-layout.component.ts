import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';
import { CourseStore } from '../../../core/stores/course.store';
import { MobileTopbarComponent } from '../../../shared/components/mobile-topbar/mobile-topbar.component';
import { LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';

/**
 * Cadre de l'espace apprenant (maquette « Apprenant · Tableau de bord ») :
 * barre latérale (logo, navigation, apprenant connecté + niveau, déconnexion) et <router-outlet>.
 * Même structure que AdminLayoutComponent pour garder une interface cohérente.
 * Sous 900 px, la barre latérale devient un menu glissant ouvert par le burger (app-mobile-topbar).
 */
@Component({
  selector: 'app-student-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LevelLabelPipe, MobileTopbarComponent],
  templateUrl: './student-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentLayoutComponent {
  protected readonly authStore = inject(AuthStore);
  /** Lu pour le lien « Reprendre la leçon » (dernière leçon chargée par le tableau de bord). */
  protected readonly courseStore = inject(CourseStore);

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

  /** Initiales pour l'avatar (« Yassine Ben Salah » → « YB »). */
  protected readonly initials = computed(() => {
    const user = this.authStore.user();
    return user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() : '';
  });

  /** Liens de navigation (affichés avec @for) ; icon = tracé SVG 24×24. */
  protected readonly links = [
    { path: '/tableau-de-bord', label: 'Tableau de bord', icon: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10' },
    { path: '/courses', label: 'Mes formations', icon: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h11' },
    {
      path: '/profil',
      label: 'Mon profil',
      icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
    },
  ];
}
