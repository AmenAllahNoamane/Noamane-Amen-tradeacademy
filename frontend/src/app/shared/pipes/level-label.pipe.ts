import { Pipe, PipeTransform } from '@angular/core';

/** Libellés français des 3 niveaux. */
export const LEVEL_LABELS: Record<number, string> = {
  1: 'Débutant',
  2: 'Intermédiaire',
  3: 'Avancé',
};

/**
 * Affiche le libellé d'un niveau.
 *   {{ 2 | levelLabel }}                 → « Intermédiaire »
 *   {{ course.level | levelLabel }}      → accepte aussi un objet { number: 2, … }
 *   {{ 2 | levelLabel: 'full' }}         → « Niveau 2 · Intermédiaire »
 * Pipe pur (par défaut) : recalculé seulement quand la valeur d'entrée change.
 */
@Pipe({ name: 'levelLabel', standalone: true, pure: true })
export class LevelLabelPipe implements PipeTransform {
  transform(level: number | { number: number } | null | undefined, format: 'short' | 'full' = 'short'): string {
    if (level === null || level === undefined) {
      return '';
    }
    const number = typeof level === 'number' ? level : level.number;
    const label = LEVEL_LABELS[number] ?? `Niveau ${number}`; // valeur inattendue : on reste lisible
    return format === 'full' && LEVEL_LABELS[number] ? `Niveau ${number} · ${label}` : label;
  }
}
