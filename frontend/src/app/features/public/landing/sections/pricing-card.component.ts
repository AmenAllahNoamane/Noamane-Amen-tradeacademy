import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { Level, LevelNumber } from '../../../../core/models';
import { TiltDirective } from '../../../../shared/directives/tilt.directive';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';

/** Durée d'accès affichée par les cartes de tarifs. */
export type PricingPeriod = 6 | 12;

const PRICE_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/**
 * Carte d'offre réutilisable (une par niveau). Entrées : le niveau (GET /levels), la durée choisie,
 * « mise en avant ». Sortie : choose → le parent fait défiler jusqu'au formulaire et présélectionne le niveau.
 */
@Component({
  selector: 'app-pricing-card',
  imports: [TiltDirective, LevelLabelPipe],
  template: `
    <article class="nx-card card" [class.featured]="featured" appTilt [tiltMax]="featured ? 4 : 6">
      @if (featured) {
        <span class="ribbon">Le plus choisi</span>
      }
      <p class="tag">Niveau {{ level.number }}</p>
      <h3>{{ level.title || (level.number | levelLabel) }}</h3>
      @if (level.description) {
        <p class="desc">{{ level.description }}</p>
      }

      <p class="price">
        <span class="amount">{{ formattedPrice }}</span>
        <span class="unit">TND<br />/ {{ period === 6 ? '6 mois' : '1 an' }}</span>
      </p>
      <p class="saving" [class.hidden]="period === 6 || !savingPercent">
        Économisez {{ savingPercent }} % par rapport à 2 × 6 mois
      </p>

      <ul class="features">
        @for (feature of level.features; track feature) {
          <li>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
            {{ feature }}
          </li>
        }
        @if (level.features.length === 0) {
          <li>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
            Accès à toutes les formations du niveau
          </li>
        }
      </ul>

      <button type="button" class="nx-btn" [class.nx-btn--primary]="featured" [class.nx-btn--ghost]="!featured"
        (click)="choose.emit(level.number)">
        Demander le niveau {{ level.number | levelLabel }}
      </button>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 36px 32px 32px;
    }
    .featured {
      border-color: transparent;
      background:
        linear-gradient(180deg, rgba(26, 30, 46, 0.98), rgba(13, 15, 23, 0.98)) padding-box,
        conic-gradient(from var(--angle, 0deg), var(--nx-accent), var(--nx-cyan), transparent 40%, var(--nx-accent-hi), var(--nx-accent))
          border-box;
      border: 1px solid transparent;
      box-shadow: 0 40px 100px -40px rgba(139, 156, 255, 0.55);
      animation: spin-border 6s linear infinite;
    }
    @property --angle {
      syntax: '<angle>';
      initial-value: 0deg;
      inherits: false;
    }
    @keyframes spin-border {
      to {
        --angle: 360deg;
      }
    }
    .ribbon {
      position: absolute;
      top: -13px;
      left: 32px;
      padding: 5px 12px;
      border-radius: 999px;
      background: linear-gradient(120deg, var(--nx-accent-hi), var(--nx-accent));
      color: var(--nx-bg);
      font-family: var(--nx-font-mono);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .tag {
      font-family: var(--nx-font-mono);
      font-size: 12px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--nx-muted);
    }
    h3 {
      margin-top: 8px;
      font-family: var(--nx-font-display);
      font-size: 32px;
      font-weight: 500;
      letter-spacing: -0.03em;
    }
    .desc {
      margin-top: 10px;
      font-size: 14px;
      color: var(--nx-muted);
    }
    .price {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      margin-top: 28px;
    }
    .amount {
      font-family: var(--nx-font-display);
      font-size: clamp(48px, 5vw, 64px);
      font-weight: 500;
      line-height: 1;
      letter-spacing: -0.04em;
      font-variant-numeric: tabular-nums;
    }
    .unit {
      padding-bottom: 6px;
      font-family: var(--nx-font-mono);
      font-size: 12px;
      line-height: 1.3;
      color: var(--nx-muted);
    }
    .saving {
      min-height: 20px;
      margin-top: 10px;
      font-size: 13px;
      color: var(--nx-up);
      transition: opacity 0.3s;
    }
    .saving.hidden {
      opacity: 0;
    }
    .features {
      display: grid;
      align-content: start;
      gap: 12px;
      flex: 1;
      margin: 24px 0 32px;
      padding-top: 24px;
      border-top: 1px solid var(--nx-line);
      font-size: 14px;
    }
    .features li {
      display: flex;
      gap: 10px;
    }
    .features svg {
      flex: none;
      width: 16px;
      height: 16px;
      margin-top: 3px;
      fill: none;
      stroke: var(--nx-accent);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    button {
      width: 100%;
    }
    @media (prefers-reduced-motion: reduce) {
      .featured {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricingCardComponent {
  @Input({ required: true }) level!: Level;
  @Input() period: PricingPeriod = 6;
  /** Offre recommandée (niveau 2) : bordure lumineuse animée et badge. */
  @Input() featured = false;

  /** Émis avec le numéro du niveau quand le visiteur clique sur « Demander ». */
  @Output() choose = new EventEmitter<LevelNumber>();

  get formattedPrice(): string {
    return PRICE_FORMAT.format(this.period === 6 ? this.level.price : this.level.yearlyPrice);
  }

  /** Économie de l'accès 1 an par rapport à deux accès de 6 mois (0 si aucune). */
  get savingPercent(): number {
    const twice = this.level.price * 2;
    return twice > 0 ? Math.max(0, Math.round((1 - this.level.yearlyPrice / twice) * 100)) : 0;
  }
}
