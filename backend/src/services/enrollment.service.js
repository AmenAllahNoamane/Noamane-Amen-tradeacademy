// Logique métier des inscriptions (niveau acquis, dates d'accès).
// Les fonctions reçoivent l'identifiant d'un apprenant DÉJÀ vérifié par user.service
// (existe, rôle STUDENT, non supprimé).
// Rappel : la date de fin (endDate) est toujours calculée par le hook du modèle Enrollment.
import { Enrollment, Level } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

// Champs du niveau renvoyés avec chaque inscription.
const LEVEL_FIELDS = 'number title';

// Convertit un numéro de niveau (1 à 3) en document Level.
export async function findLevelByNumber(number) {
  const level = await Level.findOne({ number });
  if (!level) {
    throw new ApiError(400, 'Niveau introuvable', { level: `Le niveau ${number} n'existe pas` });
  }
  return level;
}

// Inscription prête à être renvoyée : objet JSON + champ calculé isExpired.
export function formatEnrollment(enrollment) {
  return {
    ...enrollment.toJSON(),
    isExpired: enrollment.endDate < new Date(),
  };
}

// Crée une inscription. data = { level (numéro), startDate?, durationMonths }.
export async function createEnrollment(userId, data) {
  const level = await findLevelByNumber(data.level);
  const enrollment = await Enrollment.create({
    user: userId,
    level: level._id,
    startDate: data.startDate ?? new Date(), // par défaut : aujourd'hui
    durationMonths: data.durationMonths,
  });
  await enrollment.populate('level', LEVEL_FIELDS);
  return formatEnrollment(enrollment);
}

// Historique complet des inscriptions d'un apprenant, la plus récente en premier.
export async function listEnrollments(userId) {
  const enrollments = await Enrollment.find({ user: userId })
    .sort({ startDate: -1 })
    .populate('level', LEVEL_FIELDS);
  return enrollments.map(formatEnrollment);
}

// Inscription la plus récente de CHAQUE apprenant d'une liste, en UNE seule requête.
// Renvoie une Map { identifiant d'apprenant (texte) → inscription formatée }.
// « La plus récente » = date de fin la plus lointaine (même règle que access.service).
export async function getLatestEnrollments(userIds) {
  const enrollments = await Enrollment.find({ user: { $in: userIds } })
    .sort({ endDate: -1 })
    .populate('level', LEVEL_FIELDS);

  const latestByUser = new Map();
  for (const enrollment of enrollments) {
    const key = enrollment.user.toString();
    // Tri décroissant : la première inscription rencontrée pour un apprenant est la plus récente.
    if (!latestByUser.has(key)) {
      latestByUser.set(key, formatEnrollment(enrollment));
    }
  }
  return latestByUser;
}
