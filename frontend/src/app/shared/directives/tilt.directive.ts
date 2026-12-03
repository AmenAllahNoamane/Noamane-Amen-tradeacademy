import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

import { hasFinePointer, prefersReducedMotion } from '../utils/motion.util';

/**
 * Carte « inclinable » : l'élément pivote légèrement en 3D vers le curseur, et les variables CSS
 * --mx / --my (position du curseur en %) permettent à un dégradé radial de suivre la souris (lueur).
 *   <article class="nx-card" appTilt [tiltMax]="6">…</article>
 *
 * - Écouteurs ajoutés HORS de la zone Angular : un mouvement de souris ne relance pas la détection
 *   de changements (on modifie seulement le style de l'élément).
 * - Désactivée sur écran tactile et si l'utilisateur préfère réduire les animations.
 */
@Directive({ selector: '[appTilt]' })
export class TiltDirective implements OnInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);

  /** Inclinaison maximale en degrés. */
  @Input() tiltMax = 6;

  private readonly onMove = (event: PointerEvent) => this.move(event);
  private readonly onLeave = () => this.reset();

  ngOnInit(): void {
    if (prefersReducedMotion() || !hasFinePointer()) {
      return;
    }
    const el = this.element.nativeElement;
    this.zone.runOutsideAngular(() => {
      el.addEventListener('pointermove', this.onMove);
      el.addEventListener('pointerleave', this.onLeave);
    });
  }

  ngOnDestroy(): void {
    const el = this.element.nativeElement;
    el.removeEventListener('pointermove', this.onMove);
    el.removeEventListener('pointerleave', this.onLeave);
  }

  private move(event: PointerEvent): void {
    const el = this.element.nativeElement;
    const rect = el.getBoundingClientRect();
    // Position du curseur dans la carte, de 0 à 1 sur chaque axe.
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 2 * this.tiltMax; // souris à droite → la carte tourne vers la droite
    const rotateX = (0.5 - y) * 2 * this.tiltMax; // souris en haut → le haut de la carte recule
    el.style.transition = 'transform 120ms ease-out';
    el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  }

  private reset(): void {
    const el = this.element.nativeElement;
    el.style.transition = 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = '';
  }
}
