import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { Level, LevelNumber } from '../../../../core/models';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';

/** Contenu éditorial d'une étape du parcours (le titre et les compteurs viennent de l'API si disponibles). */
interface PathStep {
  number: LevelNumber;
  pitch: string;
  topics: string[];
}

/**
 * « Parcours en 3 niveaux » : trois paliers qui montent comme un graphique en escalier.
 * Chaque niveau inclut les précédents (barre de progression cumulée 33 / 66 / 100 %).
 */
@Component({
  selector: 'app-levels-path',
  imports: [LevelLabelPipe],
  template: `
    <section id="parcours" class="nx-section" aria-labelledby="parcours-title">
      <div class="glow" aria-hidden="true" data-parallax="-80"></div>
      <div class="nx-container">
        <p class="nx-eyebrow" data-reveal>Le parcours</p>
        <h2 id="parcours-title" class="nx-h2" data-split>Trois niveaux. <em>Chacun inclut les précédents.</em></h2>
        <p class="nx-lead" data-reveal>
          Choisissez votre point d'arrivée : le niveau acheté débloque aussi tout ce qui le précède. Accès de 6 mois ou 1 an.
        </p>

        <ol class="steps" data-stagger>
          @for (step of steps; track step.number) {
            <li class="nx-card step" [style.--lift.px]="(step.number - 1) * -36">
              <div class="head">
                <span class="tag">Niveau {{ step.number }}</span>
                @if (counts(step.number); as c) {
                  <span class="meta">{{ c }}</span>
                }
              </div>
              <h3>{{ titleOf(step.number) || (step.number | levelLabel) }}</h3>
              <p class="pitch">{{ step.pitch }}</p>
              <div class="bar" role="img" [attr.aria-label]="'Couvre ' + step.number + ' niveau(x) sur 3'">
                <span data-bar [style.transform]="'scaleX(' + step.number / 3 + ')'"></span>
              </div>
              <ul class="topics">
                @for (topic of step.topics; track topic) {
                  <li>{{ topic }}</li>
                }
              </ul>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: `
    .glow {
      position: absolute;
      right: -10%;
      top: 10%;
      width: 60vw;
      height: 60vw;
      max-width: 900px;
      max-height: 900px;
      pointer-events: none;
      background: radial-gradient(closest-side, rgba(139, 156, 255, 0.12), transparent);
    }
    .steps {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      align-items: end;
      gap: 24px;
      margin-top: 120px;
    }
    .step {
      display: flex;
      flex-direction: column;
      padding: 32px;
      translate: 0 var(--lift);
    }
    .step:last-child {
      border-color: var(--nx-line-strong);
      box-shadow: 0 30px 80px -40px rgba(139, 156, 255, 0.45);
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .tag {
      padding: 5px 10px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 999px;
      font-family: var(--nx-font-mono);
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--nx-accent-hi);
    }
    .meta {
      font-family: var(--nx-font-mono);
      font-size: 12px;
      color: var(--nx-faint);
    }
    h3 {
      margin-top: 28px;
      font-family: var(--nx-font-display);
      font-size: 34px;
      font-weight: 500;
      letter-spacing: -0.03em;
    }
    .pitch {
      margin-top: 10px;
      color: var(--nx-muted);
    }
    .bar {
      height: 4px;
      margin-top: 28px;
      border-radius: 4px;
      background: var(--nx-raised);
      overflow: hidden;
    }
    .bar span {
      display: block;
      height: 100%;
      transform-origin: left;
      background: linear-gradient(90deg, var(--nx-accent), var(--nx-cyan));
      box-shadow: 0 0 16px var(--nx-glow);
    }
    .topics {
      display: grid;
      gap: 10px;
      margin-top: 24px;
      font-size: 14px;
      color: var(--nx-muted);
    }
    .topics li {
      display: flex;
      gap: 10px;
    }
    .topics li::before {
      content: '';
      flex: none;
      width: 6px;
      height: 6px;
      margin-top: 8px;
      border-radius: 50%;
      background: var(--nx-accent);
    }
    @media (max-width: 1100px) {
      .steps {
        grid-template-columns: 1fr;
        margin-top: 56px;
      }
      .step {
        translate: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelsPathComponent {
  /** Niveaux renvoyés par GET /levels (vide pendant le chargement ou en cas d'erreur). */
  @Input() levels: Level[] = [];

  readonly steps: PathStep[] = [
    {
      number: 1,
      pitch: 'Comprendre le marché, ses acteurs et lire un graphique sans jargon.',
      topics: ['Les bases des marchés financiers', 'Lire un graphique en chandeliers', 'Supports, résistances et tendances'],
    },
    {
      number: 2,
      pitch: 'Construire une analyse reproductible et un plan de trading.',
      topics: ['Price action avancée', 'Indicateurs : RSI, MACD, moyennes mobiles', 'Psychologie et discipline'],
    },
    {
      number: 3,
      pitch: 'Maîtriser le risque, tester sa stratégie et mesurer ses performances.',
      topics: ['Gestion du risque et money management', 'Backtest et journal de trading', 'Stratégies swing et intraday'],
    },
  ];

  /** Titre venant de l'API (modifiable par l'admin) ; chaîne vide → le template utilise le pipe levelLabel. */
  titleOf(number: LevelNumber): string {
    return this.levels.find((level) => level.number === number)?.title ?? '';
  }

  /** « 4 formations · 28 leçons » si l'API a fourni les compteurs. */
  counts(number: LevelNumber): string | null {
    const level = this.levels.find((l) => l.number === number);
    if (!level || level.courseCount === undefined) return null;
    return `${level.courseCount} formation${level.courseCount > 1 ? 's' : ''} · ${level.lessonCount ?? 0} leçons`;
  }
}
