import { ChangeDetectionStrategy, Component, Input, OnChanges, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';
import { CourseStore } from '../../../core/stores/course.store';
import { ProgressBarComponent } from '../../../shared/components/progress-bar/progress-bar.component';
import { DurationPipe } from '../../../shared/pipes/duration.pipe';
import { LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';
import { ModuleAccordionComponent } from './module-accordion/module-accordion.component';

/**
 * Détail d'une formation (/courses/:id, F03) : en-tête, progression, modules et leçons.
 * - L'identifiant arrive dans @Input() id grâce à withComponentInputBinding().
 * - Données : CourseStore.loadModules(id) → GET /courses/:id/modules (formation + modules + leçons
 *   avec `completed` pour l'apprenant).
 * - Formation verrouillée (isLocked calculé par le backend) : message clair, sommaire masqué.
 *   levelGuard l'a souvent déjà bloquée avant (si le catalogue était chargé) ; sinon on le gère ici.
 */
@Component({
  selector: 'app-course-detail-page',
  imports: [RouterLink, ProgressBarComponent, ModuleAccordionComponent, DurationPipe, LevelLabelPipe],
  templateUrl: './course-detail-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseDetailPageComponent implements OnChanges {
  protected readonly courseStore = inject(CourseStore);
  private readonly authStore = inject(AuthStore);

  /** Paramètre :id de l'URL, fourni par le routeur grâce à withComponentInputBinding(). */
  @Input() id!: string;

  /** Modules repliés (par défaut tous sont ouverts). */
  protected readonly collapsed = signal<ReadonlySet<string>>(new Set());

  /**
   * ngOnChanges (et pas ngOnInit) : en passant de /courses/a à /courses/b, Angular RÉUTILISE
   * le composant et change seulement l'@Input id ; il faut alors recharger.
   */
  ngOnChanges(): void {
    this.collapsed.set(new Set());
    this.courseStore.loadModules(this.id);
  }

  protected readonly isExpired = computed(() => this.authStore.enrollment()?.isExpired ?? false);

  /** Toutes les leçons de la formation, dans l'ordre des modules. */
  private readonly lessons = computed(() => this.courseStore.modules().flatMap((module) => module.lessons));

  /** Résumé : leçons terminées, total, pourcentage, durée totale. */
  protected readonly summary = computed(() => {
    const lessons = this.lessons();
    const completed = lessons.filter((lesson) => lesson.completed).length;
    return {
      completed,
      total: lessons.length,
      percent: lessons.length > 0 ? Math.round((completed / lessons.length) * 100) : 0,
      durationSeconds: lessons.reduce((sum, lesson) => sum + lesson.durationSeconds, 0),
    };
  });

  /** Leçon proposée par le bouton principal : la première non terminée, sinon la première. */
  protected readonly nextLesson = computed(() => {
    const lessons = this.lessons();
    return lessons.find((lesson) => !lesson.completed) ?? lessons[0] ?? null;
  });

  /** @Output toggle d'un ModuleAccordion : ajoute ou retire le module de l'ensemble des modules repliés. */
  protected toggleModule(moduleId: string): void {
    this.collapsed.update((current) => {
      const next = new Set(current);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  }

  protected reload(): void {
    this.courseStore.loadModules(this.id);
  }
}
