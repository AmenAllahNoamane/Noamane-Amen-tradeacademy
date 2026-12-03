import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

import { ModuleWithLessons } from '../../../../core/models';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';

/** Déplacement d'une leçon dans son module : position actuelle et sens (-1 = monter, +1 = descendre). */
export interface LessonMove {
  index: number;
  delta: -1 | 1;
}

/**
 * Un module et ses leçons dans le sommaire de la formation (maquette « Admin · Formations ») :
 * « MODULE 3 · CASSURES  + » puis « 3.1 · Les cassures de range  12:30 ».
 * Composant PRÉSENTATIONNEL : aucun appel HTTP. Chaque action est émise (@Output) vers la page,
 * qui appelle ModuleService / LessonService puis recharge le sommaire.
 * Ordre : boutons « monter / descendre » (plus simple et plus accessible au clavier qu'un glisser-déposer).
 */
@Component({
  selector: 'app-module-block',
  imports: [DurationPipe],
  template: `
    <div class="border-t border-border-subtle py-3">
      <!-- En-tête du module -->
      <div class="flex items-center gap-2 pl-5 pr-3">
        @if (editing()) {
          <form class="flex flex-1 items-center gap-2" (submit)="saveTitle($event, titleInput.value)">
            <label [for]="'module-title-' + module._id" class="sr-only">Titre du module</label>
            <input
              #titleInput
              [id]="'module-title-' + module._id"
              class="form-input h-btn-sm"
              maxlength="150"
              [value]="module.title"
              (keydown.escape)="editing.set(false)"
            />
            <button type="submit" class="btn-primary h-btn-sm px-4">OK</button>
            <button type="button" class="btn-secondary h-btn-sm px-4" (click)="editing.set(false)">Annuler</button>
          </form>
        } @else {
          <p class="eyebrow min-w-0 flex-1 truncate">Module {{ position + 1 }} · {{ module.title }}</p>
          <button type="button" class="icon-btn" [disabled]="busy || isFirst" (click)="move.emit(-1)" [attr.aria-label]="'Monter le module ' + module.title" title="Monter">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
          </button>
          <button type="button" class="icon-btn" [disabled]="busy || isLast" (click)="move.emit(1)" [attr.aria-label]="'Descendre le module ' + module.title" title="Descendre">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <button type="button" class="icon-btn" [disabled]="busy" (click)="editing.set(true)" [attr.aria-label]="'Renommer le module ' + module.title" title="Renommer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z" /></svg>
          </button>
          <button type="button" class="icon-btn hover:text-error" [disabled]="busy" (click)="remove.emit()" [attr.aria-label]="'Supprimer le module ' + module.title" title="Supprimer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
          </button>
          <button type="button" class="icon-btn" [disabled]="busy" (click)="addLesson.emit()" [attr.aria-label]="'Ajouter une leçon au module ' + module.title" title="Ajouter une leçon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </button>
        }
      </div>

      <!-- Leçons du module -->
      <ul class="mt-1">
        @for (lesson of module.lessons; track lesson._id; let i = $index, first = $first, last = $last) {
          <li
            class="group flex items-center gap-1 border-l-2 pr-3 transition-colors duration-fast"
            [class]="lesson._id === selectedLessonId ? 'border-accent bg-surface-raised' : 'border-transparent hover:bg-surface-raised'"
          >
            <button
              type="button"
              class="flex min-h-touch min-w-0 flex-1 items-center gap-3 py-2 pl-5 text-left"
              [attr.aria-current]="lesson._id === selectedLessonId ? 'true' : null"
              (click)="selectLesson.emit(lesson._id)"
            >
              <span class="min-w-0 flex-1 truncate text-body">{{ position + 1 }}.{{ i + 1 }} · {{ lesson.title }}</span>
              @if (lesson.hasVideo) {
                <span class="font-mono text-caption text-text-muted">{{ lesson.durationSeconds | duration: 'clock' }}</span>
              } @else {
                <span class="font-mono text-caption text-warning">sans vidéo</span>
              }
            </button>
            <button type="button" class="icon-btn h-8 w-8" [disabled]="busy || first" (click)="moveLesson.emit({ index: i, delta: -1 })" [attr.aria-label]="'Monter la leçon ' + lesson.title" title="Monter">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
            </button>
            <button type="button" class="icon-btn h-8 w-8" [disabled]="busy || last" (click)="moveLesson.emit({ index: i, delta: 1 })" [attr.aria-label]="'Descendre la leçon ' + lesson.title" title="Descendre">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
          </li>
        } @empty {
          <li class="py-2 pl-5 text-body-sm text-text-muted">Aucune leçon. Utilisez « + » pour en ajouter une.</li>
        }
      </ul>
    </div>
  `,
  styles: `
    /* Petit bouton-icône carré (actions du module et des leçons). */
    .icon-btn {
      @apply flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-fast
        hover:text-text disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-text-muted;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModuleBlockComponent {
  @Input({ required: true }) module!: ModuleWithLessons;
  /** Position du module dans la formation (0 pour le premier) : sert à la numérotation « 3.2 ». */
  @Input({ required: true }) position!: number;
  @Input() isFirst = false;
  @Input() isLast = false;
  /** Leçon ouverte dans l'éditeur (surlignée). */
  @Input() selectedLessonId: string | null = null;
  /** Une requête est en cours : actions désactivées. */
  @Input() busy = false;

  @Output() rename = new EventEmitter<string>();
  @Output() move = new EventEmitter<-1 | 1>();
  @Output() remove = new EventEmitter<void>();
  @Output() addLesson = new EventEmitter<void>();
  @Output() selectLesson = new EventEmitter<string>();
  @Output() moveLesson = new EventEmitter<LessonMove>();

  /** Mode « renommer » (champ de saisie à la place du titre). */
  protected readonly editing = signal(false);

  protected saveTitle(event: Event, title: string): void {
    event.preventDefault(); // pas de rechargement de la page à l'envoi du formulaire
    const trimmed = title.trim();
    if (trimmed && trimmed !== this.module.title) {
      this.rename.emit(trimmed);
    }
    this.editing.set(false);
  }
}
