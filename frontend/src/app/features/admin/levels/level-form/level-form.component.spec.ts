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
  features: ['Price action', 'Plan de trading guidé'],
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
      features: ['Price action', 'Plan de trading guidé'],
    });
    expect(component.features.length).toBe(2);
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
    expect(emitted).toEqual({
      title: 'Intermédiaire+',
      description: 'Construire votre méthode.',
      price: 950,
      yearlyPrice: 1340,
      features: ['Price action', 'Plan de trading guidé'],
    });
  });

  it('affiche sous le champ l’erreur `details` renvoyée par l’API', () => {
    fixture.componentRef.setInput('serverErrors', { price: 'Le prix doit être strictement supérieur à 0' });
    fixture.detectChanges();
    expect(component.form.controls.price.hasError('server')).toBeTrue();
    expect(element.textContent).toContain('Le prix doit être strictement supérieur à 0');
  });

  describe('points forts (FormArray)', () => {
    it('ajoute un point fort vide, obligatoire, et en limite le nombre à 8', () => {
      component.addFeature();
      expect(component.features.length).toBe(3);
      expect(component.features.at(2).hasError('required')).toBeTrue();
      expect(component.form.invalid).toBeTrue();

      for (let i = 0; i < 10; i++) component.addFeature();
      expect(component.features.length).toBe(8);
    });

    it('applique la règle de 3 à 80 caractères (sans compter les espaces)', () => {
      const control = component.features.at(0);
      control.setValue('  ab  ');
      expect(control.hasError('trimmedLength')).toBeTrue();
      control.setValue('x'.repeat(81));
      expect(control.hasError('trimmedLength')).toBeTrue();
      control.setValue('abc');
      expect(control.valid).toBeTrue();
    });

    it('supprime un point fort mais en garde toujours au moins un', () => {
      component.removeFeature(0);
      expect(component.features.getRawValue()).toEqual(['Plan de trading guidé']);
      component.removeFeature(0);
      expect(component.features.length).toBe(1);
    });

    it('réordonne les points forts (monter / descendre) et émet cet ordre', () => {
      component.moveFeature(1, -1);
      expect(component.features.getRawValue()).toEqual(['Plan de trading guidé', 'Price action']);
      component.moveFeature(0, -1); // déjà en tête : rien ne change
      expect(component.features.getRawValue()).toEqual(['Plan de trading guidé', 'Price action']);

      let emitted: LevelUpdate | undefined;
      component.save.subscribe((value) => (emitted = value));
      component.submit();
      expect(emitted?.features).toEqual(['Plan de trading guidé', 'Price action']);
    });

    it('affiche l’erreur API « features.1 » sous le 2e point fort', () => {
      fixture.componentRef.setInput('serverErrors', { 'features.1': 'Un point fort doit contenir au moins 3 caractères' });
      fixture.detectChanges();
      expect(component.features.at(1).hasError('server')).toBeTrue();
      expect(element.textContent).toContain('Un point fort doit contenir au moins 3 caractères');
    });

    it('affiche les points forts saisis dans l’aperçu', () => {
      component.features.at(0).setValue('  Vidéos HD  ');
      fixture.detectChanges();
      const preview = element.querySelector('[aria-label="Aperçu des points forts"]');
      expect(preview?.textContent).toContain('Vidéos HD');
      expect(preview?.textContent).toContain('Plan de trading guidé');
    });
  });
});
