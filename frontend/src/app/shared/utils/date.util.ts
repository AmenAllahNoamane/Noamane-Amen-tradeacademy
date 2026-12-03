/** Nombre de millisecondes dans une journée. */
export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Nombre de jours entre maintenant et une date (négatif si la date est passée), arrondi au jour supérieur.
 *   daysUntil('2027-01-10')  → 38 (si l'on est le 3 décembre 2026)
 * Utilisé par : tableau des apprenants (admin, « Expire bientôt »), page profil (« Mon accès »).
 */
export function daysUntil(isoDate: string, now = Date.now()): number {
  return Math.ceil((new Date(isoDate).getTime() - now) / DAY_MS);
}
