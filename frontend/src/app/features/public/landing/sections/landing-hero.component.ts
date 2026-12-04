import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

import { MagneticDirective } from '../../../../shared/directives/magnetic.directive';
import { scrollToSection } from '../scroll-to-section';

/** Valeur de la bande des marchés (données d'illustration, pas de cours réels). */
interface Quote {
  symbol: string;
  name: string;
  price: string;
  change: number;
}

/**
 * Hero : titre + texte + boutons en HTML, bande des marchés en bas. La scène 3D est dessinée DERRIÈRE
 * par la page (composant HeroSceneComponent), pour pouvoir rester fixe sur toute la landing.
 * Les éléments marqués data-hero / data-hero-title sont animés par landing-animations.ts (intro GSAP),
 * le bloc data-hero-content par l'animation de défilement (épinglage + effacement).
 */
@Component({
  selector: 'app-landing-hero',
  imports: [MagneticDirective],
  template: `
    <section #section id="top" class="hero" [class.pending]="introPending" [class.stage]="stage" aria-labelledby="hero-title">
      <div class="veil" aria-hidden="true"></div>

      <div class="nx-container content" data-hero-content>
        <p class="nx-eyebrow" data-hero="1">Formation au trading · 3 niveaux</p>
        <h1 id="hero-title" class="nx-hero-title" data-hero-title>
          Apprenez à lire le marché. <em>Pas à le deviner.</em>
        </h1>
        <p class="nx-lead lead" data-hero="2">
          Une méthode structurée en trois niveaux, de vos premières bougies à une stratégie complète, avec un formateur
          qui suit votre progression.
        </p>
        <div class="ctas" data-hero="3">
          <a
            href="#demande"
            class="nx-btn nx-btn--primary"
            appMagnetic
            (mouseenter)="ctaPulse.emit()"
            (focus)="ctaPulse.emit()"
            (click)="go('demande', $event)"
          >
            Demander une inscription <span class="nx-arrow" aria-hidden="true">→</span>
          </a>
          <a href="#parcours" class="nx-btn nx-btn--ghost" (click)="go('parcours', $event)">Découvrir le parcours</a>
        </div>
        <ul class="proofs" data-hero="4">
          <li><strong>1 240</strong> apprenants formés</li>
          <li><strong>4,8/5</strong> note moyenne</li>
          <li><strong>0 €</strong> payé en ligne</li>
        </ul>
      </div>

      <div class="live" data-hero="4" data-hero-extra aria-hidden="true">
        <span class="dot"></span>
        <span class="mono">TUNINDEX</span>
        <span class="mono up">+0,42 %</span>
      </div>

      <a href="#parcours" class="scroll-hint" data-hero-extra (click)="go('parcours', $event)" aria-label="Faire défiler vers le parcours">
        <span></span>
      </a>
    </section>

    <!-- Bande des marchés (défilement infini en CSS ; la liste est doublée pour boucler sans saut) -->
    <div class="ticker" aria-label="Exemples de cours (illustration)">
      <div class="track">
        @for (round of [0, 1]; track round) {
          @for (quote of quotes; track quote.symbol) {
            <span class="quote" [attr.aria-hidden]="round === 1">
              <span class="sym">{{ quote.symbol }}</span>
              <span class="name">{{ quote.name }}</span>
              <span class="mono">{{ quote.price }}</span>
              <span class="mono" [class.up]="quote.change >= 0" [class.down]="quote.change < 0">
                {{ quote.change >= 0 ? '▲' : '▼' }} {{ quote.change >= 0 ? '+' : '' }}{{ quote.change.toFixed(2).replace('.', ',') }} %
              </span>
            </span>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .hero {
      position: relative;
      display: flex;
      align-items: flex-end;
      min-height: 100svh;
      padding: 140px 0 120px;
      overflow: hidden;
    }
    .veil {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        linear-gradient(90deg, rgba(7, 8, 11, 0.85) 0%, rgba(7, 8, 11, 0.35) 55%, transparent 80%),
        linear-gradient(0deg, var(--nx-bg) 0%, transparent 35%),
        linear-gradient(180deg, rgba(7, 8, 11, 0.6) 0%, transparent 20%);
    }
    /* Canvas fixe : pas de fondu vers le bas (la scène continue jusqu'à son fondu sur la section des niveaux). */
    .stage .veil {
      background:
        linear-gradient(90deg, rgba(7, 8, 11, 0.85) 0%, rgba(7, 8, 11, 0.35) 55%, transparent 80%),
        linear-gradient(180deg, rgba(7, 8, 11, 0.6) 0%, transparent 20%);
    }
    .content {
      position: relative;
    }
    .pending [data-hero],
    .pending [data-hero-title] {
      visibility: hidden;
    }
    .nx-hero-title {
      margin-top: 24px;
      max-width: 13ch;
      font-family: var(--nx-font-display);
      font-weight: 500;
      font-size: clamp(3.2rem, 8.4vw, 8rem);
      line-height: 0.95;
      letter-spacing: -0.045em;
    }
    .lead {
      margin-top: 28px;
      max-width: 52ch;
    }
    .ctas {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 40px;
    }
    .proofs {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 32px;
      margin-top: 48px;
      font-size: 14px;
      color: var(--nx-muted);
    }
    .proofs strong {
      margin-right: 6px;
      font-family: var(--nx-font-mono);
      font-weight: 500;
      color: var(--nx-text);
    }
    .live {
      position: absolute;
      right: 32px;
      bottom: 130px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 999px;
      background: rgba(16, 19, 26, 0.55);
      backdrop-filter: blur(12px);
      font-size: 13px;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--nx-up);
      box-shadow: 0 0 0 4px rgba(91, 227, 166, 0.18);
      animation: pulse-live 2s ease-in-out infinite;
    }
    .mono {
      font-family: var(--nx-font-mono);
    }
    .up {
      color: var(--nx-up);
    }
    .down {
      color: var(--nx-down);
    }
    .scroll-hint {
      position: absolute;
      left: 50%;
      bottom: 36px;
      width: 26px;
      height: 42px;
      margin-left: -13px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 999px;
    }
    .scroll-hint span {
      position: absolute;
      left: 50%;
      top: 8px;
      width: 3px;
      height: 8px;
      margin-left: -1.5px;
      border-radius: 2px;
      background: var(--nx-accent);
      animation: scroll-hint 1.8s var(--nx-ease) infinite;
    }
    @keyframes scroll-hint {
      0% {
        transform: translateY(0);
        opacity: 1;
      }
      70% {
        transform: translateY(14px);
        opacity: 0;
      }
      100% {
        opacity: 0;
      }
    }
    @keyframes pulse-live {
      50% {
        opacity: 0.35;
      }
    }
    .ticker {
      position: relative;
      overflow: hidden;
      border-block: 1px solid var(--nx-line);
      background: var(--nx-sunken);
      mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
    }
    .track {
      display: flex;
      width: max-content;
      animation: marquee 60s linear infinite;
    }
    .ticker:hover .track {
      animation-play-state: paused;
    }
    .quote {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      padding: 16px 36px;
      border-right: 1px solid var(--nx-line);
      font-size: 13px;
      white-space: nowrap;
    }
    .sym {
      font-weight: 600;
    }
    .name {
      color: var(--nx-faint);
    }
    @keyframes marquee {
      to {
        transform: translateX(-50%);
      }
    }
    @media (max-width: 900px) {
      .hero {
        padding: 120px 0 110px;
      }
      .live {
        display: none;
      }
      .ctas .nx-btn {
        flex: 1 1 100%;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingHeroComponent {
  /** Vrai tant que l'intro GSAP n'a pas démarré : le texte reste masqué (pas de « flash »). */
  @Input() introPending = false;

  /** Vrai sur ordinateur : la scène 3D est fixe pendant la plongée (pas de fondu en bas du hero). */
  @Input() stage = false;

  /** Survol / focus du bouton principal : la page lance l'impulsion lumineuse dans la scène. */
  @Output() ctaPulse = new EventEmitter<void>();

  /** Utilisé par la page pour épingler le hero pendant la plongée de la caméra. */
  @ViewChild('section', { static: true }) section!: ElementRef<HTMLElement>;

  readonly quotes: Quote[] = [
    { symbol: 'TUNINDEX', name: 'Bourse de Tunis', price: '10 284,6', change: 0.42 },
    { symbol: 'EUR/USD', name: 'Euro / Dollar', price: '1,0874', change: -0.18 },
    { symbol: 'XAU/USD', name: 'Or', price: '2 386,10', change: 0.65 },
    { symbol: 'BTC/USD', name: 'Bitcoin', price: '68 412', change: 1.94 },
    { symbol: 'CAC 40', name: 'Paris', price: '7 612,3', change: -0.27 },
    { symbol: 'S&P 500', name: 'New York', price: '5 304,7', change: 0.31 },
    { symbol: 'ETH/USD', name: 'Ethereum', price: '3 702', change: -0.86 },
    { symbol: 'NASDAQ', name: 'Tech US', price: '16 742', change: 0.58 },
  ];

  go(id: string, event: Event): void {
    scrollToSection(id, event);
  }
}
