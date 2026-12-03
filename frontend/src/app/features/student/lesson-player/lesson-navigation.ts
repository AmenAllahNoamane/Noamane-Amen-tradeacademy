import { ModuleWithLessons } from '../../../core/models';

/** Lien vers une autre leçon : identifiant + numéro (« 2.3 ») + titre. */
export interface LessonLink {
  _id: string;
  /** Numéro « module.leçon », ex. « 2.3 ». */
  number: string;
  title: string;
}

/** Position d'une leçon dans sa formation. */
export interface LessonPosition {
  /** Numéro du module (1, 2, 3…) et titre. */
  moduleNumber: number;
  moduleTitle: string;
  /** Numéro de la leçon dans son module (1, 2…). */
  lessonNumber: number;
  previous: LessonLink | null;
  next: LessonLink | null;
}

/**
 * Situe une leçon dans le sommaire (modules triés, leçons triées) et trouve ses voisines.
 * Les leçons de TOUS les modules sont mises bout à bout : la « suivante » de la dernière leçon
 * d'un module est la première du module suivant (même règle que le backend, GET /lessons/:id).
 * Fonction PURE (aucune dépendance Angular) : facile à tester.
 * Renvoie null si la leçon n'est pas dans le sommaire (sommaire pas encore chargé, par exemple).
 */
export function locateLesson(modules: readonly ModuleWithLessons[], lessonId: string): LessonPosition | null {
  // 1. Liste à plat de toutes les leçons avec leur numérotation.
  const flat = modules.flatMap((module, moduleIndex) =>
    module.lessons.map((lesson, lessonIndex) => ({
      link: { _id: lesson._id, number: `${moduleIndex + 1}.${lessonIndex + 1}`, title: lesson.title },
      moduleNumber: moduleIndex + 1,
      moduleTitle: module.title,
      lessonNumber: lessonIndex + 1,
    })),
  );

  // 2. Position de la leçon courante, puis ses voisines immédiates.
  const index = flat.findIndex((item) => item.link._id === lessonId);
  if (index === -1) return null;

  const current = flat[index];
  return {
    moduleNumber: current.moduleNumber,
    moduleTitle: current.moduleTitle,
    lessonNumber: current.lessonNumber,
    previous: index > 0 ? flat[index - 1].link : null,
    next: index < flat.length - 1 ? flat[index + 1].link : null,
  };
}
