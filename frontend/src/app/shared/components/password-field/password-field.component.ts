import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

/**
 * Champ « mot de passe » avec bouton œil pour afficher / masquer la saisie.
 * Composant PRÉSENTATIONNEL réutilisable : il reçoit le FormControl du formulaire parent
 * (@Input control) et prévient le parent quand la visibilité change (@Output visibilityChange).
 * La validation et les messages d'erreur restent dans la page parente (elle connaît ses règles).
 *
 * Utilisé par : page de connexion (1 fois), formulaire partagé de changement de mot de passe (3 fois).
 */
@Component({
  selector: 'app-password-field',
  imports: [ReactiveFormsModule],
  template: `
    <label [for]="inputId" class="form-label">{{ label }}</label>
    <div class="relative">
      <input
        [id]="inputId"
        [type]="visible() ? 'text' : 'password'"
        class="form-input pr-14"
        [formControl]="control"
        [attr.autocomplete]="autocomplete"
        [attr.placeholder]="placeholder || null"
        [attr.aria-invalid]="invalid"
        [attr.aria-describedby]="describedBy || null"
      />
      <button
        type="button"
        class="absolute inset-y-0 right-0 flex w-touch items-center justify-center rounded-r-md text-text-muted transition-colors duration-fast hover:text-text"
        [attr.aria-label]="visible() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
        [attr.aria-pressed]="visible()"
        (click)="toggle()"
      >
        @if (visible()) {
          <!-- Œil barré : la saisie est visible, un clic la masque -->
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.8 9.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7a13 13 0 0 1-2.7 3.9M6.6 6.6C4.5 8 3.1 10.1 2.5 12c1 2.5 4.5 7 9.5 7 1.8 0 3.4-.6 4.8-1.4" />
          </svg>
        } @else {
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M2.5 12C3.5 9.5 7 5 12 5s8.5 4.5 9.5 7c-1 2.5-4.5 7-9.5 7s-8.5-4.5-9.5-7Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        }
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordFieldComponent {
  /** Contrôle du formulaire réactif parent (obligatoire). */
  @Input({ required: true }) control!: FormControl<string>;
  /** id de l'<input>, relié au <label for>. Doit être unique dans la page. */
  @Input({ required: true }) inputId!: string;
  @Input() label = 'Mot de passe';
  /** « current-password » (connexion) ou « new-password » (création) : aide les gestionnaires de mots de passe. */
  @Input() autocomplete: 'current-password' | 'new-password' = 'current-password';
  @Input() placeholder = '';
  /** Le parent indique si le champ est en erreur (pour aria-invalid). */
  @Input() invalid = false;
  /** id du message d'erreur / d'aide affiché par le parent (aria-describedby). */
  @Input() describedBy = '';

  /** Émis à chaque clic sur l'œil : true = mot de passe affiché en clair. */
  @Output() visibilityChange = new EventEmitter<boolean>();

  /** État local au composant : affiché en clair ou masqué. */
  protected readonly visible = signal(false);

  protected toggle(): void {
    this.visible.update((value) => !value);
    this.visibilityChange.emit(this.visible());
  }
}
