import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Raisons envoyées par levelGuard dans ?reason=… */
type LockReason = 'expired' | 'none' | 'level';

// Page affichée par levelGuard quand le contenu demandé n'est pas accessible.
@Component({
  selector: 'app-access-locked-page',
  imports: [RouterLink],
  template: `
    <p class="eyebrow">Accès verrouillé</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Contenu <em class="title-em">non disponible</em></h1>
    <p class="mt-4 max-w-xl rounded-md border border-warning-border bg-warning-bg px-4 py-3 text-warning" role="alert">
      @switch (reason) {
        @case ('expired') {
          Votre inscription a expiré. Contactez-nous pour la renouveler et retrouver vos formations.
        }
        @case ('level') {
          Cette formation appartient à un niveau supérieur au vôtre.
        }
        @default {
          Aucune inscription active n'est associée à votre compte.
        }
      }
    </p>
    <a routerLink="/tableau-de-bord" class="btn-secondary mt-6">Retour au tableau de bord</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessLockedPageComponent {
  /** Paramètre de requête ?reason=… (withComponentInputBinding lie aussi les query params). */
  @Input() reason?: LockReason;
}
