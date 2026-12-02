import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Profil de l'apprenant. TODO : informations du compte, inscription, lien de changement de mot de passe.
@Component({
  selector: 'app-profile-page',
  imports: [RouterLink],
  template: `
    <p class="eyebrow">Espace apprenant</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Mon profil</h1>
    <a routerLink="/changer-mot-de-passe" class="btn-secondary mt-6">Changer mon mot de passe</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePageComponent {}
