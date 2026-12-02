import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

// Détail d'une formation (/courses/:id). TODO : CourseStore.loadModules(id), modules et leçons.
@Component({
  selector: 'app-course-detail-page',
  template: `
    <p class="eyebrow">Formation</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Détail de la formation</h1>
    <p class="mt-3 font-mono text-caption text-text-muted">Identifiant : {{ id }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseDetailPageComponent {
  /** Paramètre :id de l'URL, fourni par le routeur grâce à withComponentInputBinding(). */
  @Input() id!: string;
}
