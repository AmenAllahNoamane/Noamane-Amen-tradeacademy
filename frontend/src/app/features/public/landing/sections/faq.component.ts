import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

interface Question {
  question: string;
  answer: string;
}

/**
 * FAQ en accordéon : une seule réponse ouverte à la fois (signal openIndex).
 * L'ouverture anime la hauteur en CSS avec grid-template-rows 0fr → 1fr (pas besoin de mesurer en JS).
 */
@Component({
  selector: 'app-faq',
  template: `
    <section id="faq" class="nx-section" aria-labelledby="faq-title">
      <div class="nx-glow nx-glow--left" aria-hidden="true"></div>
      <div class="nx-container layout">
        <div class="intro">
          <p class="nx-eyebrow" data-reveal>FAQ</p>
          <h2 id="faq-title" class="nx-h2" data-split>Vos questions, <em>nos réponses.</em></h2>
          <p class="nx-lead" data-reveal>
            Une autre question ? Écrivez-nous dans le formulaire de demande, nous vous répondons sous 24 h ouvrées.
          </p>
        </div>

        <ul class="list" data-stagger>
          @for (item of questions; track item.question; let i = $index) {
            <li class="item" [class.open]="openIndex() === i">
              <h3>
                <button
                  type="button"
                  [id]="'faq-q-' + i"
                  [attr.aria-expanded]="openIndex() === i"
                  [attr.aria-controls]="'faq-a-' + i"
                  (click)="toggle(i)"
                >
                  {{ item.question }}
                  <span class="icon" aria-hidden="true"></span>
                </button>
              </h3>
              <div class="answer" [id]="'faq-a-' + i" role="region" [attr.aria-labelledby]="'faq-q-' + i">
                <div><p>{{ item.answer }}</p></div>
              </div>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: 5fr 7fr;
      gap: 64px;
    }
    .intro {
      position: sticky;
      top: 120px;
      align-self: start;
    }
    .item {
      border-bottom: 1px solid var(--nx-line);
    }
    .item:first-child {
      border-top: 1px solid var(--nx-line);
    }
    button {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      width: 100%;
      min-height: 76px;
      padding: 20px 0;
      text-align: left;
      font-family: var(--nx-font-display);
      font-size: 20px;
      font-weight: 500;
      letter-spacing: -0.01em;
      transition: color 0.2s;
    }
    button:hover,
    .open button {
      color: var(--nx-accent-hi);
    }
    .icon {
      position: relative;
      flex: none;
      width: 32px;
      height: 32px;
      border: 1px solid var(--nx-line-strong);
      border-radius: 50%;
      transition: transform 0.5s var(--nx-ease), background-color 0.3s;
    }
    .icon::before,
    .icon::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 50%;
      width: 12px;
      height: 1.5px;
      margin: -0.75px 0 0 -6px;
      background: currentColor;
    }
    .icon::after {
      transform: rotate(90deg);
    }
    .open .icon {
      transform: rotate(45deg);
      background: var(--nx-accent-tint);
    }
    .answer {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 0.5s var(--nx-ease);
    }
    .open .answer {
      grid-template-rows: 1fr;
    }
    .answer > div {
      overflow: hidden;
    }
    .answer p {
      max-width: 62ch;
      padding-bottom: 24px;
      color: var(--nx-muted);
    }
    @media (max-width: 1100px) {
      .layout {
        grid-template-columns: 1fr;
        gap: 40px;
      }
      .intro {
        position: static;
      }
      button {
        font-size: 18px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqComponent {
  /** Index de la question ouverte (null = toutes fermées). La première est ouverte par défaut. */
  readonly openIndex = signal<number | null>(0);

  readonly questions: Question[] = [
    {
      question: 'Pourquoi n’y a-t-il pas de paiement en ligne ?',
      answer: 'Chaque inscription commence par un échange avec le formateur pour valider le niveau. Le règlement se fait ensuite hors site (virement ou agence) ; votre compte est créé dès réception.',
    },
    {
      question: 'Quel niveau choisir si je débute complètement ?',
      answer: 'Le niveau Débutant : il part de zéro. Si vous avez déjà des bases, le formateur vous orientera lors de l’appel.',
    },
    {
      question: 'Le niveau Avancé inclut-il les niveaux précédents ?',
      answer: 'Oui. Chaque niveau débloque aussi toutes les formations des niveaux inférieurs.',
    },
    {
      question: 'Combien de temps faut-il pour recevoir mes accès ?',
      answer: 'En général 24 à 48 h après le règlement. Vous recevez un e-mail avec un mot de passe provisoire à changer à la première connexion.',
    },
    {
      question: 'Que se passe-t-il à la fin de ma période d’accès ?',
      answer: 'Votre accès aux leçons est suspendu, mais votre progression est conservée. Il suffit de renouveler pour reprendre là où vous en étiez.',
    },
    {
      question: 'La formation garantit-elle des gains ?',
      answer: 'Non. Le trading comporte un risque de perte en capital. La formation vous apprend une méthode et la gestion du risque, pas à prédire le marché.',
    },
  ];

  toggle(index: number): void {
    this.openIndex.update((current) => (current === index ? null : index));
  }
}
