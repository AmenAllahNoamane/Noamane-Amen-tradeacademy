import { prefersReducedMotion } from '../../../shared/utils/motion.util';

/**
 * Fait défiler la page jusqu'à une section de la landing (id HTML).
 * Le décalage dû au header fixe est géré en CSS (scroll-margin-top sur .nx-section).
 */
export function scrollToSection(id: string, event?: Event): void {
  event?.preventDefault(); // le lien garde un vrai href="#id" (clic droit, accessibilité), mais on anime
  document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}
