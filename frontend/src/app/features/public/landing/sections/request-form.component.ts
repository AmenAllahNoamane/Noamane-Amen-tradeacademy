import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { ContactRequestInput, Level, LevelNumber } from '../../../../core/models';
import { apiErrorMessage } from '../../../../core/services/api-error.util';
import { ContactRequestService } from '../../../../core/services/contact-request.service';
import { ToastService } from '../../../../core/services/toast.service';
import { MagneticDirective } from '../../../../shared/directives/magnetic.directive';
import { LevelLabelPipe } from '../../../../shared/pipes/level-label.pipe';
import { PHONE_ERROR_MESSAGE, normalizePhone, phoneValidator } from '../../../../shared/validators/phone.validator';

/**
 * Formulaire de demande d'inscription (F08) → POST /contact-requests.
 * Formulaire réactif + validateur personnalisé phoneValidator (même règle que le backend).
 * États : saisie, envoi en cours (bouton désactivé), succès (message + toast), erreur API.
 */
@Component({
  selector: 'app-request-form',
  imports: [ReactiveFormsModule, LevelLabelPipe, MagneticDirective],
  templateUrl: './request-form.component.html',
  styleUrl: './request-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly contactService = inject(ContactRequestService);
  private readonly toast = inject(ToastService);

  readonly levelNumbers: LevelNumber[] = [1, 2, 3];
  readonly phoneError = PHONE_ERROR_MESSAGE;
  readonly messageMax = 1000;

  /** Niveaux de GET /levels : servent à afficher les titres choisis par l'admin. */
  @Input() levels: Level[] = [];

  /** Niveau choisi depuis une carte de tarif : on le coche dans le formulaire. */
  @Input() set preselectedLevel(level: LevelNumber | null) {
    if (level) this.form.controls.desiredLevel.setValue(level);
  }

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, phoneValidator]],
    desiredLevel: [1 as LevelNumber, Validators.required],
    message: ['', Validators.maxLength(1000)],
    website: [''], // pot de miel anti-robot : champ caché, laissé vide par un humain
  });

  readonly submitting = signal(false);
  readonly sent = signal(false);
  readonly serverError = signal<string | null>(null);

  titleOf(number: LevelNumber): string {
    return this.levels.find((level) => level.number === number)?.title ?? '';
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // affiche toutes les erreurs d'un coup
      return;
    }
    const value = this.form.getRawValue();
    const payload: ContactRequestInput = {
      fullName: value.fullName.trim(),
      email: value.email.trim(),
      phone: normalizePhone(value.phone),
      desiredLevel: value.desiredLevel,
      message: value.message.trim(),
      website: value.website,
    };

    this.submitting.set(true);
    this.serverError.set(null);
    this.contactService
      .create(payload)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.sent.set(true);
          this.toast.success('Demande envoyée : le formateur vous recontacte sous 24 h ouvrées.');
        },
        error: (error) => this.serverError.set(apiErrorMessage(error, 'Votre demande n’a pas pu être envoyée.')),
      });
  }

  /** Revient au formulaire vide pour une nouvelle demande. */
  reset(): void {
    this.form.reset();
    this.sent.set(false);
  }
}
