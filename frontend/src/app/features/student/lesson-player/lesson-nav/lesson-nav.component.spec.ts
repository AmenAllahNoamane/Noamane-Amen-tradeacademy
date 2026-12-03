import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LessonNavComponent } from './lesson-nav.component';

describe('LessonNavComponent', () => {
  let fixture: ComponentFixture<LessonNavComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonNavComponent],
      providers: [provideRouter([])], // nécessaire aux routerLink
    }).compileComponents();
    fixture = TestBed.createComponent(LessonNavComponent);
    element = fixture.nativeElement;
  });

  it('affiche les liens vers les leçons précédente et suivante', () => {
    fixture.componentRef.setInput('previous', { _id: 'l-23', number: '2.3', title: 'Doubles sommets et creux' });
    fixture.componentRef.setInput('next', { _id: 'l-32', number: '3.2', title: 'Faux départs et pièges' });
    fixture.detectChanges();

    const links = element.querySelectorAll('a');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('/lessons/l-23');
    expect(links[0].textContent).toContain('Précédente');
    expect(links[0].textContent).toContain('2.3 · Doubles sommets et creux');
    expect(links[1].getAttribute('href')).toBe('/lessons/l-32');
    expect(links[1].textContent).toContain('Suivante');
  });

  it("n'affiche aucun lien « Précédente » pour la première leçon", () => {
    fixture.componentRef.setInput('next', { _id: 'l-12', number: '1.2', title: 'Bougies' });
    fixture.detectChanges();

    const links = element.querySelectorAll('a');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('rel')).toBe('next');
    expect(element.textContent).not.toContain('Précédente');
  });
});
