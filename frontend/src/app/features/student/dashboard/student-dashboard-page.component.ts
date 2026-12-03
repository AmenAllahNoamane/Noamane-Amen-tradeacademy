import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../core/stores/auth.store';
import { CourseStore } from '../../../core/stores/course.store';
import { ProgressBarComponent } from '../../../shared/components/progress-bar/progress-bar.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { LEVEL_LABELS, LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';
import { CourseCatalogComponent } from '../course-catalog/course-catalog.component';

/** Nombre de millisecondes dans une journée. */
const DAY_MS = 24 * 60 * 60 * 1000;
/** Circonférence du cercle de progression (rayon 34) : 2 × π × r. */
const RING_CIRCUMFERENCE = 2 * Math.PI * 34;

/**
 * Tableau de bord de l'apprenant (maquette « Apprenant · Tableau de bord », F04).
 * Données : AuthStore (utilisateur, inscription) + CourseStore.loadCatalog() (GET /courses + GET /progress).
 * Blocs : salutation, reprise de la dernière leçon, carte « Mon niveau » (expiration de l'accès),
 * statistiques de progression, grille des formations (accessibles + verrouillées).
 */
@Component({
  selector: 'app-student-dashboard-page',
  imports: [DatePipe, RouterLink, LevelLabelPipe, ProgressBarComponent, StatCardComponent, CourseCatalogComponent],
  templateUrl: './student-dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentDashboardPageComponent implements OnInit {
  protected readonly authStore = inject(AuthStore);
  protected readonly courseStore = inject(CourseStore);

  protected readonly today = new Date();
  protected readonly ringCircumference = RING_CIRCUMFERENCE;
  protected readonly skeletonCards = [1, 2, 3, 4, 5, 6];

  ngOnInit(): void {
    this.courseStore.loadCatalog();
  }

  /** Inscription expirée : bandeau d'alerte + cartes verrouillées avec « Renouveler ». */
  protected readonly isExpired = computed(() => this.authStore.enrollment()?.isExpired ?? false);

  /** Informations de la carte « Mon niveau » (null pour un compte sans inscription). */
  protected readonly access = computed(() => {
    const enrollment = this.authStore.enrollment();
    if (!enrollment) return null;
    const start = new Date(enrollment.startDate).getTime();
    const end = new Date(enrollment.endDate).getTime();
    const now = this.today.getTime();
    return {
      level: enrollment.level,
      // Accès cumulatif : le niveau 2 inclut le niveau 1 (libellés des niveaux inférieurs).
      includedLevels: Object.entries(LEVEL_LABELS)
        .filter(([number]) => Number(number) < enrollment.level.number)
        .map(([, label]) => label),
      durationLabel: enrollment.durationMonths === 12 ? '1 an' : '6 mois',
      endDate: enrollment.endDate,
      daysLeft: Math.max(0, Math.ceil((end - now) / DAY_MS)),
      // Part de la période déjà écoulée (barre de la maquette).
      elapsedPercent: end > start ? ((now - start) / (end - start)) * 100 : 100,
      nextLevel: enrollment.level.number < 3 ? enrollment.level.number + 1 : null,
    };
  });

  /** Compteurs affichés dans les cartes de statistiques. */
  protected readonly counts = computed(() => {
    const items = this.courseStore.catalog();
    return {
      accessible: items.filter((item) => item.status !== 'locked').length,
      completed: items.filter((item) => item.status === 'completed').length,
      started: items.filter((item) => item.status === 'started').length,
      locked: items.filter((item) => item.status === 'locked').length,
    };
  });

  /** Sans « dernière leçon » : on propose la première formation accessible non terminée. */
  protected readonly suggestedCourse = computed(
    () =>
      this.courseStore.catalog().find((item) => item.status === 'started' || item.status === 'not_started') ?? null,
  );

  /** Longueur du trait « vide » du cercle : plus la progression est grande, plus le trait plein est long. */
  protected readonly ringOffset = computed(
    () => RING_CIRCUMFERENCE * (1 - this.courseStore.globalProgress().percent / 100),
  );

  protected reload(): void {
    this.courseStore.loadCatalog();
  }
}
