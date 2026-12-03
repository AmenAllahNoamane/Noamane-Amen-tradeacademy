import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatCardComponent } from './stat-card.component';

describe('StatCardComponent', () => {
  let fixture: ComponentFixture<StatCardComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [StatCardComponent] });
    fixture = TestBed.createComponent(StatCardComponent);
    element = fixture.nativeElement as HTMLElement;
  });

  it('affiche le libellé, la valeur, l’unité et la précision reçus en @Input', () => {
    fixture.componentRef.setInput('label', 'Progression globale');
    fixture.componentRef.setInput('value', 42);
    fixture.componentRef.setInput('unit', '%');
    fixture.componentRef.setInput('hint', '12 / 30 leçons');
    fixture.detectChanges();

    const text = element.textContent ?? '';
    expect(text).toContain('Progression globale');
    expect(text).toContain('42');
    expect(text).toContain('%');
    expect(text).toContain('12 / 30 leçons');
  });

  it('n’affiche ni unité ni précision quand elles ne sont pas fournies', () => {
    fixture.componentRef.setInput('label', 'Formations terminées');
    fixture.componentRef.setInput('value', 3);
    fixture.detectChanges();

    // Seulement 2 paragraphes : le libellé et la valeur.
    expect(element.querySelectorAll('p').length).toBe(2);
    expect(element.querySelector('span')).toBeNull();
  });

  it('avec [animated], garde la valeur finale lisible par les lecteurs d’écran', () => {
    spyOn(window, 'matchMedia').and.returnValue({ matches: true } as MediaQueryList); // reduced-motion
    fixture.componentRef.setInput('label', 'Apprenants');
    fixture.componentRef.setInput('value', 312);
    fixture.componentRef.setInput('animated', true);
    fixture.detectChanges();

    expect(element.querySelector('[aria-hidden="true"]')?.textContent).toBe('312');
    expect(element.querySelector('.sr-only')?.textContent?.trim()).toBe('312');
  });
});
