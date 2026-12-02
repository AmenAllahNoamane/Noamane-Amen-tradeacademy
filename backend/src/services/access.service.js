// Contrôle d'accès aux contenus selon le niveau acquis (règle métier centrale).
// Accès cumulatif : un apprenant de niveau 2 voit les contenus de niveau 1 et 2.
// Inscription expirée : le compte reste consultable, mais la lecture des contenus est bloquée.
// Réutilisé par les formations, et plus tard par les leçons et les médias.
import { Enrollment } from '../models/index.js';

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
