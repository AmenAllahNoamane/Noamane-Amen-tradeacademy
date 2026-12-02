// Logique métier des formations (CRUD + visibilité selon l'utilisateur).
// Visibilité :
// - ADMIN : toutes les formations, publiées ou non ;
// - visiteur anonyme : formations publiées uniquement ;
// - STUDENT : formations publiées + champ calculé `isLocked` (niveau trop élevé ou inscription expirée).
import { Course, Level, Module } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { getAccessibleLevel } from './access.service.js';

// Champs du niveau renvoyés avec chaque formation.
const LEVEL_FIELDS = 'number title price';

function isAdmin(user) {
  return Boolean(user) && user.role === 'ADMIN';
}

// Échappe les caractères spéciaux d'une expression régulière :
// la recherche "C++" doit chercher le texte "C++", pas interpréter "+".
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Convertit un numéro de niveau (1 à 3) en document Level.
async function findLevelByNumber(number) {
  const level = await Level.findOne({ number });
  if (!level) {
    throw new ApiError(400, 'Niveau introuvable', { level: `Le niveau ${number} n'existe pas` });
  }
  return level;
}

// Ajoute `isLocked` pour un apprenant : verrouillée si son niveau accessible est inférieur
// à celui de la formation (accès cumulatif ; 0 si inscription expirée ou absente).
function withLock(course, accessibleLevel) {
  return { ...course, isLocked: course.level.number > accessibleLevel };
}

// Liste des formations. filters = { level?, published?, search? } (déjà validés par zod).
export async function listCourses(user, filters = {}) {
  const query = {};

  if (filters.level) {
    const level = await Level.findOne({ number: filters.level });
    if (!level) return []; // niveau absent de la base : aucune formation
    query.level = level._id;
  }

  if (filters.search) {
    // Recherche dans le titre, insensible à la casse (option "i").
    query.title = { $regex: escapeRegex(filters.search), $options: 'i' };
  }

  if (isAdmin(user)) {
    if (filters.published !== undefined) query.isPublished = filters.published;
  } else {
    query.isPublished = true; // les non-administrateurs ne voient que les formations publiées
  }

  // lean() : objets JavaScript simples (plus légers) auxquels on peut ajouter isLocked.
  const courses = await Course.find(query).populate('level', LEVEL_FIELDS).lean();

  // Tri par numéro de niveau puis par titre (ordre alphabétique français).
  courses.sort((a, b) => a.level.number - b.level.number || a.title.localeCompare(b.title, 'fr'));

  if (user && user.role === 'STUDENT') {
    const accessibleLevel = await getAccessibleLevel(user);
    return courses.map((course) => withLock(course, accessibleLevel));
  }
  return courses;
}

// Détail d'une formation + nombre de modules.
export async function getCourse(user, id) {
  const course = await Course.findById(id).populate('level', LEVEL_FIELDS).lean();

  // Une formation non publiée est invisible (404) pour tout le monde sauf l'administrateur.
  if (!course || (!course.isPublished && !isAdmin(user))) {
    throw new ApiError(404, 'Formation introuvable');
  }

  course.moduleCount = await Module.countDocuments({ course: course._id });

  if (user && user.role === 'STUDENT') {
    const accessibleLevel = await getAccessibleLevel(user);
    return withLock(course, accessibleLevel);
  }
  return course;
}

// Création (ADMIN). data.level est un numéro, converti en identifiant de Level.
export async function createCourse(data) {
  const level = await findLevelByNumber(data.level);
  const course = await Course.create({ ...data, level: level._id });
  await course.populate('level', LEVEL_FIELDS);
  return course;
}

// Modification partielle (ADMIN). Publier / masquer = envoyer isPublished.
export async function updateCourse(id, data) {
  const course = await Course.findById(id);
  if (!course) {
    throw new ApiError(404, 'Formation introuvable');
  }

  const changes = { ...data };
  if (data.level !== undefined) {
    const level = await findLevelByNumber(data.level);
    changes.level = level._id;
  }

  Object.assign(course, changes);
  await course.save(); // relance les validateurs Mongoose
  await course.populate('level', LEVEL_FIELDS);
  return course;
}

// Suppression (ADMIN). Règle F06 : interdite si la formation contient des modules.
export async function deleteCourse(id) {
  const course = await Course.findById(id);
  if (!course) {
    throw new ApiError(404, 'Formation introuvable');
  }

  const moduleCount = await Module.countDocuments({ course: course._id });
  if (moduleCount > 0) {
    throw new ApiError(409, 'Impossible de supprimer une formation qui contient des modules');
  }

  await course.deleteOne();
}
