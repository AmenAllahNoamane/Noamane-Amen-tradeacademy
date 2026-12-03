// Logique métier des modules (chapitres d'une formation) : liste avec leçons, CRUD, ordre.
import { Module, Lesson, Progress } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { nextOrder, reorderChildren } from '../utils/ordering.js';
import { getCourse } from './course.service.js';
import { assertCanAccessLevel } from './access.service.js';

// Résumé d'une leçon dans la liste des modules.
// Les chemins des fichiers ne sont JAMAIS envoyés à un non-administrateur :
// on indique seulement si une vidéo / un PDF existe (hasVideo, hasPdf).
function toLessonSummary(lesson, user, completedIds) {
  const summary = {
    _id: lesson._id,
    title: lesson.title,
    durationSeconds: lesson.durationSeconds,
    order: lesson.order,
    hasVideo: Boolean(lesson.videoPath),
    hasPdf: Boolean(lesson.pdfPath),
  };
  if (user && user.role === 'ADMIN') {
    summary.description = lesson.description;
    summary.videoPath = lesson.videoPath;
    summary.pdfPath = lesson.pdfPath;
  }
  if (completedIds) {
    summary.completed = completedIds.has(lesson._id.toString());
  }
  return summary;
}

// GET /courses/:courseId/modules — modules triés par ordre, chacun avec ses leçons triées.
// Mêmes règles d'accès que la lecture d'une leçon (le sommaire fait partie du contenu payant) :
// 1. getCourse : formation publiée (sinon 404, sauf ADMIN) ;
// 2. assertCanAccessLevel : inscription non expirée (sinon 403 ENROLLMENT_EXPIRED) et niveau acquis
//    suffisant (sinon 403 LEVEL_LOCKED). L'ADMIN passe toujours.
// Le compte actif et non supprimé est vérifié avant, par requireAuth (route).
export async function listModules(user, courseId) {
  const course = await getCourse(user, courseId);
  await assertCanAccessLevel(user, course.level.number);

  const modules = await Module.find({ course: course._id }).sort({ order: 1 }).lean();
  const moduleIds = modules.map((mod) => mod._id);
  // Une seule requête pour toutes les leçons de la formation.
  const lessons = await Lesson.find({ module: { $in: moduleIds } }).sort({ order: 1 }).lean();

  // Apprenant : ensemble des leçons qu'il a terminées (collection Progress).
  let completedIds = null;
  if (user && user.role === 'STUDENT') {
    const done = await Progress.find({
      user: user._id,
      lesson: { $in: lessons.map((lesson) => lesson._id) },
      completed: true,
    }).select('lesson');
    completedIds = new Set(done.map((progress) => progress.lesson.toString()));
  }

  const modulesWithLessons = modules.map((mod) => ({
    ...mod,
    lessons: lessons
      .filter((lesson) => lesson.module.equals(mod._id)) // equals : comparaison de deux ObjectId
      .map((lesson) => toLessonSummary(lesson, user, completedIds)),
  }));

  return { course, modules: modulesWithLessons };
}

// Module par identifiant, sinon 404.
export async function getModuleOrFail(id) {
  const mod = await Module.findById(id);
  if (!mod) {
    throw new ApiError(404, 'Module introuvable');
  }
  return mod;
}

// Création (ADMIN). Sans ordre fourni, le module est placé à la fin.
export async function createModule(user, courseId, data) {
  const course = await getCourse(user, courseId); // 404 si la formation n'existe pas
  const order = data.order ?? (await nextOrder(Module, { course: course._id }));

  // Message clair plutôt que l'erreur générique de l'index unique.
  if (await Module.exists({ course: course._id, order })) {
    throw new ApiError(409, 'Cet ordre est déjà utilisé dans la formation', {
      order: 'Cet ordre est déjà utilisé',
    });
  }

  return Module.create({ course: course._id, title: data.title, order });
}

// Modification du titre (ADMIN).
export async function updateModule(id, data) {
  const mod = await getModuleOrFail(id);
  mod.title = data.title;
  await mod.save();
  return mod;
}

// Suppression (ADMIN) : interdite si le module contient encore des leçons.
export async function deleteModule(id) {
  const mod = await getModuleOrFail(id);
  const lessonCount = await Lesson.countDocuments({ module: mod._id });
  if (lessonCount > 0) {
    throw new ApiError(409, 'Impossible de supprimer un module qui contient des leçons');
  }
  await mod.deleteOne();
}

// Réordonnancement (ADMIN) : moduleIds contient tous les modules de la formation dans le nouvel ordre.
export async function reorderModules(user, courseId, moduleIds) {
  const course = await getCourse(user, courseId);
  await reorderChildren(Module, { course: course._id }, moduleIds, 'moduleIds');
  return Module.find({ course: course._id }).sort({ order: 1 });
}
