import { ModuleWithLessons } from '../../../core/models';
import { locateLesson } from './lesson-navigation';

/** Fabrique un module minimal avec des leçons (identifiant = titre pour simplifier). */
function module(id: string, title: string, lessonIds: string[]): ModuleWithLessons {
  return {
    _id: id,
    course: 'course-1',
    title,
    order: 1,
    createdAt: '',
    updatedAt: '',
    lessons: lessonIds.map((lessonId, i) => ({
      _id: lessonId,
      title: `Titre ${lessonId}`,
      durationSeconds: 60,
      order: i + 1,
      hasVideo: true,
      hasPdf: false,
    })),
  };
}

describe('locateLesson', () => {
  const modules = [module('m1', 'Fondations', ['a', 'b']), module('m2', 'Configurations', []), module('m3', 'Cassures', ['c', 'd'])];

  it('numérote la leçon (module.leçon) et trouve ses voisines dans le module', () => {
    const position = locateLesson(modules, 'd');
    expect(position).toEqual({
      moduleNumber: 3,
      moduleTitle: 'Cassures',
      lessonNumber: 2,
      previous: { _id: 'c', number: '3.1', title: 'Titre c' },
      next: null, // dernière leçon de la formation
    });
  });

  it("passe d'un module au suivant (en sautant un module vide)", () => {
    expect(locateLesson(modules, 'b')?.next?._id).toBe('c');
    expect(locateLesson(modules, 'c')?.previous).toEqual({ _id: 'b', number: '1.2', title: 'Titre b' });
  });

  it("n'a pas de leçon précédente pour la première leçon", () => {
    const position = locateLesson(modules, 'a');
    expect(position?.previous).toBeNull();
    expect(position?.next?._id).toBe('b');
  });

  it('renvoie null si la leçon est absente du sommaire', () => {
    expect(locateLesson(modules, 'inconnue')).toBeNull();
    expect(locateLesson([], 'a')).toBeNull();
  });
});
