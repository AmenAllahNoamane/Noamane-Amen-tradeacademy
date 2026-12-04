import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Course } from '../../../../core/models';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';

/**
 * Ligne d'une formation dans la liste admin (maquette « Admin · Formations », colonne de gauche).
 * Composant PRÉSENTATIONNEL : il affiche la formation reçue (@Input) et signale les actions
 * au parent (@Output togglePublish / remove) ; c'est la page qui appelle l'API.
 */
@Component({
  selector: 'app-course-row',
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <div class="flex flex-wrap items-center gap-4 border-t border-border-subtle px-5 py-4 transition-colors duration-fast hover:bg-surface-raised">
      <a [routerLink]="['/admin/courses', course._id, 'edit']" class="group min-w-0 flex-1">
        <span class="flex items-center gap-3">
          <svg class="shrink-0 text-text-muted" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <span class="truncate text-body font-semibold group-hover:underline">{{ course.title }}</span>
        </span>
        @if (course.description) {
          <span class="mt-1 block truncate pl-[26px] text-body-sm text-text-muted">{{ course.description }}</span>
        }
      </a>

      <app-status-badge [status]="course.isPublished ? 'published' : 'draft'" />

      <div class="flex items-center gap-1">
        <button
          type="button"
          class="h-btn-sm rounded-full px-3 font-mono text-caption uppercase text-text-muted transition-colors duration-fast hover:text-text disabled:opacity-50"
          [disabled]="busy"
          (click)="togglePublish.emit(course)"
        >
          {{ course.isPublished ? 'Masquer' : 'Publier' }}
        </button>
        <a
          [routerLink]="['/admin/courses', course._id, 'edit']"
          class="flex h-touch w-touch items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:text-text"
          [attr.aria-label]="'Modifier la formation ' + course.title"
          title="Modifier"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
          </svg>
        </a>
        <button
          type="button"
          class="flex h-touch w-touch items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:text-error disabled:opacity-50"
          [attr.aria-label]="'Supprimer la formation ' + course.title"
          title="Supprimer"
          [disabled]="busy"
          (click)="remove.emit(course)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
          </svg>
        </button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseRowComponent {
  @Input({ required: true }) course!: Course;
  /** Une action est en cours sur cette formation : boutons désactivés. */
  @Input() busy = false;

  /** Publier ou masquer (la page envoie PUT /courses/:id { isPublished }). */
  @Output() togglePublish = new EventEmitter<Course>();
  /** Demande de suppression (la page ouvre la fenêtre de confirmation). */
  @Output() remove = new EventEmitter<Course>();
}
