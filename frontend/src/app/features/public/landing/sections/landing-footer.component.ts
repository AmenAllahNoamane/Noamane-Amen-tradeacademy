import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MagneticDirective } from '../../../../shared/directives/magnetic.directive';
import { scrollToSection } from '../scroll-to-section';

/** Appel à l'action final, avertissement sur les risques (obligatoire) et pied de page. */
@Component({
  selector: 'app-landing-footer',
  imports: [RouterLink, MagneticDirective],
  template: `
    <section class="final" aria-labelledby="final-title">
      <div class="nx-container">
        <p class="nx-eyebrow" data-reveal>Prochaine étape</p>
        <h2 id="final-title" class="nx-h2 title" data-split>Votre méthode commence <em>par une demande.</em></h2>
        <div class="ctas" data-reveal>
          <a href="#demande" class="nx-btn nx-btn--primary" appMagnetic (click)="go('demande', $event)">
            Demander une inscription <span class="nx-arrow" aria-hidden="true">→</span>
          </a>
          <a href="#tarifs" class="nx-btn nx-btn--ghost" (click)="go('tarifs', $event)">Revoir les offres</a>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="nx-container">
        <aside class="risk" aria-labelledby="risk-title" data-reveal>
          <span class="warn" aria-hidden="true">!</span>
          <div>
            <h2 id="risk-title">Le trading comporte des risques de perte en capital.</h2>
            <p>
              Les performances passées ne préjugent pas des performances futures. Les formations TradeAcademy sont
              pédagogiques et ne constituent pas un conseil en investissement. N'investissez que ce que vous pouvez vous
              permettre de perdre.
            </p>
          </div>
        </aside>

        <div class="cols">
          <div class="brand">
            <strong>TradeAcademy</strong>
            <p>Formation au trading en trois niveaux, par Karim Haddad. Tunis, Tunisie.</p>
          </div>
          <nav aria-label="Formation">
            <h3>Formation</h3>
            <a href="#parcours" (click)="go('parcours', $event)">Parcours</a>
            <a href="#tarifs" (click)="go('tarifs', $event)">Tarifs</a>
            <a href="#faq" (click)="go('faq', $event)">FAQ</a>
          </nav>
          <nav aria-label="Espace">
            <h3>Espace</h3>
            <a routerLink="/connexion">Connexion apprenant</a>
            <a href="#demande" (click)="go('demande', $event)">Demande d'inscription</a>
          </nav>
          <div>
            <h3>Contact</h3>
            <p>contact&#64;tradeacademy.tn</p>
            <p>+216 71 000 000</p>
          </div>
        </div>

        <div class="bottom">
          <span>© {{ year }} TradeAcademy. Tous droits réservés.</span>
          <span class="mono">Aucun paiement en ligne · Aucun conseil en investissement</span>
        </div>
      </div>
    </footer>
  `,
  styles: `
    .final {
      position: relative;
      padding-block: clamp(96px, 12vw, 180px);
      text-align: center;
      overflow: hidden;
    }
    .final::before {
      content: '';
      position: absolute;
      left: 50%;
      bottom: -40%;
      width: 1100px;
      height: 700px;
      translate: -50% 0;
      pointer-events: none;
      background: radial-gradient(closest-side, rgba(139, 156, 255, 0.28), rgba(111, 227, 255, 0.06) 60%, transparent);
    }
    .final .nx-container {
      position: relative;
      display: grid;
      justify-items: center;
    }
    .title {
      max-width: 18ch;
      font-size: clamp(2.6rem, 6.4vw, 6rem);
    }
    .ctas {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 14px;
      margin-top: 44px;
    }
    .footer {
      padding: 0 0 40px;
      border-top: 1px solid var(--nx-line);
    }
    .risk {
      display: flex;
      gap: 20px;
      margin: 56px 0;
      padding: 24px 28px;
      border: 1px solid rgba(255, 196, 120, 0.35);
      border-radius: 16px;
      background: rgba(255, 196, 120, 0.06);
    }
    .warn {
      display: grid;
      place-items: center;
      flex: none;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(255, 196, 120, 0.16);
      color: #ffc478;
      font-weight: 700;
    }
    .risk h2 {
      font-size: 16px;
      font-weight: 600;
      color: #ffd9a3;
    }
    .risk p {
      margin-top: 6px;
      font-size: 14px;
      color: var(--nx-muted);
    }
    .cols {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr;
      gap: 40px;
    }
    .brand strong {
      font-family: var(--nx-font-display);
      font-size: 22px;
      font-weight: 600;
    }
    .cols p,
    .cols a {
      display: block;
      margin-top: 10px;
      font-size: 14px;
      color: var(--nx-muted);
    }
    .cols a:hover {
      color: var(--nx-text);
    }
    h3 {
      font-family: var(--nx-font-mono);
      font-size: 11px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--nx-faint);
    }
    .bottom {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
      margin-top: 56px;
      padding-top: 24px;
      border-top: 1px solid var(--nx-line);
      font-size: 13px;
      color: var(--nx-faint);
    }
    .mono {
      font-family: var(--nx-font-mono);
      font-size: 11px;
    }
    @media (max-width: 900px) {
      .cols {
        grid-template-columns: 1fr 1fr;
      }
      .brand {
        grid-column: 1 / -1;
      }
      .risk {
        flex-direction: column;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingFooterComponent {
  readonly year = new Date().getFullYear();

  go(id: string, event: Event): void {
    scrollToSection(id, event);
  }
}
