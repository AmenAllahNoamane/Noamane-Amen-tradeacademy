// Logique métier de la gestion des apprenants par l'administrateur (F05).
// Toutes les fonctions ne visent QUE les apprenants (role STUDENT) non supprimés :
// un compte ADMIN ou supprimé répond 404, comme s'il n'existait pas.
// Ainsi, l'admin ne peut ni se désactiver, ni se supprimer, ni réinitialiser un autre admin.
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/regex.js';
import { generateTemporaryPassword } from '../utils/password.js';
import { createEnrollment, listEnrollments, getLatestEnrollments } from './enrollment.service.js';

const EMAIL_TAKEN = 'Cet e-mail est déjà utilisé';

// Apprenant non supprimé par son identifiant, sinon 404. Utilisé aussi par les routes d'inscription.
export async function getStudentOrFail(id) {
  // id mal formé → CastError → 400 (errorHandler)
  const student = await User.findOne({ _id: id, role: 'STUDENT', deletedAt: null });
  if (!student) {
    throw new ApiError(404, 'Apprenant introuvable');
  }
  return student;
}

// 409 si l'e-mail appartient déjà à un AUTRE compte (supprimé ou admin compris : l'index est unique).
async function assertEmailAvailable(email, excludeId) {
  if (!(await isEmailAvailable(email, excludeId))) {
    throw new ApiError(409, EMAIL_TAKEN, { email: EMAIL_TAKEN });
  }
}

// Vrai si aucun compte n'utilise cet e-mail (en ignorant le compte excludeId).
export async function isEmailAvailable(email, excludeId) {
  const filter = { email };
  if (excludeId) filter._id = { $ne: excludeId }; // $ne : « différent de »
  const existing = await User.exists(filter);
  return !existing;
}

// Statut affiché pour un apprenant (un seul statut, pour des filtres sans recouvrement) :
// - inactive : compte désactivé par l'admin ;
// - expired  : compte actif mais inscription la plus récente expirée ;
// - active   : compte actif, inscription en cours (ou pas encore d'inscription).
// Exportée : réutilisée par stats.service (compteurs du tableau de bord).
export function computeStatus(user, enrollment) {
  if (!user.isActive) return 'inactive';
  if (enrollment && enrollment.isExpired) return 'expired';
  return 'active';
}

// Liste paginée des apprenants. filters = { search?, level?, status?, page, limit } (validés par zod).
//
// Choix : la recherche texte est faite par MongoDB, mais les filtres level et status dépendent
// de l'inscription la plus récente (une autre collection). Plutôt qu'une agrégation $lookup
// difficile à lire, on charge les apprenants trouvés + leurs inscriptions, on filtre en
// JavaScript, PUIS on découpe la page. La pagination vient forcément APRÈS le filtrage,
// sinon `total` et le contenu des pages seraient faux. Suffisant pour quelques centaines d'apprenants.
export async function listStudents(filters) {
  const query = { role: 'STUDENT', deletedAt: null };

  if (filters.search) {
    // Prénom, nom OU e-mail contenant le texte, insensible à la casse.
    const regex = { $regex: escapeRegex(filters.search), $options: 'i' };
    query.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
  }

  const students = await User.find(query).sort({ createdAt: -1 }); // plus récents d'abord
  const latestByUser = await getLatestEnrollments(students.map((student) => student._id));

  // Chaque ligne : l'apprenant + son inscription la plus récente (ou null) + son statut.
  let items = students.map((student) => {
    const enrollment = latestByUser.get(student.id) ?? null;
    return { ...student.toJSON(), enrollment, status: computeStatus(student, enrollment) };
  });

  if (filters.level) {
    items = items.filter((item) => item.enrollment && item.enrollment.level.number === filters.level);
  }
  if (filters.status) {
    items = items.filter((item) => item.status === filters.status);
  }

  // Pagination : page 1 = éléments 0 à limit-1, page 2 = limit à 2*limit-1, etc.
  const { page, limit } = filters;
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    total: items.length,
    page,
    limit,
  };
}

// Détail d'un apprenant + historique complet de ses inscriptions.
export async function getStudent(id) {
  const student = await getStudentOrFail(id);
  const enrollments = await listEnrollments(student._id);
  return { ...student.toJSON(), enrollments };
}

// Création d'un apprenant et de sa première inscription.
// Renvoie le mot de passe temporaire EN CLAIR une seule fois : seul son hash est enregistré.
export async function createStudent(data) {
  const { level, startDate, durationMonths, ...identity } = data;
  await assertEmailAvailable(identity.email);

  const temporaryPassword = generateTemporaryPassword();
  const user = await User.create({
    ...identity,
    passwordHash: await User.hashPassword(temporaryPassword),
    role: 'STUDENT',
    mustChangePassword: true, // il devra choisir son propre mot de passe à la 1re connexion
  });

  // Pas de transaction (MongoDB local sans replica set) : si l'inscription échoue
  // (ex. niveau absent), on supprime le compte pour ne pas laisser d'apprenant orphelin.
  let enrollment;
  try {
    enrollment = await createEnrollment(user._id, { level, startDate, durationMonths });
  } catch (err) {
    await user.deleteOne();
    throw err;
  }

  return { user: user.toJSON(), enrollment, temporaryPassword };
}

// Modification partielle (identité et/ou activation du compte).
export async function updateStudent(id, data) {
  const student = await getStudentOrFail(id);
  if (data.email !== undefined) {
    await assertEmailAvailable(data.email, student._id);
  }
  Object.assign(student, data);
  await student.save(); // relance les validateurs Mongoose
  return student;
}

// Suppression LOGIQUE : le document reste en base (historique des inscriptions conservé),
// mais le compte ne peut plus se connecter (auth vérifie deletedAt et isActive).
export async function deleteStudent(id) {
  const student = await getStudentOrFail(id);
  student.deletedAt = new Date();
  student.isActive = false;
  await student.save();
}

// Réinitialisation du mot de passe par l'admin : nouveau mot de passe temporaire,
// renvoyé une seule fois, et changement obligatoire à la prochaine connexion.
export async function resetPassword(id) {
  const student = await getStudentOrFail(id);
  const temporaryPassword = generateTemporaryPassword();
  student.passwordHash = await User.hashPassword(temporaryPassword);
  student.mustChangePassword = true;
  await student.save();
  return { temporaryPassword };
}
