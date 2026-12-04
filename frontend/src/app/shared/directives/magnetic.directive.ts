import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

import { hasFinePointer, prefersReducedMotion } from '../utils/motion.util';

/**
 * Bouton « magnétique » : il se décale légèrement vers le curseur quand celui-ci le survole,
 * puis revient en place avec un petit rebond.
 *   <a class="nx-btn" appMagnetic [magneticStrength]="0.3">…</a>
 *
 * Même principe que TiltDirective : écouteurs hors zone Angular, désactivé sur tactile
 * et si l'utilisateur préfère réduire les animations.
 */
@Directive({ selector: '[appMagnetic]' })
export class MagneticDirective implements OnInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);

  /** Part du décalage du curseur appliquée au bouton (0 = immobile, 1 = colle au curseur). */
  @Input() magneticStrength = 0.3;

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
    // Écart entre le curseur et le centre du bouton, en pixels.
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    el.style.transition = 'transform 150ms ease-out';
    el.style.transform = `translate(${(dx * this.magneticStrength).toFixed(1)}px, ${(dy * this.magneticStrength).toFixed(1)}px)`;
  }

  private reset(): void {
    const el = this.element.nativeElement;
    el.style.transition = 'transform 700ms cubic-bezier(0.2, 1.4, 0.4, 1)';
    el.style.transform = '';
  }
}
