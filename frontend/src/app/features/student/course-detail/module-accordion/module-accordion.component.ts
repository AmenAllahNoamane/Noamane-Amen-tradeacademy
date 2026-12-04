import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ModuleWithLessons } from '../../../../core/models';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';

/**
 * Un module de la formation, repliable, avec la liste de ses leçons
 * (même présentation que le sommaire de la maquette « Apprenant · Lecteur de leçon »).
 * - @Input module / number / expanded : données reçues du parent ;
 * - @Output toggle : le parent décide d'ouvrir ou fermer (c'est lui qui garde l'état).
 * Chaque leçon est un lien vers /lessons/:id (statut vu / non vu + durée au format horloge).
 * Réutilisé par le lecteur de leçon : @Input currentLessonId met en avant la leçon ouverte.
 */
@Component({
  selector: 'app-module-accordion',
  imports: [RouterLink, DurationPipe],
  template: `
    <section class="border-b border-border-subtle last:border-b-0">
      <h3>
        <button
          type="button"
          class="flex min-h-touch w-full items-center gap-4 px-card py-4 text-left transition-colors duration-fast hover:bg-surface-raised mobile:px-card-m"
          [attr.aria-expanded]="expanded"
          [attr.aria-controls]="'module-' + module._id"
          (click)="toggle.emit(module._id)"
        >
          <span class="font-mono text-caption uppercase tracking-table text-text-muted">Module {{ number }}</span>
          <span class="flex-1 font-display text-title-md mobile:text-title-md-m">{{ module.title }}</span>
          <span class="font-mono text-caption text-text-muted" [attr.aria-label]="completedCount + ' leçons terminées sur ' + module.lessons.length">
            {{ completedCount }}/{{ module.lessons.length }}
          </span>
          <svg
            class="shrink-0 text-text-muted transition-transform duration-base"
            [class.rotate-180]="!expanded"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="m6 15 6-6 6 6" />
          </svg>
        </button>
      </h3>

      @if (expanded) {
        <ol [id]="'module-' + module._id">
          @for (lesson of module.lessons; track lesson._id; let i = $index) {
            <li>
              <a
                [routerLink]="['/lessons', lesson._id]"
                class="flex items-center gap-4 border-l-2 px-card py-3 transition-colors duration-fast hover:bg-surface-raised mobile:px-card-m"
                [class.border-transparent]="lesson._id !== currentLessonId"
                [class.border-accent-light]="lesson._id === currentLessonId"
                [class.bg-surface-raised]="lesson._id === currentLessonId"
                [attr.aria-current]="lesson._id === currentLessonId ? 'page' : null"
              >
                <!-- Statut : coche pleine = terminée, lecture = leçon ouverte, cercle vide = pas encore vue -->
                @if (lesson.completed) {
                  <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-text-on-accent shadow-glow">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  </span>
                } @else if (lesson._id === currentLessonId) {
                  <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent-light text-accent-light" aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7L8 5Z" /></svg>
                  </span>
                } @else {
                  <span class="h-7 w-7 shrink-0 rounded-full border border-border-strong" aria-hidden="true"></span>
                }
                <span class="min-w-0 flex-1">
                  <span class="block font-mono text-caption text-text-muted">Leçon {{ number }}.{{ i + 1 }}</span>
                  <span class="block truncate text-body">{{ lesson.title }}</span>
                </span>
                <span class="sr-only">{{ lesson.completed ? 'Terminée' : 'Non vue' }}</span>
                @if (lesson.hasPdf) {
                  <span class="rounded-pill border border-border-subtle px-2 py-0.5 font-mono text-caption text-text-muted" title="Support PDF">PDF</span>
                }
                <span class="font-mono text-caption text-text-muted">{{ lesson.durationSeconds | duration: 'clock' }}</span>
              </a>
            </li>
          } @empty {
            <li class="px-card pb-4 text-body-sm text-text-muted mobile:px-card-m">Aucune leçon dans ce module pour l'instant.</li>
          }
        </ol>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModuleAccordionComponent {
  /** Module avec ses leçons (GET /courses/:id/modules). */
  @Input({ required: true }) module!: ModuleWithLessons;
  /** Numéro affiché (« Module 2 », « Leçon 2.1 »). */
  @Input({ required: true }) number!: number;
  /** Module ouvert (leçons visibles) ou replié. */
  @Input() expanded = true;
  /** Leçon ouverte dans le lecteur (mise en avant + aria-current), null sur la page formation. */
  @Input() currentLessonId: string | null = null;

  /** Demande d'ouverture / fermeture : émet l'identifiant du module. */
  @Output() toggle = new EventEmitter<string>();

  protected get completedCount(): number {
    return this.module.lessons.filter((lesson) => lesson.completed).length;
  }
}
