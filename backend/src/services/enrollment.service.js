// Logique métier des inscriptions (niveau acquis, dates d'accès).
// Les fonctions reçoivent l'identifiant d'un apprenant DÉJÀ vérifié par user.service
// (existe, rôle STUDENT, non supprimé).
// Rappel : la date de fin (endDate) est toujours calculée par le hook du modèle Enrollment.
import { Enrollment, Level } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { getCurrentEnrollment } from './access.service.js';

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

// Inscription la plus récente d'un apprenant, sinon 404.
async function getCurrentOrFail(userId) {
  const enrollment = await getCurrentEnrollment(userId);
  if (!enrollment) {
    throw new ApiError(404, "Cet apprenant n'a aucune inscription");
  }
  return enrollment;
}

// Modifie l'inscription la plus récente (niveau, date de début, durée).
// C'est une CORRECTION : on ne crée pas d'entrée d'historique (contrairement au renouvellement).
export async function updateCurrentEnrollment(userId, data) {
  const enrollment = await getCurrentOrFail(userId);

  if (data.level !== undefined) {
    const level = await findLevelByNumber(data.level);
    enrollment.level = level._id;
  }
  if (data.startDate !== undefined) enrollment.startDate = data.startDate;
  if (data.durationMonths !== undefined) enrollment.durationMonths = data.durationMonths;

  await enrollment.save(); // le hook pre('validate') recalcule endDate
  await enrollment.populate('level', LEVEL_FIELDS);
  return formatEnrollment(enrollment);
}

// Renouvelle l'accès d'un apprenant. data = { durationMonths, level? }.
// Renvoie { enrollment, created } : created = true si une première inscription a été créée.
//
// Choix : on MET À JOUR l'inscription existante au lieu d'en créer une nouvelle.
// - le modèle prévoit déjà un historique `renewals` (cahier des charges : « historique des
//   renouvellements ») : l'ancienne période y est archivée avant d'être remplacée ;
// - l'apprenant garde UNE inscription « courante », lue simplement par access.service ;
// - la progression (collection progress) est liée à l'apprenant et aux leçons, pas à
//   l'inscription : elle n'est jamais modifiée ici.
export async function renewEnrollment(userId, data) {
  const current = await getCurrentEnrollment(userId);

  // Aucune inscription : le renouvellement crée la première ; le niveau est alors obligatoire.
  if (!current) {
    if (data.level === undefined) {
      throw new ApiError(400, 'Données invalides', {
        level: "Le niveau est obligatoire : cet apprenant n'a encore aucune inscription",
      });
    }
    const enrollment = await createEnrollment(userId, { level: data.level, durationMonths: data.durationMonths });
    return { enrollment, created: true };
  }

  // Encore valide → la nouvelle période commence à la fin de l'actuelle (aucun jour perdu) ;
  // expirée → elle commence aujourd'hui.
  const now = new Date();
  const newStartDate = current.endDate > now ? current.endDate : now;

  // 1. On archive la période actuelle dans l'historique.
  current.renewals.push({
    level: current.level._id,
    startDate: current.startDate,
    durationMonths: current.durationMonths,
    endDate: current.endDate,
    renewedAt: now,
  });

  // 2. On applique la nouvelle période (niveau inchangé si non précisé).
  if (data.level !== undefined) {
    const level = await findLevelByNumber(data.level);
    current.level = level._id;
  }
  current.startDate = newStartDate;
  current.durationMonths = data.durationMonths;

  await current.save(); // endDate recalculée par le hook du modèle
  await current.populate('level', LEVEL_FIELDS);
  return { enrollment: formatEnrollment(current), created: false };
}
