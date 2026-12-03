import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { apiErrorMessage, readApiError } from '../../../core/services/api-error.util';
import { ToastService } from '../../../core/services/toast.service';
import { AuthStore } from '../../../core/stores/auth.store';
import { CourseStore } from '../../../core/stores/course.store';
import { ChangePasswordFormComponent } from '../../../shared/components/change-password-form/change-password-form.component';
import { ProgressBarComponent } from '../../../shared/components/progress-bar/progress-bar.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';
import { daysUntil } from '../../../shared/utils/date.util';
import { PHONE_ERROR_MESSAGE, normalizePhone, phoneValidator } from '../../../shared/validators/phone.validator';

/** Champs modifiables par l'apprenant (l'e-mail, le rôle et le niveau restent gérés par l'administrateur). */
type ProfileField = 'firstName' | 'lastName' | 'phone';

/**
 * Page « Mon profil » de l'apprenant (F02 du cahier des charges). Quatre blocs :
 * 1. Mes informations : lecture, puis mode « Modifier » (formulaire réactif → PATCH /auth/me) ;
 * 2. Mon accès : niveau acquis, dates de début et d'expiration, durée, statut, jours restants ;
 * 3. Ma progression : StatCard + ProgressBar à partir de CourseStore (GET /courses + GET /progress) ;
 * 4. Sécurité : formulaire partagé de changement de mot de passe.
 * Données : AuthStore (utilisateur + inscription, rafraîchis par GET /auth/me) et CourseStore.
 */
@Component({
  selector: 'app-profile-page',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    LevelLabelPipe,
    StatusBadgeComponent,
    StatCardComponent,
    ProgressBarComponent,
    ChangePasswordFormComponent,
  ],
  templateUrl: './profile-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  protected readonly authStore = inject(AuthStore);
  protected readonly courseStore = inject(CourseStore);

  protected readonly phoneErrorMessage = PHONE_ERROR_MESSAGE;

  // --- Blocs 1 et 2 : rafraîchissement du profil (GET /auth/me) ---
  protected readonly meLoading = signal(false);
  protected readonly meError = signal<string | null>(null);

  // --- Bloc 1 : mode modification ---
  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  /** Mêmes règles que le backend (updateMeSchema) : prénom et nom obligatoires (50 max), téléphone +216 / +33. */
  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    phone: ['', [Validators.required, phoneValidator]],
  });

  ngOnInit(): void {
    this.loadMe();
    this.courseStore.loadCatalog();
  }

  /** GET /auth/me : l'inscription peut avoir été modifiée par l'administrateur depuis la connexion. */
  protected loadMe(): void {
    this.meLoading.set(true);
    this.meError.set(null);
    this.authStore.loadMe().subscribe({
      next: () => this.meLoading.set(false),
      error: (err) => {
        this.meError.set(apiErrorMessage(err, 'Impossible de charger votre profil.'));
        this.meLoading.set(false);
      },
    });
  }

  protected reloadProgress(): void {
    this.courseStore.loadCatalog();
  }

  // ---------- Bloc 1 : Mes informations ----------

  /** Passe en mode modification, le formulaire étant pré-rempli avec les valeurs actuelles. */
  protected startEdit(): void {
    const user = this.authStore.user();
    if (!user) return;
    this.form.reset({ firstName: user.firstName, lastName: user.lastName, phone: user.phone });
    this.saveError.set(null);
    this.editing.set(true);
  }

  protected cancelEdit(): void {
    this.editing.set(false);
    this.saveError.set(null);
  }

  /** PATCH /auth/me ; AuthStore met à jour l'utilisateur → le nom de la barre latérale change aussitôt. */
  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { firstName, lastName, phone } = this.form.getRawValue();
    this.saving.set(true);
    this.saveError.set(null);

    this.authStore
      .updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), phone: normalizePhone(phone) })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editing.set(false);
          this.toast.success('Vos informations ont été mises à jour.');
        },
        error: (err) => {
          this.showApiErrors(err);
          this.saving.set(false);
        },
      });
  }

  /** 400 de l'API : message sous le champ concerné (erreur « server »), sinon message général. */
  private showApiErrors(err: unknown): void {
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
      this.saveError.set(apiErrorMessage(err, 'Vos informations n’ont pas pu être enregistrées.'));
    }
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  protected showError(field: ProfileField): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  // ---------- Bloc 2 : Mon accès ----------

  /** Informations d'accès calculées à partir de l'inscription (null : administrateur ou sans inscription). */
  protected readonly access = computed(() => {
    const enrollment = this.authStore.enrollment();
    if (!enrollment) return null;
    const days = daysUntil(enrollment.endDate);
    const expired = enrollment.isExpired || days <= 0;
    return {
      level: enrollment.level,
      startDate: enrollment.startDate,
      endDate: enrollment.endDate,
      durationLabel: enrollment.durationMonths === 12 ? '1 an' : '6 mois',
      expired,
      status: expired ? ('expired' as const) : ('active' as const),
      daysLeft: Math.max(0, days),
      daysSinceExpiry: Math.max(0, -days),
    };
  });

  // ---------- Bloc 3 : Ma progression ----------

  /** Formations accessibles (non verrouillées), avec leur progression. */
  protected readonly accessibleCourses = computed(() =>
    this.courseStore.catalog().filter((item) => item.status !== 'locked'),
  );

  protected readonly completedCourses = computed(
    () => this.accessibleCourses().filter((item) => item.status === 'completed').length,
  );

  // ---------- Bloc 4 : Sécurité ----------

  /** Le formulaire partagé a déjà vidé ses champs ; la page affiche la confirmation. */
  protected onPasswordChanged(): void {
    this.toast.success('Votre mot de passe a été modifié.');
  }
}
