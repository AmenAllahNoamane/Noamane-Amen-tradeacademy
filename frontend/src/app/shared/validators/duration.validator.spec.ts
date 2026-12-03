import { FormControl } from '@angular/forms';

import { durationValidator, parseDuration } from './duration.validator';

describe('parseDuration', () => {
  it('convertit « mm:ss » et « h:mm:ss » en secondes', () => {
    expect(parseDuration('14:15')).toBe(855);
    expect(parseDuration('9:10')).toBe(550);
    expect(parseDuration('1:05:00')).toBe(3900);
    expect(parseDuration(' 00:45 ')).toBe(45);
  });

  it('un champ vide vaut 0 seconde', () => {
    expect(parseDuration('')).toBe(0);
  });

  it('refuse les formats invalides et les durées de plus de 10 h', () => {
    expect(parseDuration('abc')).toBeNull();
    expect(parseDuration('14')).toBeNull();
    expect(parseDuration('12:75')).toBeNull(); // secondes ≥ 60
    expect(parseDuration('1:75:00')).toBeNull(); // minutes ≥ 60 avec des heures
    expect(parseDuration('10:00:01')).toBeNull(); // > 36 000 s
  });
});

describe('durationValidator', () => {
  it('ne renvoie aucune erreur pour une durée valide', () => {
    expect(durationValidator(new FormControl('14:15'))).toBeNull();
  });

  it('renvoie { duration: true } pour une saisie invalide', () => {
    expect(durationValidator(new FormControl('quinze minutes'))).toEqual({ duration: true });
  });
});
