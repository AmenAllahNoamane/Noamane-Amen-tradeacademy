import { ChangeDetectionStrategy, Component } from '@angular/core';

import { TiltDirective } from '../../../../shared/directives/tilt.directive';

interface Pillar {
  title: string;
  text: string;
  level: string;
}

interface Stat {
  value: number;
  decimals?: number;
  suffix: string;
  label: string;
}

interface Testimonial {
  quote: string;
  name: string;
  role: string;
  level: string;
}

/**
 * Section « Formateur » : portrait, méthode en 4 piliers, chiffres clés (compteurs animés)
 * et témoignages. Contenu statique (vitrine).
 */
@Component({
  selector: 'app-trainer',
  imports: [TiltDirective],
  template: `
    <section id="formateur" class="nx-section" aria-labelledby="formateur-title">
      <div class="nx-glow nx-glow--left" aria-hidden="true"></div>
      <div class="nx-container">
        <p class="nx-eyebrow" data-reveal>Le formateur</p>
        <h2 id="formateur-title" class="nx-h2" data-split>Quatre piliers, <em>une seule façon de travailler.</em></h2>

        <div class="grid">
          <figure class="portrait nx-card" appTilt [tiltMax]="5" data-reveal>
            <div class="art" aria-hidden="true">
              <span class="mono-kh">KH</span>
              <svg viewBox="0 0 400 160" preserveAspectRatio="none">
                <path d="M0 130 L40 118 L70 124 L110 96 L150 104 L190 70 L230 82 L270 48 L310 58 L350 24 L400 16"
                  fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </div>
            <figcaption>
              <strong>Karim Haddad</strong>
              <span>Formateur · 12 ans sur les marchés</span>
            </figcaption>
          </figure>

          <ol class="pillars" data-stagger>
            @for (pillar of pillars; track pillar.title; let i = $index) {
              <li>
                <span class="index">0{{ i + 1 }}</span>
                <div>
                  <h3>{{ pillar.title }}</h3>
                  <p>{{ pillar.text }}</p>
                </div>
                <span class="lvl">{{ pillar.level }}</span>
              </li>
            }
          </ol>
        </div>

        <dl class="stats">
          @for (stat of stats; track stat.label) {
            <div class="stat" data-reveal>
              <dt>{{ stat.label }}</dt>
              <dd>
                <span [attr.data-count]="stat.value" [attr.data-decimals]="stat.decimals ?? 0">{{ format(stat) }}</span><small>{{ stat.suffix }}</small>
              </dd>
            </div>
          }
        </dl>

        <ul class="quotes" data-stagger>
          @for (t of testimonials; track t.name) {
            <li class="nx-card quote" appTilt [tiltMax]="4">
              <p class="stars" aria-label="5 étoiles sur 5">★★★★★</p>
              <blockquote>« {{ t.quote }} »</blockquote>
              <p class="who">
                <span class="avatar" aria-hidden="true">{{ t.name.slice(0, 1) }}</span>
                <span><strong>{{ t.name }}</strong><br />{{ t.role }}</span>
                <span class="badge">{{ t.level }}</span>
              </p>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: 5fr 7fr;
      gap: 48px;
      margin-top: 72px;
    }
    .portrait {
      overflow: hidden;
      margin: 0;
    }
    .art {
      position: relative;
      aspect-ratio: 4 / 5;
      overflow: hidden;
      color: var(--nx-accent);
      background:
        radial-gradient(70% 60% at 30% 20%, rgba(139, 156, 255, 0.35), transparent 70%),
        radial-gradient(60% 50% at 90% 100%, rgba(111, 227, 255, 0.18), transparent 70%),
        repeating-linear-gradient(90deg, transparent 0 39px, rgba(160, 170, 255, 0.06) 39px 40px), var(--nx-surface);
    }
    .mono-kh {
      position: absolute;
      left: 28px;
      top: 18px;
      font-family: var(--nx-font-serif);
      font-style: italic;
      font-size: clamp(120px, 16vw, 220px);
      line-height: 1;
      color: rgba(238, 241, 246, 0.9);
      text-shadow: 0 0 60px rgba(139, 156, 255, 0.6);
    }
    .art svg {
      position: absolute;
      inset: auto 0 0;
      width: 100%;
      height: 40%;
      filter: drop-shadow(0 0 10px var(--nx-glow));
    }
    figcaption {
      display: grid;
      gap: 4px;
      padding: 22px 26px;
      border-top: 1px solid var(--nx-line);
      font-size: 14px;
      color: var(--nx-muted);
    }
    figcaption strong {
      font-family: var(--nx-font-display);
      font-size: 22px;
      font-weight: 500;
      color: var(--nx-text);
    }
    .pillars li {
      display: grid;
      grid-template-columns: 56px 1fr auto;
      gap: 16px;
      padding: 28px 0;
      border-bottom: 1px solid var(--nx-line);
    }
    .pillars li:first-child {
      padding-top: 0;
    }
    .index {
      font-family: var(--nx-font-mono);
      font-size: 13px;
      color: var(--nx-accent);
    }
    h3 {
      font-family: var(--nx-font-display);
      font-size: 26px;
      font-weight: 500;
      letter-spacing: -0.02em;
    }
    .pillars p {
      margin-top: 6px;
      max-width: 48ch;
      color: var(--nx-muted);
    }
    .lvl {
      align-self: start;
      font-family: var(--nx-font-mono);
      font-size: 11px;
      color: var(--nx-faint);
      white-space: nowrap;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      margin-top: 120px;
      border-top: 1px solid var(--nx-line);
    }
    .stat {
      display: flex;
      flex-direction: column-reverse;
      gap: 10px;
      padding: 32px 24px 0 0;
    }
    dd {
      font-family: var(--nx-font-display);
      font-size: clamp(48px, 6vw, 80px);
      line-height: 1;
      letter-spacing: -0.04em;
      font-variant-numeric: tabular-nums;
    }
    dd small {
      margin-left: 4px;
      font-size: 0.4em;
      color: var(--nx-accent);
    }
    dt {
      font-size: 14px;
      color: var(--nx-muted);
    }
    .quotes {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      margin-top: 72px;
    }
    .quote {
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding: 28px;
    }
    .stars {
      letter-spacing: 3px;
      color: var(--nx-accent-hi);
    }
    blockquote {
      flex: 1;
      font-size: 17px;
      line-height: 1.55;
    }
    .who {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 13px;
      color: var(--nx-muted);
    }
    .who strong {
      color: var(--nx-text);
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: var(--nx-accent-tint);
      color: var(--nx-accent-hi);
      font-weight: 600;
    }
    .badge {
      margin-left: auto;
      padding: 4px 10px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 999px;
      font-family: var(--nx-font-mono);
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    @media (max-width: 1100px) {
      .grid,
      .quotes {
        grid-template-columns: 1fr;
      }
      .stats {
        grid-template-columns: repeat(2, 1fr);
        margin-top: 72px;
      }
      .portrait {
        max-width: 420px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrainerComponent {
  readonly pillars: Pillar[] = [
    { title: 'Comprendre', text: 'Le fonctionnement des marchés, des ordres et des graphiques, expliqué sans jargon.', level: 'Niveau 1' },
    { title: 'Analyser', text: 'Price action, indicateurs, lecture multi-unités de temps : une grille d’analyse reproductible.', level: 'Niveau 1–2' },
    { title: 'Maîtriser le risque', text: 'Taille de position, stop, ratio risque/rendement : protéger son capital avant de chercher la performance.', level: 'Niveau 2–3' },
    { title: 'Exécuter et mesurer', text: 'Plan de trading écrit, journal, backtest : vous jugez vos décisions sur des faits.', level: 'Niveau 3' },
  ];

  readonly stats: Stat[] = [
    { value: 1240, suffix: '', label: 'apprenants formés depuis 2019' },
    { value: 86, suffix: '', label: 'leçons vidéo avec support PDF' },
    { value: 4.8, decimals: 1, suffix: '/5', label: 'note moyenne sur 312 avis' },
    { value: 94, suffix: '%', label: 'recommandent la formation' },
  ];

  readonly testimonials: Testimonial[] = [
    {
      quote: 'Avant, j’ouvrais des positions sur des rumeurs. Aujourd’hui j’ai un plan écrit et je sais pourquoi j’entre et je sors.',
      name: 'Yassine B.',
      role: 'Ingénieur, Tunis',
      level: 'Intermédiaire',
    },
    {
      quote: 'Le module sur la structure de marché a tout changé : je lis enfin les graphiques au lieu de les subir.',
      name: 'Amira K.',
      role: 'Comptable, Sfax',
      level: 'Avancé',
    },
    {
      quote: 'Je partais de zéro. Les leçons sont courtes, dans le bon ordre, et Karim répond vraiment aux questions.',
      name: 'Mehdi T.',
      role: 'Étudiant, Sousse',
      level: 'Débutant',
    },
  ];

  /** Valeur finale affichée sans JavaScript (et avant le compteur) : 1 240, 4,8… */
  format(stat: Stat): string {
    const digits = stat.decimals ?? 0;
    return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(stat.value);
  }
}
