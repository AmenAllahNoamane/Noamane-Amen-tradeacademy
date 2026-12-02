import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

// Création (/admin/users/new) ET modification (/admin/users/:id/edit) d'un apprenant :
// une seule page, le mode dépend de la présence de l'id.
// TODO : formulaire réactif (phoneValidator, uniqueEmailValidator avec excludeId = id).
@Component({
  selector: 'app-user-form-page',
  template: `
    <p class="eyebrow">Administration · Apprenants</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">
      {{ id ? "Modifier l'apprenant" : 'Nouvel apprenant' }}
    </h1>
    @if (id) {
      <p class="mt-3 font-mono text-caption text-text-muted">Identifiant : {{ id }}</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormPageComponent {
  /** Paramètre :id (absent en création), lié par withComponentInputBinding(). */
  @Input() id?: string;
}
