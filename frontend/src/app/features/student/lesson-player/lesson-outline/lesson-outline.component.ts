import { ChangeDetectionStrategy, Component, Input, signal } from '@angular/core';

import { ModuleWithLessons } from '../../../../core/models';
import { ProgressBarComponent } from '../../../../shared/components/progress-bar/progress-bar.component';
import { ModuleAccordionComponent } from '../../course-detail/module-accordion/module-accordion.component';

/**
 * Sommaire de la formation à droite du lecteur (maquette « Apprenant · Lecteur de leçon ») :
 * titre, progression, puis un ModuleAccordion par module (RÉUTILISÉ depuis la page formation)
 * avec la leçon ouverte mise en avant et les leçons terminées cochées.
 * - @Input : données reçues de la page (le composant ne fait aucun appel HTTP) ;
 * - seul état local : les modules repliés (signal), un détail d'affichage propre au sommaire.
 */
@Component({
  selector: 'app-lesson-outline',
  imports: [ProgressBarComponent, ModuleAccordionComponent],
  template: `
    <section class="overflow-hidden rounded-lg border border-border-subtle bg-surface" aria-label="Sommaire de la formation">
      <div class="border-b border-border-subtle p-card mobile:p-card-m">
        <p class="eyebrow">Sommaire</p>
        <h2 class="mt-2 font-display text-title-md mobile:text-title-md-m">{{ courseTitle }}</h2>
        <div class="mt-4">
          <app-progress-bar [value]="percent" [showValue]="true" [label]="'Progression : ' + courseTitle" />
        </div>
        <p class="mt-2 font-mono text-caption text-text-muted">{{ completedCount }}/{{ lessonCount }} leçons terminées</p>
      </div>

      @if (loading) {
        <div class="space-y-3 p-card" aria-hidden="true">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="h-10 animate-pulse rounded-sm bg-surface-raised"></div>
          }
        </div>
      } @else {
        @for (module of modules; track module._id; let i = $index) {
          <app-module-accordion
            [module]="module"
            [number]="i + 1"
            [expanded]="!collapsed().has(module._id)"
            [currentLessonId]="currentLessonId"
            (toggle)="toggleModule($event)"
          />
        } @empty {
          <p class="p-card text-body-sm text-text-muted">Sommaire indisponible.</p>
        }
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonOutlineComponent {
  /** Titre de la formation. */
  @Input({ required: true }) courseTitle!: string;
  /** Modules triés avec leurs leçons (et `completed` pour l'apprenant). */
  @Input() modules: readonly ModuleWithLessons[] = [];
  /** Leçon ouverte dans le lecteur. */
  @Input() currentLessonId: string | null = null;
  /** Sommaire en cours de chargement (squelette). */
  @Input() loading = false;

  /** Modules repliés (par défaut tous ouverts). */
  protected readonly collapsed = signal<ReadonlySet<string>>(new Set());

  protected get lessonCount(): number {
    return this.modules.reduce((sum, module) => sum + module.lessons.length, 0);
  }

  protected get completedCount(): number {
    return this.modules.reduce((sum, module) => sum + module.lessons.filter((lesson) => lesson.completed).length, 0);
  }

  protected get percent(): number {
    return this.lessonCount > 0 ? Math.round((this.completedCount / this.lessonCount) * 100) : 0;
  }

  /** @Output toggle d'un ModuleAccordion : ajoute ou retire le module de l'ensemble replié. */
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
}
