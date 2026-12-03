import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, of, switchMap, tap } from 'rxjs';

import {
  ContactRequest,
  DurationMonths,
  Enrollment,
  EnrollmentUpdate,
  LevelNumber,
  StudentCreatedResponse,
  UserDetail,
} from '../../../core/models';
import { apiErrorMessage, readApiError } from '../../../core/services/api-error.util';
import { ContactRequestService } from '../../../core/services/contact-request.service';
import { EnrollmentService } from '../../../core/services/enrollment.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserService } from '../../../core/services/user.service';
import { RequestCountsStore } from '../../../core/stores/request-counts.store';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LEVEL_LABELS } from '../../../shared/pipes/level-label.pipe';
import { PHONE_ERROR_MESSAGE, normalizePhone, phoneValidator } from '../../../shared/validators/phone.validator';
import { uniqueEmailValidator } from '../../../shared/validators/unique-email.validator';

/** Champs du formulaire (sert à typer showError et le report des erreurs de l'API). */
type Field = 'firstName' | 'lastName' | 'email' | 'phone' | 'level' | 'durationMonths' | 'startDate';

/** Date du jour (heure locale) au format AAAA-MM-JJ, la valeur attendue par un <input type="date">. */
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0'); // getMonth() commence à 0
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * « Ali Ben Salah » → { firstName: 'Ali', lastName: 'Ben Salah' } : MÊME règle que le backend
 * (splitFullName) — premier mot = prénom, le reste = nom ; un seul mot sert de prénom et de nom.
 */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const words = fullName.trim().split(/\s+/);
  return { firstName: words[0], lastName: words.slice(1).join(' ') || words[0] };
}

/**
 * Création (/admin/users/new) ET modification (/admin/users/:id/edit) d'un apprenant : une seule page,
 * le mode dépend de la présence du paramètre de route :id (lié par withComponentInputBinding()).
 *
 * - Identité : prénom, nom, e-mail (validateur ASYNCHRONE uniqueEmailValidator), téléphone (phoneValidator).
 * - Accès : niveau attribué, durée (6 mois / 1 an) et date de début de l'inscription.
 * - Création : l'API génère un mot de passe temporaire, affiché UNE SEULE FOIS ici.
 * - Modification : PUT /users/:id (identité) puis, si l'accès a changé, PUT /users/:id/enrollment.
 * - Depuis une demande (/admin/users/new?fromRequest=<id>, issue #18) : formulaire pré-rempli avec la
 *   demande ; à l'envoi, la demande est marquée ACCEPTED si besoin, puis
 *   POST /contact-requests/:id/create-account crée le compte ET le relie à la demande.
 */
