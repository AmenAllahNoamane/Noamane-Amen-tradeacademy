// Petites aides pour décider si on anime ou non (accessibilité et type d'écran).

/** Vrai si l'utilisateur a demandé à son système de réduire les animations. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Vrai pour une souris ou un pavé tactile précis (pas un écran tactile) : effets de survol utiles. */
export function hasFinePointer(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
}
