// Logique métier des leçons : lecture protégée (apprenant), CRUD et ordre (administrateur).
import { Lesson, Module, Progress, User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { nextOrder, reorderChildren } from '../utils/ordering.js';
import { deleteMediaFile } from '../utils/mediaStorage.js';
import { assertCanAccessLevel } from './access.service.js';
import { getModuleOrFail } from './module.service.js';

// Leçon par identifiant (document Mongoose), sinon 404.
export async function getLessonOrFail(id) {
  const lesson = await Lesson.findById(id);
  if (!lesson) {
    throw new ApiError(404, 'Leçon introuvable');
  }
  return lesson;
}

// Leçon + son module + sa formation (niveau peuplé), sinon 404.
async function getLessonContext(id) {
  const lesson = await getLessonOrFail(id);
  const mod = await Module.findById(lesson.module).populate({
    path: 'course',
    populate: { path: 'level', select: 'number title' },
  });
  if (!mod || !mod.course) {
    throw new ApiError(404, 'Leçon introuvable'); // leçon orpheline : ne devrait pas arriver
  }
  return { lesson, module: mod, course: mod.course };
}

// Point d'entrée UNIQUE de toutes les lectures protégées (leçon, jeton média, fichier, progression).
// Vérifie, dans l'ordre :
// 1. la leçon existe et sa formation est publiée (sinon 404, sauf pour l'administrateur) ;
// 2. l'inscription n'est pas expirée et le niveau acquis suffit (sinon 403 + code).
// Le compte actif et non supprimé est vérifié avant (requireAuth ou route média).
export async function getReadableLesson(user, lessonId) {
  const context = await getLessonContext(lessonId);
  const isAdmin = user.role === 'ADMIN';

  if (!context.course.isPublished && !isAdmin) {
    throw new ApiError(404, 'Leçon introuvable');
  }
  await assertCanAccessLevel(user, context.course.level.number);
  return context;
}

// Leçons précédente et suivante dans la formation ENTIÈRE (on passe d'un module au suivant).
// Toutes les leçons sont rangées dans une liste : modules par ordre, puis leçons par ordre.
async function getNavigation(courseId, lessonId) {
  const modules = await Module.find({ course: courseId }).sort({ order: 1 }).select('_id');
  const lessons = await Lesson.find({ module: { $in: modules.map((mod) => mod._id) } })
    .sort({ order: 1 })
    .select('_id module');

  const orderedIds = [];
  for (const mod of modules) {
    for (const lesson of lessons) {
      if (lesson.module.equals(mod._id)) orderedIds.push(lesson._id);
    }
  }

  const index = orderedIds.findIndex((id) => id.equals(lessonId));
  return {
    previousLessonId: index > 0 ? orderedIds[index - 1] : null,
    nextLessonId: index >= 0 && index < orderedIds.length - 1 ? orderedIds[index + 1] : null,
  };
}

// Mémorise la consultation d'une leçon par un apprenant :
// date de dernière consultation (Progress) + dernière leçon vue (reprise de lecture).
// upsert : crée la ligne de progression si elle n'existe pas encore.
// Renvoie la ligne de progression à jour.
async function recordLessonView(userId, lessonId) {
  await User.updateOne({ _id: userId }, { lastLessonViewed: lessonId });
  return Progress.findOneAndUpdate(
    { user: userId, lesson: lessonId },
    { lastViewedAt: new Date() },
    { upsert: true, returnDocument: 'after' }, // 'after' : renvoie la version modifiée
  );
}

// GET /lessons/:id — détail d'une leçon.
// Administrateur : tous les champs (dont les chemins de fichiers).
// Apprenant : jamais les chemins ; on enregistre aussi sa consultation.
export async function getLesson(user, id) {
  const { lesson, module: mod, course } = await getReadableLesson(user, id);
  const navigation = await getNavigation(course._id, lesson._id);

  const common = {
    hasVideo: Boolean(lesson.videoPath),
    hasPdf: Boolean(lesson.pdfPath),
    module: { _id: mod._id, title: mod.title },
    course: { _id: course._id, title: course.title, level: course.level.number },
    ...navigation,
  };

  if (user.role === 'ADMIN') {
    return { ...lesson.toJSON(), ...common };
  }

  const progress = await recordLessonView(user._id, lesson._id);
  return {
    _id: lesson._id,
    title: lesson.title,
    description: lesson.description,
    durationSeconds: lesson.durationSeconds,
    order: lesson.order,
    ...common,
    completed: progress.completed,
  };
}

// Création (ADMIN). Sans ordre fourni, la leçon est placée à la fin du module.
export async function createLesson(moduleId, data) {
  const mod = await getModuleOrFail(moduleId);
  const order = data.order ?? (await nextOrder(Lesson, { module: mod._id }));

  if (await Lesson.exists({ module: mod._id, order })) {
    throw new ApiError(409, 'Cet ordre est déjà utilisé dans le module', {
      order: 'Cet ordre est déjà utilisé',
    });
  }

  return Lesson.create({ ...data, module: mod._id, order });
}

// Modification partielle (ADMIN) : titre, description, durée.
export async function updateLesson(id, data) {
  const lesson = await getLessonOrFail(id);
  Object.assign(lesson, data);
  await lesson.save();
  return lesson;
}

// Suppression (ADMIN) : la leçon, ses fichiers sur le disque, ses lignes de progression,
// et la « dernière leçon vue » des apprenants qui pointaient vers elle.
export async function deleteLesson(id) {
  const lesson = await getLessonOrFail(id);
  await deleteMediaFile(lesson.videoPath);
  await deleteMediaFile(lesson.pdfPath);
  await Progress.deleteMany({ lesson: lesson._id });
  await User.updateMany({ lastLessonViewed: lesson._id }, { lastLessonViewed: null });
  await lesson.deleteOne();
}

// Réordonnancement (ADMIN) : lessonIds contient toutes les leçons du module dans le nouvel ordre.
export async function reorderLessons(moduleId, lessonIds) {
  const mod = await getModuleOrFail(moduleId);
  await reorderChildren(Lesson, { module: mod._id }, lessonIds, 'lessonIds');
  return Lesson.find({ module: mod._id }).sort({ order: 1 });
}
