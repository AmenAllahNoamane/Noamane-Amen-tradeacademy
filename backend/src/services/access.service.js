// Contrôle d'accès aux contenus selon le niveau acquis (règle métier centrale).
// Accès cumulatif : un apprenant de niveau 2 voit les contenus de niveau 1 et 2.
// Inscription expirée : le compte reste consultable, mais la lecture des contenus est bloquée.
// Réutilisé par les formations, les modules, les leçons, les médias et la progression.
import { Enrollment } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

// Niveau maximal (l'administrateur voit tout).
export const MAX_LEVEL = 3;

// Inscription la plus récente d'un utilisateur (date de fin la plus lointaine), niveau peuplé.
// Renvoie null si l'utilisateur n'a jamais été inscrit.
export function getCurrentEnrollment(userId) {
  return Enrollment.findOne({ user: userId })
    .sort({ endDate: -1 })
    .populate('level', 'number title');
}

// Numéro du niveau maximal accessible par un utilisateur :
// - ADMIN → 3 (tout) ;
// - STUDENT → niveau de son inscription si elle n'est pas expirée, sinon 0 (rien).
// On suppose que le compte est actif et non supprimé (déjà vérifié par requireAuth/optionalAuth).
export async function getAccessibleLevel(user) {
  if (!user) return 0; // visiteur anonyme
  if (user.role === 'ADMIN') return MAX_LEVEL;

  const enrollment = await getCurrentEnrollment(user._id);
  if (!enrollment || !enrollment.level) return 0;

  const isExpired = enrollment.endDate < new Date();
  if (isExpired) return 0;

  return enrollment.level.number;
}

// Vrai si l'utilisateur peut lire un contenu du niveau donné (niveau acquis ≥ niveau du contenu).
export async function canAccessLevel(user, levelNumber) {
  const accessibleLevel = await getAccessibleLevel(user);
  return accessibleLevel >= levelNumber;
}

// Vérifie qu'un utilisateur peut LIRE un contenu du niveau donné, sinon lève une erreur 403
// avec un code stable pour le frontend :
// - ENROLLMENT_EXPIRED : l'inscription la plus récente est expirée (le compte reste consultable) ;
// - LEVEL_LOCKED : aucune inscription, ou niveau acquis inférieur au niveau du contenu.
// (Le compte actif et non supprimé est vérifié avant, par requireAuth ou par la route média.)
export async function assertCanAccessLevel(user, levelNumber) {
  if (user.role === 'ADMIN') return; // l'administrateur voit tout

  const enrollment = await getCurrentEnrollment(user._id);
  if (enrollment && enrollment.endDate < new Date()) {
    throw new ApiError(403, 'Contenu verrouillé', undefined, 'ENROLLMENT_EXPIRED');
  }

  const acquiredLevel = enrollment && enrollment.level ? enrollment.level.number : 0;
  if (acquiredLevel < levelNumber) {
    throw new ApiError(403, 'Contenu verrouillé', undefined, 'LEVEL_LOCKED');
  }
}
