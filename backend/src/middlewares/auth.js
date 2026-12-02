// Middlewares d'authentification (qui es-tu ?) et d'autorisation (as-tu le droit ?).
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/jwt.js';

// Vérifie le jeton JWT puis recharge l'utilisateur en base.
// allowMustChangePassword : true pour les seules routes accessibles tant que
// l'utilisateur n'a pas remplacé son mot de passe temporaire (/auth/me, /auth/change-password).
export function requireAuth(options = { allowMustChangePassword: false }) {
  return async (req, res, next) => {
    try {
      // En-tête attendu : "Authorization: Bearer <jeton>".
      const header = req.headers.authorization || '';
      const [scheme, token] = header.split(' ');
      if (scheme !== 'Bearer' || !token) {
        throw new ApiError(401, 'Authentification requise');
      }

      // Signature ou date d'expiration invalide → jwt.verify lève une erreur.
      let payload;
      try {
        payload = verifyAccessToken(token);
      } catch {
        throw new ApiError(401, 'Jeton invalide ou expiré');
      }

      // On relit l'utilisateur en base : un compte désactivé ou supprimé après
      // l'émission du jeton est ainsi refusé immédiatement.
      const user = await User.findById(payload.sub);
      if (!user || user.deletedAt || !user.isActive) {
        throw new ApiError(401, 'Compte introuvable ou désactivé');
      }

      // Mot de passe temporaire : seules quelques routes restent accessibles.
      if (user.mustChangePassword && !options.allowMustChangePassword) {
        throw new ApiError(403, 'Vous devez changer votre mot de passe', undefined, 'MUST_CHANGE_PASSWORD');
      }

      req.user = user; // disponible pour les middlewares et contrôleurs suivants
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Authentification FACULTATIVE, pour les routes publiques qui s'adaptent à l'utilisateur
// (ex. catalogue : un visiteur voit les formations publiées, un apprenant voit aussi `isLocked`).
// Jeton valide + compte actif → req.user ; sinon (pas de jeton, jeton invalide ou expiré,
// compte désactivé, mot de passe temporaire) → on continue en anonyme, sans erreur.
export async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(); // visiteur anonyme

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(); // jeton invalide : on l'ignore
    }

    const user = await User.findById(payload.sub);
    if (user && !user.deletedAt && user.isActive && !user.mustChangePassword) {
      req.user = user;
    }
    next();
  } catch (err) {
    next(err); // erreur inattendue (ex. base indisponible)
  }
}

// Vérifie le rôle de l'utilisateur connecté. À placer APRÈS requireAuth().
// Exemple : router.post('/', requireAuth(), requireRole('ADMIN'), controller.create);
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Accès refusé'));
    }
    next();
  };
}
