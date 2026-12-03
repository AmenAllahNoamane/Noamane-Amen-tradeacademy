import { chartSummary, formatChartValue, isChartEmpty, withAlpha } from './chart-theme';

/** Remplace les espaces insécables (séparateur de milliers et « % » en fr-FR) par des espaces simples. */
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('chart-theme', () => {
  it('formate les nombres et pourcentages en français, avec accord de l’unité', () => {
    expect(plain(formatChartValue(1234))).toBe('1 234');
    expect(plain(formatChartValue(42, 'percent'))).toBe('42 %');
    const unit = { singular: 'apprenant', plural: 'apprenants' };
    expect(formatChartValue(1, 'number', unit)).toBe('1 apprenant');
    expect(formatChartValue(0, 'number', unit)).toBe('0 apprenant');
    expect(formatChartValue(3, 'number', unit)).toBe('3 apprenants');
  });

  it('considère un graphique vide s’il n’a aucune valeur positive', () => {
    expect(isChartEmpty([])).toBeTrue();
    expect(isChartEmpty([{ label: 'A', value: 0 }])).toBeTrue();
    expect(isChartEmpty([{ label: 'A', value: 0 }, { label: 'B', value: 2 }])).toBeFalse();
  });

  it('produit un résumé lisible pour les lecteurs d’écran', () => {
    expect(chartSummary('Titre', [], 'number')).toBe('Titre : aucune donnée.');
    expect(chartSummary('Titre', [{ label: 'A', value: 2 }], 'number')).toBe('Titre : A 2.');
  });

  it('convertit une couleur hexadécimale en rgba', () => {
    expect(withAlpha('#C9CED6', 0.2)).toBe('rgba(201, 206, 214, 0.2)');
    expect(withAlpha('rgba(1, 2, 3, 1)', 0.2)).toBe('rgba(1, 2, 3, 1)');
  });
});
