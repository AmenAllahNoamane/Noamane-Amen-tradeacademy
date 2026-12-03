import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Level, LevelUpdate } from '../../../../core/models';
import { LevelFormComponent } from './level-form.component';

const LEVEL: Level = {
  _id: 'lvl2',
  number: 2,
  title: 'Intermédiaire',
  description: 'Construire votre méthode.',
  price: 890,
  yearlyPrice: 1340,
  features: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('LevelFormComponent', () => {
  let fixture: ComponentFixture<LevelFormComponent>;
  let component: LevelFormComponent;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LevelFormComponent] });
    fixture = TestBed.createComponent(LevelFormComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('level', LEVEL);
    fixture.detectChanges();
  });

  it('est pré-rempli avec les valeurs du niveau (@Input level)', () => {
    expect(component.form.getRawValue()).toEqual({
      title: 'Intermédiaire',
      description: 'Construire votre méthode.',
      price: 890,
      yearlyPrice: 1340,
    });
    expect(component.form.valid).toBeTrue();
  });

  it('refuse un tarif nul ou négatif (validateur positiveNumber)', () => {
    component.form.controls.price.setValue(0);
    expect(component.form.controls.price.hasError('positiveNumber')).toBeTrue();
    component.form.controls.yearlyPrice.setValue(-10);
    expect(component.form.controls.yearlyPrice.hasError('positiveNumber')).toBeTrue();
    expect(component.form.invalid).toBeTrue();

    component.form.controls.price.markAsTouched();
    fixture.detectChanges();
    expect(element.textContent).toContain('Le tarif 6 mois doit être un nombre strictement supérieur à 0.');
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBeTrue();
  });

  it('exige un titre et une description non vides', () => {
    component.form.controls.title.setValue('   ');
    component.form.controls.description.setValue('');
    expect(component.form.controls.title.invalid).toBeTrue();
    expect(component.form.controls.description.hasError('required')).toBeTrue();
  });

  it('n’émet pas save si le formulaire est invalide', () => {
    const save = jasmine.createSpy('save');
    component.save.subscribe(save);
    component.form.controls.price.setValue(0);
    component.submit();
    expect(save).not.toHaveBeenCalled();
    expect(component.form.controls.title.touched).toBeTrue(); // toutes les erreurs deviennent visibles
  });

  it('émet des valeurs nettoyées (@Output save)', () => {
    let emitted: LevelUpdate | undefined;
    component.save.subscribe((value) => (emitted = value));
    component.form.controls.title.setValue('  Intermédiaire+  ');
    component.form.controls.price.setValue(950);
    component.submit();
    expect(emitted).toEqual({ title: 'Intermédiaire+', description: 'Construire votre méthode.', price: 950, yearlyPrice: 1340 });
  });

  it('affiche sous le champ l’erreur `details` renvoyée par l’API', () => {
    fixture.componentRef.setInput('serverErrors', { price: 'Le prix doit être strictement supérieur à 0' });
    fixture.detectChanges();
    expect(component.form.controls.price.hasError('server')).toBeTrue();
    expect(element.textContent).toContain('Le prix doit être strictement supérieur à 0');
  });
});
