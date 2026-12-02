// Progression des apprenants (F04) : leçons terminées, pourcentage par formation, reprise.
// Règle métier : la progression n'est JAMAIS supprimée par une expiration ou un renouvellement
// (aucune de ces opérations ne touche à la collection Progress).
import { Course, Lesson, Level, Module, Progress } from '../models/index.js';
import { getCurrentEnrollment } from './access.service.js';
import { getReadableLesson } from './lesson.service.js';

// Enregistre l'état « terminée » d'une leçon (upsert : crée la ligne si elle n'existe pas).
async function setCompleted(user, lessonId, completed) {
  // Mêmes vérifications que la lecture : on ne peut pas terminer une leçon verrouillée.
  const { lesson } = await getReadableLesson(user, lessonId);
  return Progress.findOneAndUpdate(
    { user: user._id, lesson: lesson._id },
    { completed, completedAt: completed ? new Date() : null },
    { upsert: true, returnDocument: 'after' },
  );
}

// POST /lessons/:id/complete
export function markCompleted(user, lessonId) {
  return setCompleted(user, lessonId, true);
}

// DELETE /lessons/:id/complete
export function unmarkCompleted(user, lessonId) {
  return setCompleted(user, lessonId, false);
}

// Dernière leçon consultée (pour le bouton « Reprendre »), ou null si elle n'existe plus
// ou si sa formation a été masquée.
async function getLastLessonViewed(user) {
  if (!user.lastLessonViewed) return null;
  const lesson = await Lesson.findById(user.lastLessonViewed).select('title module');
  if (!lesson) return null;
  const mod = await Module.findById(lesson.module).populate('course', 'isPublished');
  if (!mod || !mod.course || !mod.course.isPublished) return null;
  return { _id: lesson._id, title: lesson.title, courseId: mod.course._id };
}

// GET /progress — progression par formation de l'apprenant connecté.
// Formations listées : publiées, de niveau ≤ niveau acquis (accès cumulatif).
// Si l'inscription a expiré, les formations restent listées (isLocked: true) avec leur
// progression : l'apprenant la retrouvera intacte après renouvellement.
export async function getMyProgress(user) {
  const enrollment = await getCurrentEnrollment(user._id);
  const acquiredLevel = enrollment && enrollment.level ? enrollment.level.number : 0;
  const isExpired = Boolean(enrollment) && enrollment.endDate < new Date();

  const levels = await Level.find({ number: { $lte: acquiredLevel } }).select('_id');
  const courses = await Course.find({ level: { $in: levels.map((level) => level._id) }, isPublished: true })
    .populate('level', 'number title')
    .lean();
  courses.sort((a, b) => a.level.number - b.level.number || a.title.localeCompare(b.title, 'fr'));

  // Toutes les leçons de ces formations, en 2 requêtes (modules puis leçons).
  const modules = await Module.find({ course: { $in: courses.map((course) => course._id) } }).select('course');
  const lessons = await Lesson.find({ module: { $in: modules.map((mod) => mod._id) } }).select('module');

  // Leçons terminées par l'apprenant.
  const done = await Progress.find({
    user: user._id,
    completed: true,
    lesson: { $in: lessons.map((lesson) => lesson._id) },
  }).select('lesson');
  const completedIds = new Set(done.map((progress) => progress.lesson.toString()));

  // Correspondance module → formation, pour rattacher chaque leçon à sa formation.
  const courseOfModule = new Map(modules.map((mod) => [mod._id.toString(), mod.course.toString()]));

  const items = courses.map((course) => {
    const courseLessons = lessons.filter(
      (lesson) => courseOfModule.get(lesson.module.toString()) === course._id.toString(),
    );
    const totalLessons = courseLessons.length;
    const completedLessons = courseLessons.filter((lesson) => completedIds.has(lesson._id.toString())).length;
    return {
      course: { _id: course._id, title: course.title, level: course.level },
      completedLessons,
      totalLessons,
      // Pourcentage arrondi à l'entier ; 0 % pour une formation encore vide.
      percent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
      isLocked: isExpired,
    };
  });

  return { courses: items, lastLessonViewed: await getLastLessonViewed(user) };
}
