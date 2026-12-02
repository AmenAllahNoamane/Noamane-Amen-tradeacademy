// Logique métier des niveaux. Les 3 niveaux sont fixes (créés par le seed) :
// on peut les lire et les modifier, mais ni en créer ni en supprimer.
import { Level, Course, Module, Lesson } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

// Compte le contenu PUBLIÉ d'un niveau : ses formations, puis les leçons de leurs modules.
// Ces nombres sont calculés à chaque appel (jamais stockés) pour rester toujours exacts.
async function countPublishedContent(levelId) {
  const courseIds = await Course.find({ level: levelId, isPublished: true }).distinct('_id');
  const moduleIds = await Module.find({ course: { $in: courseIds } }).distinct('_id');
  const lessonCount = await Lesson.countDocuments({ module: { $in: moduleIds } });
  return { courseCount: courseIds.length, lessonCount };
}

// Liste des niveaux, du 1 au 3, avec leurs compteurs pour la landing page :
// - courseCount / lessonCount : contenu propre au niveau ;
// - totalLessonCount : leçons cumulées (accès cumulatif : le niveau 2 inclut le niveau 1).
export async function listLevels() {
  const levels = await Level.find().sort({ number: 1 }).lean();

  let totalLessonCount = 0;
  for (const level of levels) {
    const counts = await countPublishedContent(level._id);
    totalLessonCount += counts.lessonCount;
    Object.assign(level, counts, { totalLessonCount });
  }
  return levels;
}

// Un niveau par son identifiant (404 s'il n'existe pas).
export async function getLevel(id) {
  const level = await Level.findById(id); // id mal formé → CastError → 400
  if (!level) {
    throw new ApiError(404, 'Niveau introuvable');
  }
  return level;
}

// Modification du titre, de la description, des prix et/ou des points forts.
export async function updateLevel(id, data) {
  const level = await getLevel(id);
  Object.assign(level, data); // copie les champs validés par zod dans le document
  await level.save(); // save() relance les validateurs Mongoose (prix > 0)
  return level;
}
