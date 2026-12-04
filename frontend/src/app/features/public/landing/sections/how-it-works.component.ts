import { ChangeDetectionStrategy, Component } from '@angular/core';

interface Step {
  title: string;
  text: string;
  meta: string;
}

/**
 * « Comment ça marche » : 4 étapes de la demande à la première leçon.
 * Le trait lumineux (data-draw) se dessine au rythme du défilement.
 */
@Component({
  selector: 'app-how-it-works',
  template: `
    <section id="etapes" class="nx-section" aria-labelledby="etapes-title">
      <div class="nx-glow nx-glow--right" aria-hidden="true"></div>
      <div class="nx-container">
        <p class="nx-eyebrow" data-reveal>Comment ça marche</p>
        <h2 id="etapes-title" class="nx-h2" data-split>De la demande à votre <em>première leçon.</em></h2>

        <div class="timeline">
          <div class="rail" aria-hidden="true"><span data-draw></span></div>
          <ol data-stagger>
            @for (step of steps; track step.title; let i = $index) {
              <li>
                <span class="node" aria-hidden="true">{{ i + 1 }}</span>
                <h3>{{ step.title }}</h3>
                <p>{{ step.text }}</p>
                <span class="meta">{{ step.meta }}</span>
              </li>
            }
          </ol>
        </div>
      </div>
    </section>
  `,
  styles: `
    .timeline {
      position: relative;
      margin-top: 88px;
    }
    .rail {
      position: absolute;
      left: 0;
      right: 0;
      top: 23px;
      height: 1px;
      background: var(--nx-line);
    }
    .rail span {
      display: block;
      height: 100%;
      transform-origin: left;
      background: linear-gradient(90deg, var(--nx-accent), var(--nx-cyan));
      box-shadow: 0 0 12px var(--nx-glow);
    }
    ol {
      position: relative;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 32px;
    }
    .node {
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 50%;
      background: var(--nx-bg);
      font-family: var(--nx-font-mono);
      font-size: 14px;
      color: var(--nx-accent-hi);
      box-shadow: 0 0 0 8px var(--nx-bg), 0 0 30px -6px var(--nx-glow);
    }
    h3 {
      margin-top: 28px;
      font-family: var(--nx-font-display);
      font-size: 22px;
      font-weight: 500;
      letter-spacing: -0.02em;
    }
    p {
      margin-top: 10px;
      font-size: 15px;
      color: var(--nx-muted);
    }
    .meta {
      display: inline-block;
      margin-top: 16px;
      padding: 4px 10px;
      border: 1px solid var(--nx-line);
      border-radius: 999px;
      font-family: var(--nx-font-mono);
      font-size: 11px;
      color: var(--nx-muted);
    }
    @media (max-width: 900px) {
      .rail {
        left: 23px;
        right: auto;
        top: 0;
        bottom: 0;
        width: 1px;
        height: auto;
      }
      .rail span {
        width: 100%;
        height: 100%;
        transform-origin: top;
      }
      ol {
        grid-template-columns: 1fr;
        gap: 44px;
      }
      li {
        padding-left: 72px;
        position: relative;
      }
      .node {
        position: absolute;
        left: 0;
        top: 0;
      }
      h3 {
        margin-top: 8px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowItWorksComponent {
  readonly steps: Step[] = [
    { title: 'Vous envoyez une demande', text: 'Deux minutes : vos coordonnées et le niveau qui vous intéresse.', meta: 'Formulaire en bas de page' },
    { title: 'Le formateur vous rappelle', text: 'Un échange pour vérifier que le niveau choisi correspond à votre expérience.', meta: 'Sous 24 h ouvrées' },
    { title: 'Vous réglez hors site', text: 'Virement ou paiement en agence : aucune carte bancaire n’est demandée en ligne.', meta: 'Hors plateforme' },
    { title: 'Votre accès est ouvert', text: 'Vous recevez vos identifiants et commencez la première leçon le jour même.', meta: '6 mois ou 1 an' },
  ];
}
