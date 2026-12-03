import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

import { Level, LevelNumber } from '../../../../core/models';
import { PricingCardComponent, PricingPeriod } from './pricing-card.component';

/**
 * Section « Tarifs » : bascule 6 mois / 1 an et une carte par niveau (données GET /levels).
 * Gère les états chargement (squelettes) et erreur (bouton Réessayer). Le niveau 2 est mis en avant.
 */
@Component({
  selector: 'app-pricing',
  imports: [PricingCardComponent],
  template: `
    <section id="tarifs" class="nx-section" aria-labelledby="tarifs-title">
      <div class="halo" aria-hidden="true"></div>
      <div class="nx-container">
        <div class="head">
          <div>
            <p class="nx-eyebrow" data-reveal>Les offres</p>
            <h2 id="tarifs-title" class="nx-h2" data-split>Choisissez votre <em>niveau d'arrivée.</em></h2>
          </div>
          <div class="switch" role="radiogroup" aria-label="Durée d'accès" data-reveal>
            <span class="thumb" [class.right]="period() === 12" aria-hidden="true"></span>
            <button type="button" role="radio" [attr.aria-checked]="period() === 6" (click)="period.set(6)">6 mois</button>
            <button type="button" role="radio" [attr.aria-checked]="period() === 12" (click)="period.set(12)">1 an</button>
          </div>
        </div>

        @if (loading) {
          <div class="cards" aria-busy="true" aria-label="Chargement des offres">
            @for (i of [1, 2, 3]; track i) {
              <div class="nx-skeleton skeleton"></div>
            }
          </div>
        } @else if (error) {
          <div class="error" role="alert">
            <p>Impossible de charger les offres pour le moment.</p>
            <button type="button" class="nx-btn nx-btn--ghost" (click)="retry.emit()">Réessayer</button>
          </div>
        } @else {
          <div class="cards" data-stagger>
            @for (level of levels; track level._id) {
              <app-pricing-card
                [level]="level"
                [period]="period()"
                [featured]="level.number === 2"
                [class.is-featured]="level.number === 2"
                (choose)="chooseLevel.emit($event)"
              />
            }
          </div>
        }

        <p class="note" data-reveal>
          <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 015 0v2" /></svg>
          Aucun paiement en ligne : le règlement se fait hors site, après échange avec le formateur.
        </p>
      </div>
    </section>
  `,
  styles: `
    .halo {
      position: absolute;
      left: 50%;
      top: 45%;
      width: 900px;
      height: 600px;
      translate: -50% -50%;
      pointer-events: none;
      background: radial-gradient(closest-side, rgba(139, 156, 255, 0.16), transparent);
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 32px;
    }
    .switch {
      position: relative;
      display: grid;
      grid-template-columns: 1fr 1fr;
      padding: 4px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 999px;
      background: var(--nx-surface);
    }
    .switch button {
      position: relative;
      z-index: 1;
      min-width: 104px;
      height: 44px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 600;
      color: var(--nx-muted);
      transition: color 0.3s;
    }
    .switch button[aria-checked='true'] {
      color: var(--nx-bg);
    }
    .thumb {
      position: absolute;
      inset: 4px auto 4px 4px;
      width: calc(50% - 4px);
      border-radius: 999px;
      background: linear-gradient(120deg, var(--nx-accent-hi), var(--nx-accent));
      box-shadow: 0 6px 24px -8px var(--nx-glow);
      transition: transform 0.5s var(--nx-ease);
    }
    .thumb.right {
      transform: translateX(100%);
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      align-items: stretch;
      gap: 24px;
      margin-top: 72px;
    }
    /* « translate » et non « transform » : GSAP anime transform pendant l'apparition. */
    .is-featured {
      translate: 0 -16px;
    }
    .skeleton {
      height: 520px;
      border-radius: 16px;
    }
    .error {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      margin-top: 72px;
      padding: 48px;
      border: 1px dashed var(--nx-line-strong);
      border-radius: 16px;
      color: var(--nx-muted);
    }
    .note {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin-top: 48px;
      font-size: 14px;
      color: var(--nx-muted);
    }
    .note svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: var(--nx-accent);
      stroke-width: 1.5;
    }
    @media (max-width: 1100px) {
      .cards {
        grid-template-columns: 1fr;
        max-width: 520px;
        margin-inline: auto;
      }
      .is-featured {
        translate: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricingComponent {
  @Input() levels: Level[] = [];
  @Input() loading = false;
  @Input() error = false;

  /** Le visiteur a cliqué sur « Demander le niveau … ». */
  @Output() chooseLevel = new EventEmitter<LevelNumber>();
  /** Le visiteur demande à recharger les offres après une erreur. */
  @Output() retry = new EventEmitter<void>();

  /** Durée affichée (état local de la section). */
  readonly period = signal<PricingPeriod>(6);
}
