import { FormControl } from '@angular/forms';

import { positiveNumberValidator } from './positive-number.validator';

describe('positiveNumberValidator', () => {
  const check = (value: unknown) => positiveNumberValidator(new FormControl(value));

  it('accepte un nombre strictement positif', () => {
    expect(check(450)).toBeNull();
    expect(check(0.5)).toBeNull();
  });

  it('refuse 0, un nombre négatif ou un texte', () => {
    expect(check(0)).toEqual({ positiveNumber: true });
    expect(check(-1)).toEqual({ positiveNumber: true });
    expect(check('abc')).toEqual({ positiveNumber: true });
  });

  it('laisse un champ vide à Validators.required', () => {
    expect(check(null)).toBeNull();
    expect(check('')).toBeNull();
  });
});
