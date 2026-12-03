import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ModuleWithLessons } from '../../../../core/models';
import { ModuleAccordionComponent } from './module-accordion.component';

const MODULE: ModuleWithLessons = {
  _id: 'module-1',
  course: 'course-1',
  title: 'Supports et résistances',
  order: 1,
  createdAt: '',
  updatedAt: '',
  lessons: [
    { _id: 'lesson-1', title: 'Tracer des niveaux clés', durationSeconds: 900, order: 1, hasVideo: true, hasPdf: true, completed: true },
    { _id: 'lesson-2', title: 'Cassures et faux signaux', durationSeconds: 1020, order: 2, hasVideo: true, hasPdf: false, completed: false },
  ],
};

describe('ModuleAccordionComponent', () => {
  let fixture: ComponentFixture<ModuleAccordionComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    // provideRouter([]) : nécessaire aux liens routerLink du template.
    await TestBed.configureTestingModule({
      imports: [ModuleAccordionComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(ModuleAccordionComponent);
    element = fixture.nativeElement;
    fixture.componentRef.setInput('module', MODULE);
    fixture.componentRef.setInput('number', 2);
    fixture.detectChanges();
  });

  it('affiche les leçons avec numéro, durée, statut et lien vers /lessons/:id', () => {
    const links = element.querySelectorAll('a');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('/lessons/lesson-1');
    expect(element.textContent).toContain('Leçon 2.1');
    expect(element.textContent).toContain('15:00'); // pipe duration au format horloge
    expect(element.textContent).toContain('1/2'); // leçons terminées du module
    expect(links[1].textContent).toContain('Non vue');
  });

  it('masque les leçons quand expanded est faux', () => {
    fixture.componentRef.setInput('expanded', false);
    fixture.detectChanges();
    expect(element.querySelectorAll('a').length).toBe(0);
    expect(element.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('émet l’identifiant du module sur l’@Output toggle', () => {
    let emitted: string | undefined;
    fixture.componentInstance.toggle.subscribe((id) => (emitted = id));
    element.querySelector('button')?.click();
    expect(emitted).toBe('module-1');
  });

  it('met en avant la leçon ouverte dans le lecteur (aria-current)', () => {
    fixture.componentRef.setInput('currentLessonId', 'lesson-2');
    fixture.detectChanges();
    const links = element.querySelectorAll('a');
    expect(links[0].getAttribute('aria-current')).toBeNull();
    expect(links[1].getAttribute('aria-current')).toBe('page');
  });
});
