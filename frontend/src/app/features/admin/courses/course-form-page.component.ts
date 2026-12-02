import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

// Création (/admin/courses/new) et modification (/admin/courses/:id/edit) d'une formation,
// avec ses modules et leçons en mode édition.
// TODO : formulaire réactif + ModuleService / LessonService / MediaService (imports vidéo et PDF).
@Component({
  selector: 'app-course-form-page',
  template: `
    <p class="eyebrow">Administration · Formations</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">
      {{ id ? 'Modifier la formation' : 'Nouvelle formation' }}
    </h1>
    @if (id) {
      <p class="mt-3 font-mono text-caption text-text-muted">Identifiant : {{ id }}</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseFormPageComponent {
  /** Paramètre :id (absent en création), lié par withComponentInputBinding(). */
  @Input() id?: string;
}
