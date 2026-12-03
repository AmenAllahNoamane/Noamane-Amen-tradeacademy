import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LessonLink } from '../lesson-navigation';

/**
 * Navigation « Précédente / Suivante » en bas du lecteur (maquette « Apprenant · Lecteur de leçon »).
 * Composant PRÉSENTATIONNEL : il reçoit les deux leçons voisines (@Input) et affiche des liens
 * /lessons/:id. Le routeur réutilise alors le même LessonPlayerPage : seul son @Input id change,
 * la page n'est pas rechargée.
 * Une voisine absente (première ou dernière leçon) laisse une case vide pour garder l'alignement.
 */
@Component({
  selector: 'app-lesson-nav',
  imports: [RouterLink],
  template: `
    <nav class="grid grid-cols-2 gap-4 mobile:grid-cols-1" aria-label="Leçons précédente et suivante">
      @if (previous) {
        <a
          [routerLink]="['/lessons', previous._id]"
          class="group rounded-md border border-border-subtle bg-surface px-6 py-5 transition-colors duration-fast hover:border-border-strong hover:bg-surface-raised"
          rel="prev"
        >
          <span class="flex items-center gap-2 font-mono text-caption uppercase tracking-table text-text-muted">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            Précédente
          </span>
          <span class="mt-2 block truncate font-mono text-caption uppercase tracking-table text-text group-hover:text-accent-light">
            {{ previous.number ? previous.number + ' · ' : '' }}{{ previous.title }}
          </span>
        </a>
      } @else {
        <span class="mobile:hidden" aria-hidden="true"></span>
      }

      @if (next) {
        <a
          [routerLink]="['/lessons', next._id]"
          class="group rounded-md border border-border-subtle bg-surface px-6 py-5 text-right transition-colors duration-fast hover:border-border-strong hover:bg-surface-raised"
          rel="next"
        >
          <span class="flex items-center justify-end gap-2 font-mono text-caption uppercase tracking-table text-text-muted">
            Suivante
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </span>
          <span class="mt-2 block truncate font-mono text-caption uppercase tracking-table text-text group-hover:text-accent-light">
            {{ next.number ? next.number + ' · ' : '' }}{{ next.title }}
          </span>
        </a>
      }
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonNavComponent {
  /** Leçon précédente dans la formation (null pour la première leçon). */
  @Input() previous: LessonLink | null = null;
  /** Leçon suivante, éventuellement dans le module suivant (null pour la dernière leçon). */
  @Input() next: LessonLink | null = null;
}
