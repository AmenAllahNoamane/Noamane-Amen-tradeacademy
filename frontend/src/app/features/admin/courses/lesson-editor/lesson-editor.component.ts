import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

import { LessonSummary, MediaKind, MediaToken } from '../../../../core/models';
import { apiErrorMessage, readApiError } from '../../../../core/services/api-error.util';
import { LessonService } from '../../../../core/services/lesson.service';
import { MEDIA_LIMITS, MediaService } from '../../../../core/services/media.service';
import { ToastService } from '../../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { FileUploadComponent } from '../../../../shared/components/file-upload/file-upload.component';
import { ProgressBarComponent } from '../../../../shared/components/progress-bar/progress-bar.component';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { DURATION_ERROR_MESSAGE, durationValidator, parseDuration } from '../../../../shared/validators/duration.validator';

/** Champs du formulaire de la leçon. */
type Field = 'title' | 'duration' | 'description';

/** Import en cours : type de fichier, nom et pourcentage envoyé. */
interface UploadProgress {
  kind: MediaKind;
  fileName: string;
  percent: number;
}

/** « videos/665f…-1733.mp4 » → « 665f…-1733.mp4 » (nom généré par le serveur). */
function fileName(path: string | null | undefined): string {
  return path ? path.split(/[\\/]/).pop() ?? path : '';
}

/**
 * Panneau d'édition d'une leçon (maquette « Admin · Formations », colonne de droite) :
 * titre, durée, résumé, vidéo MP4 (import avec progression), support PDF, aperçu, suppression.
 *
 * Composant « conteneur » de la fonctionnalité : il appelle LessonService (PUT) et MediaService
 * (import, retrait, jeton de lecture), puis prévient la page (@Output changed) qui recharge le sommaire.
 * La suppression de la leçon est demandée à la page (@Output deleteRequested), qui gère la confirmation.
 */