@Component({
  selector: 'app-user-form-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, StatusBadgeComponent],
  templateUrl: './user-form-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly userService = inject(UserService);
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly contactRequestService = inject(ContactRequestService);
  private readonly requestCounts = inject(RequestCountsStore);

  /** Paramètre :id (absent en création), lié par withComponentInputBinding(). */
  @Input() id?: string;
  /** Paramètre de requête ?fromRequest=<id> (création depuis une demande), lié lui aussi par withComponentInputBinding(). */
  @Input() fromRequest?: string;

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    email: [
      '',
      {
        validators: [Validators.required, Validators.email],
        // Validateur asynchrone : interroge GET /users/check-email. En modification, () => this.id
        // exclut l'apprenant lui-même (son e-mail actuel n'est pas « déjà utilisé »).
        asyncValidators: [uniqueEmailValidator(this.userService, () => this.id)],
      },
    ],
    phone: ['', [Validators.required, phoneValidator]],
    level: [1 as LevelNumber, Validators.required],
    durationMonths: [12 as DurationMonths, Validators.required],
    startDate: [today(), Validators.required],
  });

  protected readonly levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({
    value: Number(value) as LevelNumber,
    label: `Niveau ${value} · ${label}`,
  }));
  protected readonly durationOptions: { value: DurationMonths; label: string }[] = [
    { value: 6, label: '6 mois' },
    { value: 12, label: '1 an' },
  ];
  protected readonly phoneErrorMessage = PHONE_ERROR_MESSAGE;

  /** Chargement de l'apprenant (modification uniquement). */
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  /** Apprenant chargé (modification) : sert à l'en-tête et à comparer l'inscription. */
  protected readonly student = signal<UserDetail | null>(null);
  /** Demande d'inscription à l'origine du compte (mode « depuis une demande » uniquement). */
  protected readonly sourceRequest = signal<ContactRequest | null>(null);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  /** Réponse de création : contient le mot de passe temporaire à montrer une fois. */
  protected readonly created = signal<StudentCreatedResponse | null>(null);
  protected readonly copied = signal(false);

  get isEdit(): boolean {
    return !!this.id;
  }

  /** Création depuis une demande d'inscription (et pas une modification). */
  get isFromRequest(): boolean {
    return !this.id && !!this.fromRequest;
  }

  ngOnInit(): void {
    // Les @Input de route sont déjà renseignés ici (ils ne le sont pas encore dans le constructeur).
    this.load();
  }

  /** Chargement initial (et bouton « Réessayer ») : l'apprenant à modifier ou la demande source. */
  protected load(): void {
    if (this.id) {
      this.loadStudent(this.id);
    } else if (this.fromRequest) {
      this.loadRequest(this.fromRequest);
    }
  }

  /** GET /contact-requests/:id puis pré-remplissage : nom découpé, e-mail, téléphone, niveau souhaité. */
  private loadRequest(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.contactRequestService.getById(id).subscribe({
      next: (request) => {
        this.loading.set(false);
        // Mêmes règles que le backend (409), vérifiées ici pour un message clair dès l'ouverture.
        if (request.user) {
          this.loadError.set('Un compte a déjà été créé depuis cette demande.');
          return;
        }
        if (request.status === 'REJECTED') {
          this.loadError.set('Cette demande est refusée : rouvrez-la avant de créer le compte.');
          return;
        }
        this.sourceRequest.set(request);
        this.form.patchValue({
          ...splitFullName(request.fullName),
          email: request.email,
          phone: request.phone,
          level: request.desiredLevel,
        });
        // Touché d'office : si l'e-mail est déjà pris (uniqueEmailValidator), l'erreur s'affiche tout de suite.
        this.form.controls.email.markAsTouched();
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err, 'Impossible de charger la demande.'));
        this.loading.set(false);
      },
    });
  }

  private loadStudent(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.userService.getById(id).subscribe({
      next: (student) => {
        this.student.set(student);
        const enrollment = this.currentEnrollment();
        this.form.patchValue({
          firstName: student.firstName,
          lastName: student.lastName,
          email: student.email,
          phone: student.phone,
          ...(enrollment && {
            level: enrollment.level.number,
            durationMonths: enrollment.durationMonths,
            startDate: enrollment.startDate.slice(0, 10),
          }),
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err, "Impossible de charger l'apprenant."));
        this.loading.set(false);
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid || this.form.pending || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const value = this.form.getRawValue();
    const identity = {
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      email: value.email.trim().toLowerCase(),
      phone: normalizePhone(value.phone),
    };

    const source = this.sourceRequest();
    if (this.id) {
      this.saveChanges(this.id, identity);
    } else if (this.isFromRequest && source) {
      this.createFromRequest(source, identity);
    } else {
      this.userService
        .create({ ...identity, level: value.level, durationMonths: value.durationMonths, startDate: value.startDate })
        .subscribe({
          next: (response) => {
            this.created.set(response);
            this.submitting.set(false);
            this.toast.success('Compte apprenant créé.');
          },
          error: (err) => this.onSaveError(err),
        });
    }
  }

  /**
   * Création depuis une demande. L'API exige une demande ACCEPTED : si elle ne l'est pas encore,
   * on la passe d'abord à ACCEPTED (PATCH /status), PUIS (switchMap) on crée le compte.
   * E-mail et téléphone ne sont pas envoyés : le backend les reprend de la demande.
   */
  private createFromRequest(request: ContactRequest, identity: { firstName: string; lastName: string }): void {
    const { level, durationMonths, startDate } = this.form.getRawValue();
    const accept$: Observable<unknown> =
      request.status === 'ACCEPTED'
        ? of(null)
        : this.contactRequestService
            .updateStatus(request._id, 'ACCEPTED')
            .pipe(tap((updated) => this.sourceRequest.set(updated))); // si la création échoue, on ne ré-accepte pas

    accept$
      .pipe(
        switchMap(() =>
          this.contactRequestService.createAccount(request._id, {
            firstName: identity.firstName,
            lastName: identity.lastName,
            level,
            durationMonths,
            startDate,
          }),
        ),
      )
      .subscribe({
        next: (response) => {
          this.created.set(response);
          this.submitting.set(false);
          this.requestCounts.refresh(); // badge et onglets de la page Demandes
          this.toast.success('Compte apprenant créé depuis la demande.');
        },
        error: (err) => this.onSaveError(err),
      });
  }

  /** Modification : identité d'abord, puis l'inscription seulement si le niveau / la durée / la date ont changé. */
  private saveChanges(id: string, identity: { firstName: string; lastName: string; email: string; phone: string }): void {
    this.userService
      .update(id, identity)
      .pipe(switchMap(() => this.saveEnrollment(id)))
      .subscribe({
        next: () => {
          this.toast.success('Apprenant mis à jour.');
          this.router.navigate(['/admin/users']);
        },
        error: (err) => this.onSaveError(err),
      });
  }

  /**
   * Attribution du niveau / correction de l'accès :
   * - aucune inscription → POST /users/:id/enrollment/renew (crée la première) ;
   * - inscription modifiée → PUT /users/:id/enrollment avec les seuls champs changés ;
   * - rien n'a changé → aucun appel (of(null)).
   */
  private saveEnrollment(id: string): Observable<Enrollment | null> {
    const { level, durationMonths, startDate } = this.form.getRawValue();
    const current = this.currentEnrollment();
    if (!current) {
      return this.enrollmentService.renew(id, { level, durationMonths });
    }
    const changes: EnrollmentUpdate = {};
    if (level !== current.level.number) changes.level = level;
    if (durationMonths !== current.durationMonths) changes.durationMonths = durationMonths;
    if (startDate !== current.startDate.slice(0, 10)) changes.startDate = startDate;
    return Object.keys(changes).length > 0 ? this.enrollmentService.update(id, changes) : of(null);
  }

  /**
   * 400 / 409 de l'API : { message, details: { champ: message } } → message sous le champ concerné ;
   * sinon message général au-dessus du bouton.
   */
  private onSaveError(err: unknown): void {
    this.submitting.set(false);
    const details = readApiError(err)?.details ?? {};
    let fieldErrorShown = false;
    for (const [field, message] of Object.entries(details)) {
      const control = this.form.get(field);
      if (control) {
        control.setErrors({ ...(control.errors ?? {}), server: message });
        control.markAsTouched();
        fieldErrorShown = true;
      }
    }
    if (!fieldErrorShown) {
      this.errorMessage.set(apiErrorMessage(err, "L'enregistrement a échoué."));
    }
  }

  /** Inscription la plus récente (l'API trie l'historique de la plus récente à la plus ancienne). */
  protected currentEnrollment(): Enrollment | null {
    return this.student()?.enrollments[0] ?? null;
  }

  /** Copie le mot de passe temporaire dans le presse-papiers. */
  protected copyPassword(password: string): void {
    navigator.clipboard
      .writeText(password)
      .then(() => this.copied.set(true))
      .catch(() => this.toast.error('Copie impossible : sélectionnez le mot de passe à la main.'));
  }

  /** Après une création : formulaire vierge pour enchaîner un autre compte. */
  protected createAnother(): void {
    this.created.set(null);
    this.copied.set(false);
    this.form.reset(); // nonNullable : revient aux valeurs initiales…
    this.form.controls.startDate.setValue(today()); // …sauf la date, recalculée au jour même
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  protected showError(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** Message de l'erreur « server » renvoyée par l'API pour ce champ, s'il y en a une. */
  protected serverError(field: Field): string | null {
    return this.form.controls[field].errors?.['server'] ?? null;
  }
}
