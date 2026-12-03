import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModuleWithLessons } from '../../../../core/models';
import { LessonMove, ModuleBlockComponent } from './module-block.component';

describe('ModuleBlockComponent', () => {
  let fixture: ComponentFixture<ModuleBlockComponent>;

  const module: ModuleWithLessons = {
    _id: 'm1',
    course: 'c1',
    title: 'Cassures',
    order: 3,
    createdAt: '',
    updatedAt: '',
    lessons: [
      { _id: 'l1', title: 'Les cassures de range', durationSeconds: 750, order: 1, hasVideo: true, hasPdf: false },
      { _id: 'l2', title: 'Faux départs et pièges', durationSeconds: 0, order: 2, hasVideo: false, hasPdf: true },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ModuleBlockComponent] }).compileComponents();
    fixture = TestBed.createComponent(ModuleBlockComponent);
    fixture.componentRef.setInput('module', module);
    fixture.componentRef.setInput('position', 2); // 3e module
    fixture.detectChanges();
  });

  function button(label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  it('numérote le module et ses leçons, durée au format horloge ou « sans vidéo »', () => {
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Module 3 · Cassures');
    expect(text).toContain('3.1 · Les cassures de range');
    expect(text).toContain('12:30');
    expect(text).toContain('sans vidéo');
  });

  it('émet moveLesson avec la position et le sens', () => {
    let emitted: LessonMove | undefined;
    fixture.componentInstance.moveLesson.subscribe((move: LessonMove) => (emitted = move));
    button('Monter la leçon Faux départs et pièges').click();
    expect(emitted).toEqual({ index: 1, delta: -1 });
  });

  it('désactive « monter » sur la première leçon', () => {
    expect(button('Monter la leçon Les cassures de range').disabled).toBeTrue();
  });

  it('émet selectLesson au clic sur une leçon', () => {
    let selected: string | undefined;
    fixture.componentInstance.selectLesson.subscribe((id: string) => (selected = id));
    (fixture.nativeElement.querySelectorAll('li button')[0] as HTMLButtonElement).click();
    expect(selected).toBe('l1');
  });
});
