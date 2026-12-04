import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Course, CourseCardItem } from '../../../core/models';
import { CourseCardComponent } from './course-card.component';

/** Formation de test (seuls les champs utiles à la carte sont importants). */
function makeCourse(levelNumber: 1 | 2 | 3 = 2): Course {
  return {
    _id: 'course-1',
    title: 'Analyse technique',
    description: 'Supports, résistances et indicateurs.',
    level: { _id: 'level-' + levelNumber, number: levelNumber, title: 'Niveau', price: 890 },
    isPublished: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

function makeItem(changes: Partial<CourseCardItem> = {}): CourseCardItem {
  return { course: makeCourse(), completedLessons: 2, totalLessons: 4, percent: 50, status: 'started', ...changes };
}

describe('CourseCardComponent', () => {
  let fixture: ComponentFixture<CourseCardComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CourseCardComponent] }).compileComponents();
    fixture = TestBed.createComponent(CourseCardComponent);
    element = fixture.nativeElement;
  });

  /** Fournit l'@Input item (comme le ferait le parent) puis met à jour l'affichage. */
  function render(item: CourseCardItem): void {
    fixture.componentRef.setInput('item', item);
    fixture.detectChanges();
  }

  it('affiche les données reçues en @Input : titre, niveau, leçons et progression', () => {
    render(makeItem());

    expect(element.querySelector('h3')?.textContent).toContain('Analyse technique');
    expect(element.textContent).toContain('N2 Intermédiaire'); // pipe levelLabel
    expect(element.textContent).toContain('4 leçons');
    expect(element.textContent).toContain('2/4 terminées');
    expect(element.textContent).toContain('En cours'); // StatusBadge + pipe statusLabel
    expect(element.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('50');
  });

  it('adapte le bouton à l’avancement (Commencer / Continuer / Revoir)', () => {
    render(makeItem({ status: 'not_started', completedLessons: 0, percent: 0 }));
    expect(element.querySelector('button')?.textContent).toContain('Commencer');

    render(makeItem({ status: 'completed', completedLessons: 4, percent: 100 }));
    expect(element.querySelector('button')?.textContent).toContain('Revoir');
  });

  it('émet l’identifiant de la formation sur l’@Output open', () => {
    render(makeItem());
    let emitted: string | undefined;
    fixture.componentInstance.open.subscribe((id) => (emitted = id));

    element.querySelector('button')?.click();

    expect(emitted).toBe('course-1');
  });

  it('affiche l’état verrouillé : cadenas, message du niveau, pas de barre de progression', () => {
    render(makeItem({ course: makeCourse(3), status: 'locked', completedLessons: 0, totalLessons: 0, percent: 0 }));

    expect(element.textContent).toContain('Verrouillée');
    expect(element.textContent).toContain('Inclus dans le niveau Avancé.');
    expect(element.querySelector('[role="progressbar"]')).toBeNull();
    expect(element.querySelector('article')?.getAttribute('aria-label')).toContain('(verrouillée)');
  });

  it('affiche le cadenas seulement quand la formation est verrouillée', () => {
    // Le cadenas est le <svg> qui contient un <rect> (corps) et un <path> (anse).
    const lockIcon = () => element.querySelector('svg rect');

    render(makeItem({ status: 'locked' }));
    expect(lockIcon()).not.toBeNull();

    render(makeItem({ status: 'started' }));
    expect(lockIcon()).toBeNull();
  });

  it('n’émet pas open quand la formation est verrouillée', () => {
    render(makeItem({ status: 'locked' }));
    const openSpy = jasmine.createSpy('open');
    fixture.componentInstance.open.subscribe(openSpy);

    // Le seul bouton d'une carte verrouillée est « Demander l'accès ».
    element.querySelector('button')?.click();

    expect(openSpy).not.toHaveBeenCalled();
  });

  it('émet la formation sur l’@Output requestAccess depuis une carte verrouillée', () => {
    const item = makeItem({ course: makeCourse(3), status: 'locked' });
    render(item);
    let emitted: Course | undefined;
    fixture.componentInstance.requestAccess.subscribe((course) => (emitted = course));

    element.querySelector('button')?.click();

    expect(emitted).toBe(item.course);
  });

  it('indique l’expiration de l’accès quand accessExpired est vrai', () => {
    fixture.componentRef.setInput('accessExpired', true);
    render(makeItem({ status: 'locked' }));

    expect(element.textContent).toContain('Votre accès a expiré.');
    expect(element.querySelector('button')?.textContent).toContain('Renouveler mon accès');
  });
});
