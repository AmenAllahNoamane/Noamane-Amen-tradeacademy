import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Barre du haut des espaces apprenant et admin, visible seulement sous 900 px :
 * logo + bouton « burger » qui ouvre / ferme le menu latéral.
 *
 * Composant de présentation : il ne connaît pas l'état du menu, il le reçoit (@Input open)
 * et prévient le parent d'un clic (@Output toggle). L'état (un signal) vit dans le layout.
 */
@Component({
  selector: 'app-mobile-topbar',
  imports: [RouterLink],
  template: `
    <header class="bar">
      <a [routerLink]="homeLink" class="flex items-center gap-3 font-display text-title-md-m" [attr.aria-label]="'TradeAcademy, ' + homeLabel">
        <svg class="text-accent" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="3" y="11" width="3" height="10" rx="0.5" opacity="0.5" />
          <rect x="10" y="7" width="3" height="14" rx="0.5" opacity="0.75" />
          <rect x="17" y="3" width="3" height="18" rx="0.5" />
        </svg>
        TradeAcademy
      </a>

      <!-- aria-expanded : les lecteurs d'écran annoncent « menu développé / réduit » -->
      <button
        #button
        type="button"
        class="burger"
        [class.is-open]="open"
        [attr.aria-expanded]="open"
        [attr.aria-controls]="menuId"
        [attr.aria-label]="open ? 'Fermer le menu' : 'Ouvrir le menu'"
        (click)="toggle.emit()"
      >
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
      </button>
    </header>
  `,
  styles: `
    :host {
      display: none;
      position: sticky;
      top: 0;
      z-index: theme('zIndex.header');
    }
    @media (max-width: 900px) {
      :host {
        display: block;
      }
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: theme('spacing.header-m');
      padding-inline: 16px;
      border-bottom: 1px solid theme('colors.border.subtle');
      background: theme('colors.glass');
      backdrop-filter: blur(theme('backdropBlur.glass'));
    }
    .burger {
      position: relative;
      width: theme('spacing.touch');
      height: theme('spacing.touch');
      border: 1px solid theme('colors.border.strong');
      border-radius: 9999px;
      transition: border-color 0.2s, background-color 0.2s;
    }
    .burger:hover,
    .burger.is-open {
      border-color: theme('colors.accent.DEFAULT');
      background: theme('colors.accent.tint');
    }
    /* Trois traits ; ouverts, celui du milieu disparaît et les deux autres forment une croix. */
    .burger span {
      position: absolute;
      left: 13px;
      width: 16px;
      height: 1.5px;
      border-radius: 2px;
      background: theme('colors.text.DEFAULT');
      transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s;
    }
    .burger span:nth-child(1) {
      top: 15px;
    }
    .burger span:nth-child(2) {
      top: 21px;
    }
    .burger span:nth-child(3) {
      top: 27px;
    }
    .burger.is-open span:nth-child(1) {
      transform: translateY(6px) rotate(45deg);
    }
    .burger.is-open span:nth-child(2) {
      opacity: 0;
    }
    .burger.is-open span:nth-child(3) {
      transform: translateY(-6px) rotate(-45deg);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileTopbarComponent {
  /** Lien du logo (« /tableau-de-bord » ou « /admin »). */
  @Input({ required: true }) homeLink!: string;
  /** Fin de l'aria-label du logo (« tableau de bord »). */
  @Input() homeLabel = 'accueil';
  /** Menu ouvert ? (état tenu par le parent) */
  @Input() open = false;
  /** id du panneau contrôlé par le bouton (aria-controls). */
  @Input({ required: true }) menuId!: string;
  /** Clic sur le burger : le parent inverse son signal. */
  @Output() toggle = new EventEmitter<void>();

  @ViewChild('button', { static: true }) private button!: ElementRef<HTMLButtonElement>;

  /** Rend le focus au bouton (après une fermeture par Échap, le clavier reste au même endroit). */
  focusButton(): void {
    this.button.nativeElement.focus();
  }
}
