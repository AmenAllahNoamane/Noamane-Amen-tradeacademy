import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { Course, CourseFilters, ModuleWithLessons } from '../models';
import { apiErrorMessage } from '../services/api-error.util';
import { CourseService } from '../services/course.service';
import { ModuleService } from '../services/module.service';
import { AuthStore } from './auth.store';

/**
 * État des formations côté apprenant (catalogue, formation sélectionnée, modules), en Signals.
 * Les pages appellent loadCourses() / loadModules() puis lisent les signaux dans leur template.
 */
@Injectable({ providedIn: 'root' })
export class CourseStore {
  private readonly courseService = inject(CourseService);
  private readonly moduleService = inject(ModuleService);
  private readonly authStore = inject(AuthStore);

  // --- État ---
  private readonly _courses = signal<Course[]>([]);
  private readonly _selectedCourse = signal<Course | null>(null);
  private readonly _modules = signal<ModuleWithLessons[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly courses = this._courses.asReadonly();
  readonly selectedCourse = this._selectedCourse.asReadonly();
  readonly modules = this._modules.asReadonly();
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
