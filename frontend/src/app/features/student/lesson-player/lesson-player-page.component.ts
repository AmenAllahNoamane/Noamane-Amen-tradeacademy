import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnChanges, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { EMPTY, Observable, Subject, catchError, map, of, switchMap, tap } from 'rxjs';

import { Lesson, MediaToken } from '../../../core/models';
import { apiErrorMessage, lockedAccessCode } from '../../../core/services/api-error.util';
import { LessonService } from '../../../core/services/lesson.service';
import { MediaService } from '../../../core/services/media.service';
import { ProgressService } from '../../../core/services/progress.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthStore } from '../../../core/stores/auth.store';
import { CourseStore } from '../../../core/stores/course.store';
import { DurationPipe } from '../../../shared/pipes/duration.pipe';
import { LevelLabelPipe } from '../../../shared/pipes/level-label.pipe';
import { splitDescription } from './lesson-description';
import { LessonNavComponent } from './lesson-nav/lesson-nav.component';
import { LessonLink, locateLesson } from './lesson-navigation';
import { LessonOutlineComponent } from './lesson-outline/lesson-outline.component';
import { LessonVideoComponent, VideoFailure } from './lesson-video/lesson-video.component';

/** Un jeton plus jeune que ce délai n'a pas pu expirer : une erreur vidéo vient d'ailleurs (fichier, réseau). */
const MIN_TOKEN_AGE_BEFORE_RENEW_MS = 20_000;

/**
 * Lecteur de leçon (/lessons/:id, F03 + F04) — maquette « Apprenant · Lecteur de leçon ».
 *
 * Données :
 * 1. GET /lessons/:id → contenu, module, formation, leçons précédente/suivante, `completed`
 *    (le backend vérifie niveau + inscription et enregistre la consultation) ;
 * 2. GET /lessons/:id/media-token → URL signées (5 min) de la vidéo et du PDF ;
 * 3. CourseStore.ensureModules(courseId) → sommaire de la formation (une seule fois par formation).
 *
 * Changement de leçon SANS recharger la page : les liens /lessons/:id réutilisent ce composant,
 * seul l'@Input id change → ngOnChanges pousse le nouvel id dans un Subject ; switchMap annule
 * la requête de la leçon précédente si elle n'est pas terminée.
 */
