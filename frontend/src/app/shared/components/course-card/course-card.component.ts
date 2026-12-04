import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { Course, CourseCardItem } from '../../../core/models';
import { TiltDirective } from '../../directives/tilt.directive';
import { LevelLabelPipe } from '../../pipes/level-label.pipe';
import { ProgressBarComponent } from '../progress-bar/progress-bar.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

/** Libellé du bouton selon l'avancement (maquette : Revoir / Continuer / Commencer). */
const ACTION_LABELS = {
  completed: 'Revoir',
  started: 'Continuer',
  not_started: 'Commencer',
} as const;

/**
 * Carte d'une formation (maquette « Apprenant · Tableau de bord », grille « Mes formations »).
 * Composant PRÉSENTATIONNEL réutilisable :
 * - il REÇOIT ses données par @Input (formation, progression, statut) ;
 * - il PRÉVIENT son parent par @Output quand l'apprenant clique (il ne navigue pas lui-même).
 * Deux affichages : formation accessible (barre de progression + bouton) ou verrouillée (cadenas).
 *
 * Utilisation :
 *   <app-course-card [item]="item" (open)="goToCourse($event)" (requestAccess)="askAccess($event)" />
 */
@Component({
  selector: 'app-course-card',
  imports: [LevelLabelPipe, ProgressBarComponent, StatusBadgeComponent, TiltDirective],
  template: `
    <article
      class="flex h-full flex-col rounded-lg border p-card mobile:p-card-m"
      [class]="locked ? 'border-dashed border-border-subtle bg-bg-sunken' : 'card card-hover'"
      appTilt
      [tiltMax]="locked ? 0 : 4"
      [attr.aria-label]="item.course.title + (locked ? ' (verrouillée)' : '')"
    >
      <div class="flex items-start justify-between gap-3">
        <span class="rounded-pill border border-border-strong bg-accent-tint px-3 py-1 font-mono text-caption uppercase tracking-table text-accent-light">
          N{{ item.course.level.number }} {{ item.course.level | levelLabel }}
        </span>
        <app-status-badge [status]="item.status" />
      </div>

      <h3 class="mt-5 font-display text-title-md mobile:text-title-md-m" [class.text-text-muted]="locked">
        {{ item.course.title }}
      </h3>

      @if (locked) {
        <!-- Formation verrouillée : description + raison + lien de demande d'accès -->
        @if (item.course.description) {
          <p class="mt-3 text-body-sm text-text-muted">{{ item.course.description }}</p>
        }
        <p class="mt-auto flex items-start gap-3 pt-6 text-body-sm text-text-muted">
          <svg class="mt-0.5 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="1.5" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span>
            @if (accessExpired) {
              Votre accès a expiré.
            } @else {
              Inclus dans le niveau {{ item.course.level | levelLabel }}.
            }
            <button
              type="button"
              class="font-semibold text-text underline underline-offset-4 hover:text-accent-light"
              (click)="requestAccess.emit(item.course)"
            >
              {{ accessExpired ? 'Renouveler mon accès' : "Demander l'accès" }}
            </button>
          </span>
        </p>
      } @else {
        <!-- Formation accessible : nombre de leçons, progression, bouton -->
        <p class="mt-3 font-mono text-caption text-text-muted">
          {{ item.totalLessons }} {{ item.totalLessons > 1 ? 'leçons' : 'leçon' }}
          @if (item.status === 'started') {
            · {{ item.completedLessons }}/{{ item.totalLessons }} terminées
          }
        </p>
        <div class="mt-5">
          <app-progress-bar [value]="item.percent" [showValue]="true" [label]="'Progression : ' + item.course.title" />
        </div>
        <div class="mt-auto pt-6">
          <button type="button" class="btn-secondary h-btn-sm px-4" (click)="open.emit(item.course._id)">
            {{ actionLabel }}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      }
    </article>
  `,
  // :host en bloc pleine hauteur : toutes les cartes d'une ligne de la grille ont la même hauteur.
  host: { class: 'block h-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseCardComponent {
  /** Formation + progression + statut (préparés par CourseStore.catalog). */
  @Input({ required: true }) item!: CourseCardItem;
  /** true si l'inscription de l'apprenant a expiré : change le message des cartes verrouillées. */
  @Input() accessExpired = false;

  /** Clic sur « Commencer / Continuer / Revoir » : émet l'identifiant de la formation. */
  @Output() open = new EventEmitter<string>();
  /** Clic sur « Demander l'accès » (carte verrouillée) : émet la formation concernée. */
  @Output() requestAccess = new EventEmitter<Course>();

  protected get locked(): boolean {
    return this.item.status === 'locked';
  }

  protected get actionLabel(): string {
    return this.item.status === 'locked' ? '' : ACTION_LABELS[this.item.status];
  }
}
