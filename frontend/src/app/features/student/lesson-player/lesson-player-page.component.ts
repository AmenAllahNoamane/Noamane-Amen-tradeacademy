import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

// Lecteur de leçon (/lessons/:id). TODO : maquette « Apprenant · Lecteur de leçon »,
// LessonService.getById + MediaService.getToken → <video src="/api/media/:id/stream?token=…">.
@Component({
  selector: 'app-lesson-player-page',
  template: `
    <p class="eyebrow">Leçon</p>
    <h1 class="mt-3 font-display text-display-md mobile:text-display-md-m">Lecteur de leçon</h1>
    <p class="mt-3 font-mono text-caption text-text-muted">Identifiant : {{ id }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonPlayerPageComponent {
  /** Paramètre :id de l'URL, fourni par le routeur grâce à withComponentInputBinding(). */
  @Input() id!: string;
}
