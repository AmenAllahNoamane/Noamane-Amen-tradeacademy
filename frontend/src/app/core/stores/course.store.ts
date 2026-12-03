import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription, forkJoin, of } from 'rxjs';

import { Course, CourseCardItem, CourseFilters, CourseProgressStatus, ModuleWithLessons, ProgressSummary } from '../models';
import { apiErrorMessage } from '../services/api-error.util';
import { CourseService } from '../services/course.service';
import { ModuleService } from '../services/module.service';
import { ProgressService } from '../services/progress.service';
import { AuthStore } from './auth.store';

/**
 * État des formations côté apprenant (catalogue, progression, formation sélectionnée, modules), en Signals.
 * Les pages appellent loadCatalog() / loadModules() puis lisent les signaux dans leur template.
 */
@Injectable({ providedIn: 'root' })
export class CourseStore {
  private readonly courseService = inject(CourseService);
  private readonly moduleService = inject(ModuleService);
  private readonly progressService = inject(ProgressService);
  private readonly authStore = inject(AuthStore);

  // --- État ---
  private readonly _courses = signal<Course[]>([]);
  private readonly _selectedCourse = signal<Course | null>(null);
  private readonly _modules = signal<ModuleWithLessons[]>([]);
  private readonly _progress = signal<ProgressSummary | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly courses = this._courses.asReadonly();
  readonly selectedCourse = this._selectedCourse.asReadonly();
  readonly modules = this._modules.asReadonly();
  readonly progress = this._progress.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  // --- Valeurs dérivées ---
  // isLocked est calculé par le backend pour un apprenant ; s'il est absent (administrateur),
  // on compare le niveau de la formation au niveau accessible de l'utilisateur.
  // Méthode publique : réutilisée par levelGuard.
  isCourseLocked(course: Course): boolean {
    return course.isLocked ?? course.level.number > this.authStore.accessibleLevel();
  }

  readonly accessibleCourses = computed(() => this._courses().filter((course) => !this.isCourseLocked(course)));
  readonly lockedCourses = computed(() => this._courses().filter((course) => this.isCourseLocked(course)));

  /**
   * Cartes du tableau de bord : chaque formation + sa progression (GET /progress) + son statut.
   * Une Map (identifiant → progression) évite de reparcourir la liste pour chaque formation.
   */
  readonly catalog = computed<CourseCardItem[]>(() => {
    const progressByCourse = new Map((this._progress()?.courses ?? []).map((item) => [item.course._id, item]));
    return this._courses().map((course) => {
      const progress = progressByCourse.get(course._id);
      const completedLessons = progress?.completedLessons ?? 0;
      const totalLessons = progress?.totalLessons ?? 0;
      const percent = progress?.percent ?? 0;
      return {
        course,
        completedLessons,
        totalLessons,
        percent,
        status: this.statusOf(this.isCourseLocked(course), percent, completedLessons),
      };
    });
  });

  /** Progression globale sur les formations accessibles : leçons terminées / leçons au total. */
  readonly globalProgress = computed(() => {
    const items = this.catalog().filter((item) => item.status !== 'locked');
    const completed = items.reduce((sum, item) => sum + item.completedLessons, 0);
    const total = items.reduce((sum, item) => sum + item.totalLessons, 0);
    return { completed, total, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  });

  /** Dernière leçon consultée (bloc « Reprendre »), avec le titre de sa formation si on le connaît. */
  readonly lastLesson = computed(() => {
    const last = this._progress()?.lastLessonViewed;
    if (!last) return null;
    const course = this._courses().find((item) => item._id === last.courseId);
    return { ...last, courseTitle: course?.title ?? null };
  });

  /** Requête en cours : annulée si une nouvelle commence (ex. filtres changés rapidement). */
  private request?: Subscription;

  /** GET /courses (avec filtres facultatifs). */
  loadCourses(filters: CourseFilters = {}): void {
    this.start();
    this.request = this.courseService.getAll(filters).subscribe({
      next: (courses) => {
        this._courses.set(courses);
        this._loading.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  /**
   * Tableau de bord : GET /courses (avec isLocked) ET GET /progress, lancés en parallèle (forkJoin
   * attend les deux réponses). /progress est réservé aux apprenants : pour un administrateur qui
   * visiterait l'espace apprenant, on n'appelle pas l'API (of(null)).
   */
  loadCatalog(): void {
    this.start();
    this.request = forkJoin({
      courses: this.courseService.getAll(),
      progress: this.authStore.isStudent() ? this.progressService.getMine() : of(null),
    }).subscribe({
      next: ({ courses, progress }) => {
        this._courses.set(courses);
        this._progress.set(progress);
        this._loading.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  /** GET /courses/:id → selectedCourse. */
  loadCourse(id: string): void {
    this.start();
    this.request = this.courseService.getById(id).subscribe({
      next: (course) => {
        this._selectedCourse.set(course);
        this._loading.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  /** GET /courses/:id/modules → selectedCourse + modules (avec leurs leçons). */
  loadModules(courseId: string): void {
    this.start();
    this._modules.set([]);
    this.request = this.moduleService.getByCourse(courseId).subscribe({
      next: ({ course, modules }) => {
        this._selectedCourse.set(course);
        this._modules.set(modules);
        this._loading.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  /** Statut d'une carte : verrouillée > terminée (100 %) > en cours (au moins une leçon) > à commencer. */
  private statusOf(locked: boolean, percent: number, completedLessons: number): CourseProgressStatus {
    if (locked) return 'locked';
    if (percent >= 100) return 'completed';
    return completedLessons > 0 ? 'started' : 'not_started';
  }

  private start(): void {
    this.request?.unsubscribe();
    this._loading.set(true);
    this._error.set(null);
  }

  private fail(err: unknown): void {
    this._error.set(apiErrorMessage(err, 'Impossible de charger les formations.'));
    this._loading.set(false);
  }
}
