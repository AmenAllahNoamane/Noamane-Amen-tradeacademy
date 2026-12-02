// Module (chapitre) d'une formation (collection Module).
// Nommé CourseModule pour ne pas confondre avec les NgModule d'Angular.
import { Course } from './course.model';
import { LessonSummary } from './lesson.model';

export interface CourseModule {
  _id: string;
  /** Identifiant de la formation. */
  course: string;
  title: string;
  /** Ordre d'affichage dans la formation (≥ 1). */
  order: number;
  createdAt: string;
  updatedAt: string;
}

/** Module avec ses leçons triées. */
export interface ModuleWithLessons extends CourseModule {
  lessons: LessonSummary[];
}

/** GET /courses/:courseId/modules : formation + modules. */
export interface CourseModules {
  course: Course;
  modules: ModuleWithLessons[];
}

/** POST /courses/:courseId/modules (order facultatif : à la fin par défaut). */
export interface ModuleInput {
  title: string;
  order?: number;
}
