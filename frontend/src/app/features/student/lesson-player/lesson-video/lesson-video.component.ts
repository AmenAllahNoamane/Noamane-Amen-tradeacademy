import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

/** Informations envoyées au parent quand la vidéo ne se charge plus (ex. jeton de média expiré). */
export interface VideoFailure {
  /** Position (en secondes) atteinte au moment de l'erreur, pour reprendre au même endroit. */
  currentTime: number;
  /** La vidéo était-elle en cours de lecture ? (pour relancer automatiquement) */
  wasPlaying: boolean;
}

/**
 * Lecteur vidéo HTML5 d'une leçon.
 * La balise <video> n'envoie PAS l'en-tête Authorization : le parent lui donne une URL déjà signée
 * (/api/media/:lessonId/stream?token=…). Le navigateur télécharge ensuite la vidéo par morceaux
 * (requêtes HTTP Range → réponses 206) pendant la lecture.
 * - @Input src / title / startAt / autoplay : fournis par la page ;
 * - @Output failed : la vidéo ne se charge plus (jeton expiré après 5 min, réseau…) ; le parent
 *   demande un nouveau jeton et renvoie un nouveau src avec startAt = position atteinte.
 */
@Component({
  selector: 'app-lesson-video',
  template: `
    <div class="aspect-video overflow-hidden rounded-lg border border-border-subtle bg-bg-sunken">
      <video
        #video
        class="h-full w-full bg-bg-sunken"
        controls
        controlsList="nodownload"
        preload="metadata"
        playsinline
        [src]="src"
        [attr.aria-label]="'Vidéo de la leçon : ' + title"
        (loadedmetadata)="onLoadedMetadata()"
        (playing)="playing = true"
        (pause)="playing = false"
        (error)="onError()"
      >
        Votre navigateur ne permet pas de lire cette vidéo.
      </video>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonVideoComponent {
  /** URL signée du flux vidéo (contient le jeton de média). */
  @Input({ required: true }) src!: string;
  /** Titre de la leçon (pour l'aria-label). */
  @Input() title = '';
  /** Position de départ en secondes (reprise après renouvellement du jeton). */
  @Input() startAt = 0;
  /** Relancer la lecture dès que la vidéo est prête (elle était en cours avant l'erreur). */
  @Input() autoplay = false;

  /** La vidéo ne peut plus être chargée. */
  @Output() failed = new EventEmitter<VideoFailure>();

  @ViewChild('video', { static: true }) private videoRef!: ElementRef<HTMLVideoElement>;

  /** Suivi de l'état lecture / pause (mis à jour par les événements du <video>). */
  protected playing = false;

  /** Métadonnées chargées (durée connue) : on peut se placer à startAt puis relancer la lecture. */
  protected onLoadedMetadata(): void {
    const video = this.videoRef.nativeElement;
    if (this.startAt > 0 && this.startAt < video.duration) {
      video.currentTime = this.startAt;
    }
    if (this.autoplay) {
      // play() renvoie une promesse rejetée si le navigateur bloque la lecture automatique : on ignore.
      video.play().catch(() => undefined);
    }
  }

  protected onError(): void {
    const video = this.videoRef.nativeElement;
    this.failed.emit({ currentTime: video.currentTime, wasPlaying: this.playing });
    this.playing = false;
  }
}