@Component({
  selector: 'app-lesson-editor',
  imports: [ReactiveFormsModule, DatePipe, NgTemplateOutlet, DurationPipe, ConfirmDialogComponent, FileUploadComponent, ProgressBarComponent],
  templateUrl: './lesson-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonEditorComponent implements OnChanges, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly lessonService = inject(LessonService);
  private readonly mediaService = inject(MediaService);
  private readonly toast = inject(ToastService);

  /** Leçon à modifier (résumé admin renvoyé par GET /courses/:id/modules : description, videoPath, pdfPath…). */
  @Input({ required: true }) lesson!: LessonSummary;
  /** Fil d'Ariane affiché au-dessus du titre : « N2 · Price action avancée · Module 3 · Cassures ». */
  @Input() breadcrumb = '';

  /** La leçon a changé côté serveur (enregistrement, import, retrait) : la page recharge le sommaire. */
  @Output() changed = new EventEmitter<void>();
  /** L'administrateur veut supprimer la leçon : la page ouvre la confirmation. */
  @Output() deleteRequested = new EventEmitter<LessonSummary>();

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    // Saisie « mm:ss » comme sur la maquette ; convertie en secondes (durationSeconds) à l'envoi.
    duration: ['', durationValidator],
    description: ['', Validators.maxLength(5000)],
  });

  protected readonly limits = MEDIA_LIMITS;
  protected readonly durationErrorMessage = DURATION_ERROR_MESSAGE;
  protected readonly fileName = fileName;

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  /** Heure du dernier enregistrement réussi (pied du panneau). */
  protected readonly lastSaved = signal<Date | null>(null);

  /** Import en cours (un seul à la fois), null sinon. */
  protected readonly upload = signal<UploadProgress | null>(null);
  private uploadSubscription?: Subscription;

  /** Fichier en attente de confirmation de retrait. */
  protected readonly pendingRemove = signal<MediaKind | null>(null);
  protected readonly removing = signal(false);

  /** Aperçu : URLs signées (jeton de 5 min) de la vidéo et du PDF. */
  protected readonly preview = signal<MediaToken | null>(null);
  protected readonly previewLoading = signal(false);

  /**
   * Appelé quand un @Input change. On ne réinitialise le formulaire QUE si on passe à une autre leçon :
   * après un import, la même leçon revient rechargée et la saisie en cours ne doit pas être perdue.
   */
  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['lesson'];
    if (!change) return;
    const previous = change.previousValue as LessonSummary | undefined;
    if (previous?._id === this.lesson._id) return;

    this.cancelUpload();
    this.preview.set(null);
    this.errorMessage.set(null);
    this.lastSaved.set(null);
    this.form.reset({
      title: this.lesson.title,
      duration: new DurationPipe().transform(this.lesson.durationSeconds, 'clock'),
      description: this.lesson.description ?? '',
    });
  }

  ngOnDestroy(): void {
    this.cancelUpload(); // quitter la page annule l'envoi en cours
  }

  // ---------------------------------------------------------------------------
  // Enregistrement : PUT /lessons/:id { title, description, durationSeconds }
  // ---------------------------------------------------------------------------
  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set(null);

    this.lessonService
      .update(this.lesson._id, {
        title: value.title.trim(),
        description: value.description.trim(),
        durationSeconds: parseDuration(value.duration) ?? 0, // le validateur garantit une valeur non nulle
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.lastSaved.set(new Date());
          this.form.markAsPristine();
          this.toast.success('Leçon enregistrée.');
          this.changed.emit();
        },
        error: (err) => this.onSaveError(err),
      });
  }

  /** Erreurs 400 de l'API : { details: { title: '…', durationSeconds: '…' } } → message sous le champ. */
  private onSaveError(err: unknown): void {
    this.saving.set(false);
    const details = readApiError(err)?.details ?? {};
    const fieldOf: Record<string, Field> = { title: 'title', description: 'description', durationSeconds: 'duration' };
    let shown = false;
    for (const [apiField, message] of Object.entries(details)) {
      const field = fieldOf[apiField];
      if (field) {
        this.form.controls[field].setErrors({ server: message });
        this.form.controls[field].markAsTouched();
        shown = true;
      }
    }
    if (!shown) {
      this.errorMessage.set(apiErrorMessage(err, "L'enregistrement a échoué."));
    }
  }

  // ---------------------------------------------------------------------------
  // Fichiers : import avec progression, retrait
  // ---------------------------------------------------------------------------
  /** Vérifications rapides côté navigateur (le serveur revérifie type MIME, octets réels et taille). */
  protected startUpload(kind: MediaKind, file: File): void {
    const limit = this.limits[kind];
    if (file.type !== limit.mimeType) {
      this.toast.error(`Type de fichier refusé : un fichier ${limit.label} est attendu.`);
      return;
    }
    if (file.size > limit.maxSizeMb * 1024 * 1024) {
      this.toast.error(`Fichier trop volumineux : ${limit.maxSizeMb} Mo maximum.`);
      return;
    }

    this.upload.set({ kind, fileName: file.name, percent: 0 });
    this.uploadSubscription = this.mediaService.upload(this.lesson._id, kind, file).subscribe({
      next: (event) => {
        if (event.type === 'progress') {
          this.upload.set({ kind, fileName: file.name, percent: event.percent });
        } else {
          this.upload.set(null);
          this.preview.set(null); // l'ancien aperçu pointe peut-être sur le fichier remplacé
          this.toast.success(kind === 'video' ? 'Vidéo importée.' : 'Support PDF importé.');
          this.changed.emit();
        }
      },
      error: (err) => {
        this.upload.set(null);
        this.toast.error(apiErrorMessage(err, "L'import du fichier a échoué."));
      },
    });
  }

  /** Annule l'envoi : se désabonner interrompt la requête HTTP. */
  protected cancelUpload(): void {
    this.uploadSubscription?.unsubscribe();
    this.uploadSubscription = undefined;
    this.upload.set(null);
  }

  /** DELETE /lessons/:id/video ou /pdf, après confirmation. */
  protected confirmRemove(): void {
    const kind = this.pendingRemove();
    if (!kind || this.removing()) return;
    this.removing.set(true);
    this.mediaService.remove(this.lesson._id, kind).subscribe({
      next: () => {
        this.removing.set(false);
        this.pendingRemove.set(null);
        this.preview.set(null);
        this.toast.success(kind === 'video' ? 'Vidéo retirée.' : 'Support PDF retiré.');
        this.changed.emit();
      },
      error: (err) => {
        this.removing.set(false);
        this.pendingRemove.set(null);
        this.toast.error(apiErrorMessage(err, "Le fichier n'a pas pu être retiré."));
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Aperçu : la balise <video> n'envoie pas l'en-tête Authorization →
  // GET /lessons/:id/media-token, puis src = /api/media/:id/stream?token=…
  // ---------------------------------------------------------------------------
  protected openPreview(): void {
    this.previewLoading.set(true);
    this.mediaService.getToken(this.lesson._id).subscribe({
      next: (token) => {
        this.preview.set(token);
        this.previewLoading.set(false);
      },
      error: (err) => {
        this.previewLoading.set(false);
        this.toast.error(apiErrorMessage(err, "Impossible d'ouvrir l'aperçu."));
      },
    });
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  protected showError(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** Message de l'erreur « server » renvoyée par l'API pour ce champ. */
  protected serverError(field: Field): string | null {
    return this.form.controls[field].errors?.['server'] ?? null;
  }
}
