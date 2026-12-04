import { LevelLabelPipe } from './level-label.pipe';

/**
 * Un pipe est une simple classe : pas besoin de TestBed, on l'instancie avec `new`
 * et on appelle directement sa méthode transform().
 */
describe('LevelLabelPipe', () => {
  const pipe = new LevelLabelPipe();

  it('traduit chaque niveau connu en libellé français', () => {
    expect(pipe.transform(1)).toBe('Débutant');
    expect(pipe.transform(2)).toBe('Intermédiaire');
    expect(pipe.transform(3)).toBe('Avancé');
  });

  it('accepte aussi un objet niveau { number }', () => {
    expect(pipe.transform({ number: 2 })).toBe('Intermédiaire');
  });

  it('format « full » : ajoute le numéro du niveau', () => {
    expect(pipe.transform(3, 'full')).toBe('Niveau 3 · Avancé');
  });

  it('valeur inconnue : reste lisible (« Niveau 7 ») au lieu de planter', () => {
    expect(pipe.transform(7)).toBe('Niveau 7');
    expect(pipe.transform(7, 'full')).toBe('Niveau 7');
  });

  it('valeur nulle ou absente : chaîne vide', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
