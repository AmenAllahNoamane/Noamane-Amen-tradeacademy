import { Directive, ElementRef, Input, NgZone, OnChanges, OnDestroy, inject } from '@angular/core';

/** Formatage français des entiers : 1234 → « 1 234 ». */
const NUMBER_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Courbe « ease-out cubique » : rapide au début, ralentit à la fin (t entre 0 et 1). */
export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Vrai si l'utilisateur a demandé à son système de réduire les animations. */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Compteur animé : le texte de l'élément passe de 0 (ou de la valeur précédente) à la valeur cible.
 *   <span aria-hidden="true" [appCountUp]="312"></span>
 *
 * - Animation par requestAnimationFrame (≈ 60 images/s, mise en pause si l'onglet est caché).
 * - Exécutée HORS de la zone Angular (NgZone.runOutsideAngular) : chaque image modifie directement
 *   le texte du DOM, sans déclencher la détection de changements de toute l'application.
 * - prefers-reduced-motion : la valeur finale est affichée tout de suite.
 * - Accessibilité : les chiffres intermédiaires ne doivent pas être lus ; l'élément animé est donc
 *   marqué aria-hidden par le parent, qui affiche la valeur finale dans un texte « sr-only ».
 */
@Directive({ selector: '[appCountUp]' })
export class CountUpDirective implements OnChanges, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);

  /** Valeur finale à atteindre. */
  @Input({ required: true }) appCountUp!: number;
  /** Durée de l'animation en millisecondes. */
  @Input() countUpDuration = 800;

  /** Valeur actuellement affichée (point de départ de la prochaine animation). */
  private current = 0;
  /** Identifiant de l'image demandée, pour pouvoir l'annuler. */
  private frameId: number | null = null;

  ngOnChanges(): void {
    const target = Number(this.appCountUp) || 0;
    this.stop();

    if (prefersReducedMotion() || this.countUpDuration <= 0 || target === this.current) {
      this.render(target);
      return;
    }

    const from = this.current;
    const start = performance.now();
    this.zone.runOutsideAngular(() => {
      const step = (now: number) => {
        const progress = Math.min(1, Math.max(0, (now - start) / this.countUpDuration));
        this.render(from + (target - from) * easeOutCubic(progress));
        if (progress < 1) {
          this.frameId = requestAnimationFrame(step);
        } else {
          this.frameId = null;
          this.render(target); // valeur exacte à la fin (pas d'arrondi intermédiaire)
        }
      };
      this.frameId = requestAnimationFrame(step);
    });
  }

  ngOnDestroy(): void {
    this.stop(); // évite une boucle qui tournerait encore après la destruction du composant
  }

  private stop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  private render(value: number): void {
    this.current = value;
    this.element.nativeElement.textContent = NUMBER_FORMAT.format(Math.round(value));
  }
}
