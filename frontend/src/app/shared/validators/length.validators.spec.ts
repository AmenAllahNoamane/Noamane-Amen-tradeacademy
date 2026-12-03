import { FormArray, FormControl } from '@angular/forms';

import { arrayLengthValidator, trimmedLengthValidator } from './length.validators';

describe('trimmedLengthValidator', () => {
  const validator = trimmedLengthValidator(3, 80);

  it('ignore un champ vide (laissé à Validators.required)', () => {
    expect(validator(new FormControl(''))).toBeNull();
  });

  it('compte la longueur sans les espaces de début et de fin', () => {
    expect(validator(new FormControl('  ab  '))).toEqual({ trimmedLength: { min: 3, max: 80, actual: 2 } });
    expect(validator(new FormControl('  abc  '))).toBeNull();
  });

  it('refuse un texte trop long', () => {
    expect(validator(new FormControl('x'.repeat(81)))?.['trimmedLength'].actual).toBe(81);
    expect(validator(new FormControl('x'.repeat(80)))).toBeNull();
  });
});

describe('arrayLengthValidator', () => {
  const validator = arrayLengthValidator(1, 8);
  const arrayOf = (count: number) => new FormArray(Array.from({ length: count }, () => new FormControl('abc')));

  it('refuse une liste vide ou de plus de 8 éléments', () => {
    expect(validator(arrayOf(0))).toEqual({ arrayLength: { min: 1, max: 8, actual: 0 } });
    expect(validator(arrayOf(9))?.['arrayLength'].actual).toBe(9);
  });

  it('accepte de 1 à 8 éléments', () => {
    expect(validator(arrayOf(1))).toBeNull();
    expect(validator(arrayOf(8))).toBeNull();
  });
});
