import { splitDescription } from './lesson-description';

describe('splitDescription', () => {
  it('sépare les paragraphes des points clés (tirets ou numéros)', () => {
    const text = 'Une cassure de range se produit…\n\n- Tracez le range.\n2) Attendez une clôture franche.\n• Placez le stop.';
    expect(splitDescription(text)).toEqual({
      paragraphs: ['Une cassure de range se produit…'],
      points: ['Tracez le range.', 'Attendez une clôture franche.', 'Placez le stop.'],
    });
  });

  it('renvoie des listes vides pour une description absente', () => {
    expect(splitDescription('')).toEqual({ paragraphs: [], points: [] });
    expect(splitDescription(undefined)).toEqual({ paragraphs: [], points: [] });
  });
});
