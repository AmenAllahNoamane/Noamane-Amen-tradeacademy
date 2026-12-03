import { ChangeDetectionStrategy, Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { Course, LessonSummary, LevelNumber, ModuleWithLessons } from '../../../core/models';
import { apiErrorMessage, readApiError } from '../../../core/services/api-error.util';
import { CourseService } from '../../../core/services/course.service';
import { LessonService } from '../../../core/services/lesson.service';
import { ModuleService } from '../../../core/services/module.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LEVEL_LABELS } from '../../../shared/pipes/level-label.pipe';
import { LessonEditorComponent } from './lesson-editor/lesson-editor.component';
import { LessonMove, ModuleBlockComponent } from './module-block/module-block.component';
import { moveItem } from './move-item';

/** Champs du formulaire de la formation. */
type Field = 'title' | 'level' | 'description';

/** Élément en attente de confirmation de suppression. */
interface PendingDelete {
  kind: 'course' | 'module' | 'lesson';
  id: string;
  title: string;
}

/**
 * Création (/admin/courses/new) et modification (/admin/courses/:id/edit) d'une formation (F06, F07).
 * - Informations : titre, niveau, description, publication (formulaire réactif).
 * - En modification : sommaire des modules et leçons (CRUD + ordre par boutons monter / descendre)
 *   et panneau d'édition de la leçon sélectionnée (fichiers, aperçu) — maquette « Admin · Formations ».
 * Le sommaire vient d'UNE requête : GET /courses/:id/modules (formation + modules + leçons).
 * Après chaque modification, on le recharge « en silence » (sans squelette) pour rester à jour.
 */
@Component({
  selector: 'app-course-form-page',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialogComponent, StatusBadgeComponent, ModuleBlockComponent, LessonEditorComponent],
  templateUrl: './course-form-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseFormPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly courseService = inject(CourseService);
  private readonly moduleService = inject(ModuleService);
  private readonly lessonService = inject(LessonService);

  /** Paramètre :id (absent en création), lié par withComponentInputBinding(). */
  @Input() id?: string;

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    level: [1 as LevelNumber, Validators.required],
    description: ['', Validators.maxLength(2000)],
    isPublished: [false],
  });

  protected readonly levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({
    value: Number(value) as LevelNumber,
    label: `Niveau ${value} · ${label}`,
  }));

  // --- Chargement (modification) ---
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly course = signal<Course | null>(null);
  protected readonly modules = signal<ModuleWithLessons[]>([]);

  // --- Enregistrement de la formation ---
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  // --- Sommaire ---
  /** Une requête sur le sommaire est en cours (ajout, ordre…) : actions désactivées. */
  protected readonly busy = signal(false);
  protected readonly newModuleTitle = signal('');
  protected readonly selectedLessonId = signal<string | null>(null);

  /** Leçon sélectionnée + son module et sa position (null si aucune ou si elle a été supprimée). */
  protected readonly selected = computed(() => {
    const id = this.selectedLessonId();
    const modules = this.modules();
    for (const [position, module] of modules.entries()) {
      const lesson = module.lessons.find((item) => item._id === id);
      if (lesson) return { lesson, module, position };
    }
    return null;
  });

  /** Fil d'Ariane du panneau : « N2 · Price action avancée · Module 3 · Cassures ». */
  protected readonly breadcrumb = computed(() => {
    const selected = this.selected();
    const course = this.course();
    if (!selected || !course) return '';
    return `N${course.level.number} · ${course.title} · Module ${selected.position + 1} · ${selected.module.title}`;
  });

  protected readonly lessonCount = computed(() => this.modules().reduce((sum, module) => sum + module.lessons.length, 0));

  // --- Suppression (formation, module ou leçon) ---
  protected readonly pendingDelete = signal<PendingDelete | null>(null);
  protected readonly deleting = signal(false);
  protected readonly deleteTitle = computed(() => {
    const kind = this.pendingDelete()?.kind;
    return kind === 'course' ? 'Supprimer cette formation ?' : kind === 'module' ? 'Supprimer ce module ?' : 'Supprimer cette leçon ?';
  });
  protected readonly deleteMessage = computed(() => {
    const pending = this.pendingDelete();
    if (!pending) return '';
    const messages = {
      course: 'Une formation qui contient encore des modules ne peut pas être supprimée : supprimez-les ou masquez la formation.',
      module: 'Un module qui contient encore des leçons ne peut pas être supprimé : supprimez-les d’abord.',
      lesson: 'La vidéo, le support PDF et la progression des apprenants sur cette leçon seront supprimés.',
    };
    return `« ${pending.title} » sera supprimé(e) définitivement. ${messages[pending.kind]}`;
  });

  get isEdit(): boolean {
    return !!this.id;
  }

  ngOnInit(): void {
    if (this.id) {
      this.load();
    }
  }

  /** Chargement initial (et « Réessayer ») : GET /courses/:id/modules. */
  protected load(): void {
    if (!this.id) return;
    this.loading.set(true);
    this.loadError.set(null);
    this.refresh(() => {
      const course = this.course();
      if (course) {
        this.form.reset({
          title: course.title,
          level: course.level.number,
          description: course.description,
          isPublished: course.isPublished,
        });
      }
    });
  }

  /**
   * Recharge formation + sommaire SANS vider l'écran (pas de squelette) : appelé après chaque modification.
   * `then` : action facultative à exécuter une fois les données reçues.
   */
  private refresh(then?: () => void): void {
    if (!this.id) return;
    this.moduleService.getByCourse(this.id).subscribe({
      next: ({ course, modules }) => {
        this.course.set(course);
        this.modules.set(modules);
        this.loading.set(false);
        this.busy.set(false);
        then?.();
      },
      error: (err) => {
        this.busy.set(false);
        if (this.loading()) {
          this.loadError.set(apiErrorMessage(err, 'Impossible de charger la formation.'));
          this.loading.set(false);
        } else {
          this.toast.error(apiErrorMessage(err, 'Impossible de recharger le sommaire.'));
        }
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Formation : POST /courses ou PUT /courses/:id
  // ---------------------------------------------------------------------------
  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);
    const value = this.form.getRawValue();
    const data = { ...value, title: value.title.trim(), description: value.description.trim() };

    const request: Observable<Course> = this.id ? this.courseService.update(this.id, data) : this.courseService.create(data);
    request.subscribe({
      next: (course) => {
        this.submitting.set(false);
        if (this.id) {
          this.course.set(course);
          this.form.markAsPristine();
          this.toast.success('Formation enregistrée.');
        } else {
          // Création : on passe à la page de modification pour ajouter les modules et leçons.
          this.toast.success('Formation créée. Ajoutez maintenant ses modules.');
          this.router.navigate(['/admin/courses', course._id, 'edit'], { replaceUrl: true });
        }
      },
      error: (err) => this.onSaveError(err),
    });
  }

  /** 400 de l'API : { details: { champ: message } } → message sous le champ ; sinon message général. */
  private onSaveError(err: unknown): void {
    this.submitting.set(false);
    const details = readApiError(err)?.details ?? {};
    let shown = false;
    for (const [field, message] of Object.entries(details)) {
      const control = this.form.get(field);
      if (control) {
        control.setErrors({ server: message });
        control.markAsTouched();
        shown = true;
      }
    }
    if (!shown) {
      this.errorMessage.set(apiErrorMessage(err, "L'enregistrement a échoué."));
    }
  }

  // ---------------------------------------------------------------------------
  // Modules : POST /courses/:id/modules, PUT /modules/:id, PUT /courses/:id/modules/order
  // ---------------------------------------------------------------------------
  protected addModule(event: Event): void {
    event.preventDefault();
    const title = this.newModuleTitle().trim();
    if (!this.id || !title || this.busy()) return;
    this.run(this.moduleService.create(this.id, { title }), 'Module ajouté.', () => this.newModuleTitle.set(''));
  }

  protected renameModule(module: ModuleWithLessons, title: string): void {
    this.run(this.moduleService.update(module._id, title), 'Module renommé.');
  }

  /**
   * Ordre : on échange le module avec son voisin TOUT DE SUITE à l'écran (mise à jour « optimiste »),
   * puis on envoie la liste complète des identifiants dans le nouvel ordre.
   * En cas d'erreur, refresh() remet l'ordre réel du serveur.
   */
  protected moveModule(index: number, delta: -1 | 1): void {
    if (!this.id || this.busy()) return;
    const reordered = moveItem(this.modules(), index, delta);
    this.modules.set(reordered);
    this.run(this.moduleService.reorder(this.id, reordered.map((module) => module._id)));
  }

  // ---------------------------------------------------------------------------
  // Leçons : POST /modules/:id/lessons, PUT /modules/:id/lessons/order
  // ---------------------------------------------------------------------------
  /** Crée une leçon « Nouvelle leçon » à la fin du module et l'ouvre dans l'éditeur. */
  protected addLesson(module: ModuleWithLessons): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.lessonService.create(module._id, { title: 'Nouvelle leçon' }).subscribe({
      next: (lesson) => {
        this.selectedLessonId.set(lesson._id);
        this.toast.success('Leçon ajoutée : complétez-la dans le panneau de droite.');
        this.refresh();
      },
      error: (err) => this.onActionError(err),
    });
  }

  protected moveLesson(module: ModuleWithLessons, move: LessonMove): void {
    if (this.busy()) return;
    const lessons = moveItem(module.lessons, move.index, move.delta);
    // Mise à jour optimiste : on remplace seulement le module concerné.
    this.modules.update((modules) => modules.map((item) => (item._id === module._id ? { ...item, lessons } : item)));
    this.run(this.lessonService.reorder(module._id, lessons.map((lesson) => lesson._id)));
  }

  // ---------------------------------------------------------------------------
  // Suppressions (confirmées) : DELETE /courses/:id, /modules/:id, /lessons/:id
  // ---------------------------------------------------------------------------
  protected askDeleteCourse(): void {
    const course = this.course();
    if (course) this.pendingDelete.set({ kind: 'course', id: course._id, title: course.title });
  }

  protected askDeleteModule(module: ModuleWithLessons): void {
    this.pendingDelete.set({ kind: 'module', id: module._id, title: module.title });
  }

  protected askDeleteLesson(lesson: LessonSummary): void {
    this.pendingDelete.set({ kind: 'lesson', id: lesson._id, title: lesson.title });
  }

  protected confirmDelete(): void {
    const pending = this.pendingDelete();
    if (!pending || this.deleting()) return;
    this.deleting.set(true);

    const request: Observable<void> =
      pending.kind === 'course'
        ? this.courseService.delete(pending.id)
        : pending.kind === 'module'
          ? this.moduleService.delete(pending.id)
          : this.lessonService.delete(pending.id);

    request.subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        if (pending.kind === 'course') {
          this.toast.success('Formation supprimée.');
          this.router.navigate(['/admin/courses']);
          return;
        }
        if (pending.kind === 'lesson' && this.selectedLessonId() === pending.id) {
          this.selectedLessonId.set(null);
        }
        this.toast.success(pending.kind === 'module' ? 'Module supprimé.' : 'Leçon supprimée.');
        this.refresh();
      },
      error: (err) => {
        // 409 : formation avec modules / module avec leçons → message clair de l'API.
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.toast.error(apiErrorMessage(err, 'La suppression a échoué.'));
      },
    });
  }

  /** Lance une requête du sommaire : verrouille les actions, puis recharge (succès comme échec). */
  private run(request: Observable<unknown>, successMessage?: string, onSuccess?: () => void): void {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        if (successMessage) this.toast.success(successMessage);
        onSuccess?.();
        this.refresh();
      },
      error: (err) => this.onActionError(err),
    });
  }

  private onActionError(err: unknown): void {
    this.toast.error(apiErrorMessage(err, "L'action a échoué."));
    this.refresh(); // remet l'écran dans l'état réel du serveur
  }

  /** Recharge le sommaire après une modification faite dans l'éditeur de leçon. */
  protected onLessonChanged(): void {
    this.refresh();
  }

  /** Vrai si le champ doit afficher son erreur (touché et invalide). */
  protected showError(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected serverError(field: Field): string | null {
    return this.form.controls[field].errors?.['server'] ?? null;
  }
}
