import { ChangeDetectionStrategy, Component, NgZone, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MagneticDirective } from '../../../../shared/directives/magnetic.directive';
import { scrollToSection } from '../scroll-to-section';

/** Lien d'ancre vers une section de la page. */
interface NavLink {
  id: string;
  label: string;
}

/**
 * Barre de navigation fixe : transparente en haut de page, puis « verre flouté » au défilement.
 * Sur mobile : bouton menu qui ouvre un panneau plein écran animé.
 */
@Component({
  selector: 'app-landing-nav',
  imports: [RouterLink, MagneticDirective],
  template: `
    <header class="bar" [class.scrolled]="scrolled()" [class.open]="menuOpen()">
      <div class="nx-container inner">
        <a href="#top" class="logo" (click)="go('top', $event)" aria-label="TradeAcademy, retour en haut de page">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <rect x="3" y="12" width="4" height="10" rx="1" />
            <rect x="12" y="6" width="4" height="16" rx="1" />
            <rect x="21" y="2" width="4" height="14" rx="1" />
          </svg>
          TradeAcademy
        </a>

        <nav class="links" aria-label="Navigation principale">
          @for (link of links; track link.id) {
            <a [href]="'#' + link.id" (click)="go(link.id, $event)">{{ link.label }}</a>
          }
        </nav>

        <div class="actions">
          <a routerLink="/connexion" class="login">Connexion</a>
          <a href="#demande" class="nx-btn nx-btn--primary cta" appMagnetic [magneticStrength]="0.25" (click)="go('demande', $event)">
            Demander une inscription
          </a>
          <button
            type="button"
            class="burger"
            [attr.aria-expanded]="menuOpen()"
            aria-controls="nx-mobile-menu"
            [attr.aria-label]="menuOpen() ? 'Fermer le menu' : 'Ouvrir le menu'"
            (click)="menuOpen.set(!menuOpen())"
          >
            <span></span><span></span>
          </button>
        </div>
      </div>
    </header>

    <!-- Menu plein écran (mobile) -->
    <div id="nx-mobile-menu" class="sheet" [class.visible]="menuOpen()" [attr.aria-hidden]="!menuOpen()">
      <nav aria-label="Navigation mobile">
        @for (link of links; track link.id; let i = $index) {
          <a [href]="'#' + link.id" [style.transition-delay.ms]="menuOpen() ? 80 + i * 50 : 0" (click)="go(link.id, $event)"
            [attr.tabindex]="menuOpen() ? 0 : -1">
            <span class="num">0{{ i + 1 }}</span>{{ link.label }}
          </a>
        }
      </nav>
      <div class="sheet-actions">
        <a routerLink="/connexion" class="nx-btn nx-btn--ghost" [attr.tabindex]="menuOpen() ? 0 : -1">Connexion</a>
        <a href="#demande" class="nx-btn nx-btn--primary" (click)="go('demande', $event)" [attr.tabindex]="menuOpen() ? 0 : -1">
          Demander une inscription
        </a>
      </div>
    </div>
  `,
  styles: `
    .bar {
      position: fixed;
      inset: 0 0 auto;
      z-index: 50;
      transition: background-color 0.4s, border-color 0.4s, backdrop-filter 0.4s;
      border-bottom: 1px solid transparent;
    }
    .bar.scrolled {
      background: rgba(7, 8, 11, 0.72);
      backdrop-filter: blur(16px) saturate(140%);
      border-bottom-color: var(--nx-line);
    }
    .inner {
      display: flex;
      align-items: center;
      gap: 32px;
      height: 76px;
    }
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--nx-font-display);
      font-size: 19px;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .logo svg {
      width: 24px;
      height: 24px;
      fill: var(--nx-accent);
      filter: drop-shadow(0 0 8px var(--nx-glow));
    }
    .links {
      display: flex;
      gap: 4px;
      margin-inline: auto;
      padding: 5px;
      border: 1px solid var(--nx-line);
      border-radius: 999px;
      background: rgba(16, 19, 26, 0.45);
      backdrop-filter: blur(10px);
    }
    .links a {
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 14px;
      color: var(--nx-muted);
      transition: color 0.2s, background-color 0.2s;
    }
    .links a:hover {
      color: var(--nx-text);
      background: var(--nx-accent-tint);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 20px;
    }
    .login {
      font-size: 14px;
      font-weight: 500;
      color: var(--nx-muted);
      transition: color 0.2s;
    }
    .login:hover {
      color: var(--nx-text);
    }
    .cta {
      min-height: 44px;
      padding: 0 20px;
      font-size: 14px;
    }
    .burger {
      display: none;
      position: relative;
      width: 44px;
      height: 44px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 999px;
    }
    .burger span {
      position: absolute;
      left: 13px;
      right: 13px;
      height: 1.5px;
      background: var(--nx-text);
      transition: transform 0.4s var(--nx-ease);
    }
    .burger span:first-child {
      transform: translateY(-4px);
    }
    .burger span:last-child {
      transform: translateY(4px);
    }
    .open .burger span:first-child {
      transform: rotate(45deg);
    }
    .open .burger span:last-child {
      transform: rotate(-45deg);
    }
    .sheet {
      position: fixed;
      inset: 0;
      z-index: 49;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 110px 20px 32px;
      background: rgba(7, 8, 11, 0.96);
      backdrop-filter: blur(20px);
      clip-path: circle(0% at calc(100% - 42px) 38px);
      visibility: hidden;
      transition: clip-path 0.7s var(--nx-ease), visibility 0s 0.7s;
    }
    .sheet.visible {
      clip-path: circle(150% at calc(100% - 42px) 38px);
      visibility: visible;
      transition: clip-path 0.7s var(--nx-ease);
    }
    .sheet nav {
      display: flex;
      flex-direction: column;
    }
    .sheet nav a {
      display: flex;
      align-items: baseline;
      gap: 16px;
      padding: 14px 0;
      border-bottom: 1px solid var(--nx-line);
      font-family: var(--nx-font-display);
      font-size: 34px;
      letter-spacing: -0.03em;
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.5s, transform 0.6s var(--nx-ease);
    }
    .sheet.visible nav a {
      opacity: 1;
      transform: none;
    }
    .num {
      font-family: var(--nx-font-mono);
      font-size: 12px;
      color: var(--nx-accent);
    }
    .sheet-actions {
      display: grid;
      gap: 12px;
    }
    @media (max-width: 1100px) {
      .links {
        display: none;
      }
      .actions {
        margin-left: auto;
      }
    }
    @media (max-width: 900px) {
      .inner {
        height: 68px;
      }
      .login,
      .cta {
        display: none;
      }
      .burger {
        display: block;
      }
    }
    @media (min-width: 901px) {
      .sheet {
        display: none;
      }
    }
  `,
  host: { '(document:keydown.escape)': 'menuOpen.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingNavComponent implements OnInit, OnDestroy {
  private readonly zone = inject(NgZone);

  readonly links: NavLink[] = [
    { id: 'parcours', label: 'Parcours' },
    { id: 'formateur', label: 'Formateur' },
    { id: 'tarifs', label: 'Tarifs' },
    { id: 'etapes', label: 'Comment ça marche' },
    { id: 'faq', label: 'FAQ' },
  ];

  /** Vrai dès que la page a défilé : fond « verre flouté ». */
  readonly scrolled = signal(false);
  readonly menuOpen = signal(false);

  private readonly onScroll = () => {
    const value = window.scrollY > 24;
    // On ne repasse dans la zone Angular que si l'état change (pas à chaque pixel défilé).
    if (value !== this.scrolled()) this.zone.run(() => this.scrolled.set(value));
  };

  ngOnInit(): void {
    this.zone.runOutsideAngular(() => window.addEventListener('scroll', this.onScroll, { passive: true }));
    this.onScroll();
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
  }

  go(id: string, event: Event): void {
    this.menuOpen.set(false);
    scrollToSection(id, event);
  }
}