@Component({
  selector: 'app-lesson-player-page',
  imports: [RouterLink, LessonVideoComponent, LessonOutlineComponent, LessonNavComponent, DurationPipe, LevelLabelPipe],
  templateUrl: './lesson-player-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonPlayerPageComponent implements OnChanges {
  private readonly lessonService = inject(LessonService);
  private readonly mediaService = inject(MediaService);
  private readonly progressService = inject(ProgressService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly scroller = inject(ViewportScroller);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authStore = inject(AuthStore);
  protected readonly courseStore = inject(CourseStore);

  /** Paramètre :id de l'URL, fourni par le routeur grâce à withComponentInputBinding(). */
  @Input() id!: string;

  // --- État de la page ---
  protected readonly lesson = signal<Lesson | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  /** Jeton de média courant (URL signées) et date d'obtention (pour savoir s'il a pu expirer). */
  protected readonly media = signal<MediaToken | null>(null);
  private mediaIssuedAt = 0;
  protected readonly mediaError = signal<string | null>(null);
  /** Reprise de la vidéo après renouvellement du jeton. */
  protected readonly videoStartAt = signal(0);
  protected readonly videoAutoplay = signal(false);

  protected readonly completing = signal(false);
  protected readonly pdfLoading = signal(false);
  protected readonly activeTab = signal<'summary' | 'pdf'>('summary');

  // --- Valeurs dérivées ---
  /** Position de la leçon dans le sommaire (numéros, voisines avec titres). */
  protected readonly position = computed(() => {
    const lesson = this.lesson();
    return lesson ? locateLesson(this.courseStore.modules(), lesson._id) : null;
  });

  /** Voisines : depuis le sommaire si chargé, sinon depuis les identifiants renvoyés par l'API. */
  protected readonly previous = computed<LessonLink | null>(() => {
    const id = this.lesson()?.previousLessonId;
    return this.position()?.previous ?? (id ? { _id: id, number: '', title: 'Leçon précédente' } : null);
  });
  protected readonly next = computed<LessonLink | null>(() => {
    const id = this.lesson()?.nextLessonId;
    return this.position()?.next ?? (id ? { _id: id, number: '', title: 'Leçon suivante' } : null);
  });

  protected readonly description = computed(() => splitDescription(this.lesson()?.description));

  /** Nom du module : réponse de GET /lessons/:id (objet { _id, title }). */
  protected readonly moduleTitle = computed(() => {
    const module = this.lesson()?.module;
    return typeof module === 'object' && module ? module.title : '';
  });

  /** Progression dans la formation (barre du haut) : calculée depuis le sommaire. */
  protected readonly courseProgress = computed(() => {
    const lessons = this.courseStore.modules().flatMap((module) => module.lessons);
    const completed = lessons.filter((lesson) => lesson.completed).length;
    return { completed, total: lessons.length, percent: lessons.length ? Math.round((completed / lessons.length) * 100) : 0 };
  });

  /** Flux des identifiants de leçon à afficher (alimenté par ngOnChanges). */
  private readonly lessonId$ = new Subject<string>();

  constructor() {
    this.lessonId$
      .pipe(
        tap(() => this.resetState()),
        // switchMap : si l'apprenant clique déjà sur « Suivante », la requête en cours est annulée.
        switchMap((id) =>
          this.lessonService.getById(id).pipe(
            switchMap((lesson) => this.loadMedia(lesson).pipe(map((media) => ({ lesson, media })))),
            catchError((err: unknown) => {
              this.handleLoadError(err);
              return EMPTY; // le flux principal continue : la leçon suivante pourra se charger
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ lesson, media }) => this.showLesson(lesson, media));
  }

  /**
   * ngOnChanges (et pas ngOnInit) : en passant de /lessons/a à /lessons/b, Angular RÉUTILISE
   * le composant et ne change que l'@Input id.
   */
  ngOnChanges(): void {
    this.lessonId$.next(this.id);
  }

  protected reload(): void {
    this.lessonId$.next(this.id);
  }

  /** Bouton « Marquer comme terminée » (bascule : un second clic annule). Rôle STUDENT uniquement. */
  protected toggleCompleted(): void {
    const lesson = this.lesson();
    if (!lesson?.course || this.completing()) return;

    const completed = !lesson.completed;
    const request = completed
      ? this.progressService.markComplete(lesson._id)
      : this.progressService.unmarkComplete(lesson._id);

    this.completing.set(true);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.completing.set(false);
        this.lesson.update((current) => (current && current._id === lesson._id ? { ...current, completed } : current));
        this.courseStore.setLessonCompleted(lesson.course!._id, lesson._id, completed);
        if (completed) this.toast.success('Leçon marquée comme terminée.');
      },
      error: (err: unknown) => {
        this.completing.set(false);
        // 403 / 5xx : déjà signalés par errorInterceptor ; ici les autres cas (404…).
        if (!lockedAccessCode(err)) this.toast.error(apiErrorMessage(err, "La progression n'a pas pu être enregistrée."));
      },
    });
  }

  /**
   * La vidéo ne se charge plus. Cause la plus probable : le jeton de média (5 min) a expiré pendant
   * la lecture (le navigateur redemande des morceaux avec l'ancienne URL → 401). On redemande un
   * jeton et on reprend à la même position. Si le jeton était tout récent, ce n'est pas une
   * expiration : on affiche un message au lieu de boucler.
   */
  protected onVideoFailed(failure: VideoFailure): void {
    const lesson = this.lesson();
    if (!lesson) return;
    if (Date.now() - this.mediaIssuedAt < MIN_TOKEN_AGE_BEFORE_RENEW_MS) {
      this.mediaError.set('La vidéo ne peut pas être lue pour le moment. Réessayez dans quelques instants.');
      return;
    }

    this.mediaService
      .getToken(lesson._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (media) => {
          if (this.lesson()?._id !== lesson._id) return; // l'apprenant a changé de leçon entre-temps
          this.videoStartAt.set(failure.currentTime);
          this.videoAutoplay.set(failure.wasPlaying);
          this.setMedia(media);
        },
        error: (err: unknown) => this.handleLoadError(err, true),
      });
  }

  /** Relance manuelle de la vidéo après un message d'erreur. */
  protected retryVideo(): void {
    this.mediaIssuedAt = 0; // force le renouvellement
    this.mediaError.set(null);
    this.onVideoFailed({ currentTime: 0, wasPlaying: false });
  }

  /**
   * Ouvre (nouvel onglet) ou télécharge le PDF. On demande TOUJOURS un jeton neuf : l'ancien a pu
   * expirer pendant la lecture de la leçon. L'onglet est ouvert tout de suite, pendant le clic :
   * un onglet ouvert après la réponse HTTP serait bloqué par le navigateur (anti-popup).
   */
  protected openPdf(download: boolean): void {
    const lesson = this.lesson();
    if (!lesson || this.pdfLoading()) return;

    const tab = download ? null : window.open('', '_blank');
    this.pdfLoading.set(true);
    this.mediaService
      .getToken(lesson._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ pdfUrl }) => {
          this.pdfLoading.set(false);
          if (!pdfUrl) {
            tab?.close();
            this.toast.error("Cette leçon n'a pas de support PDF.");
          } else if (download) {
            // Lien temporaire avec l'attribut download (même origine) : le navigateur enregistre le fichier.
            const link = document.createElement('a');
            link.href = pdfUrl;
            link.download = `${lesson.title}.pdf`;
            link.click();
          } else if (tab) {
            tab.opener = null; // l'onglet ouvert ne peut pas agir sur notre page
            tab.location.href = pdfUrl;
          } else {
            window.open(pdfUrl, '_blank', 'noopener'); // onglet bloqué au clic : nouvelle tentative
          }
        },
        error: (err: unknown) => {
          this.pdfLoading.set(false);
          tab?.close();
          this.handleLoadError(err, true);
        },
      });
  }

  // --- Méthodes privées ---

  /**
   * Jeton de média seulement s'il y a un fichier à lire. Un échec ici n'empêche pas d'afficher
   * le contenu texte de la leçon : on renvoie null et un message s'affiche à la place de la vidéo.
   */
  private loadMedia(lesson: Lesson): Observable<MediaToken | null> {
    if (!lesson.hasVideo && !lesson.hasPdf) return of(null);
    return this.mediaService.getToken(lesson._id).pipe(
      catchError((err: unknown) => {
        this.mediaError.set(apiErrorMessage(err, 'La vidéo est indisponible pour le moment.'));
        return of(null);
      }),
    );
  }

  private resetState(): void {
    this.loading.set(true);
    this.error.set(null);
    this.lesson.set(null);
    this.media.set(null);
    this.mediaError.set(null);
    this.videoStartAt.set(0);
    this.videoAutoplay.set(false);
    this.activeTab.set('summary');
    this.scroller.scrollToPosition([0, 0]);
  }

  private showLesson(lesson: Lesson, media: MediaToken | null): void {
    this.lesson.set(lesson);
    if (media) this.setMedia(media);
    this.loading.set(false);

    if (lesson.course) {
      // Sommaire (une seule requête par formation) + « Reprendre la leçon » dans la barre latérale.
      this.courseStore.ensureModules(lesson.course._id);
      if (this.authStore.isStudent()) {
        this.courseStore.setLastLesson({ _id: lesson._id, title: lesson.title, courseId: lesson.course._id });
      }
    }
  }

  private setMedia(media: MediaToken): void {
    this.media.set(media);
    this.mediaIssuedAt = Date.now();
    this.mediaError.set(null);
  }

  /**
   * Erreur de chargement :
   * - 403 LEVEL_LOCKED / ENROLLMENT_EXPIRED → page « accès verrouillé » (replaceUrl : le bouton
   *   « retour » ne ramène pas sur la leçon refusée) ;
   * - autre erreur (404 leçon introuvable, 400 identifiant invalide…) → message dans la page,
   *   ou sous la vidéo si la leçon était déjà affichée (mediaOnly).
   */
  private handleLoadError(err: unknown, mediaOnly = false): void {
    const code = lockedAccessCode(err);
    if (code) {
      const reason = code === 'ENROLLMENT_EXPIRED' ? 'expired' : 'level';
      this.router.navigate(['/acces-verrouille'], { queryParams: { reason }, replaceUrl: true });
      return;
    }
    if (mediaOnly) {
      this.mediaError.set(apiErrorMessage(err, 'Le média est indisponible pour le moment.'));
    } else {
      this.error.set(apiErrorMessage(err, 'Impossible de charger la leçon.'));
      this.loading.set(false);
    }
  }
}
