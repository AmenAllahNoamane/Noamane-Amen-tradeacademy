// Logique métier de l'authentification (indépendante d'Express : ni req ni res ici).
import { User, Enrollment } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { signAccessToken } from '../utils/jwt.js';

// Même message pour "e-mail inconnu" et "mauvais mot de passe" :
// on ne révèle pas à un attaquant si un compte existe.
const BAD_CREDENTIALS = 'E-mail ou mot de passe incorrect';

// Connexion : vérifie les identifiants et renvoie { token, user }.
export async function login(email, password) {
  // Le hash est masqué par défaut (select: false) : on le demande explicitement.
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || user.deletedAt) {
    throw new ApiError(401, BAD_CREDENTIALS);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, BAD_CREDENTIALS);
  }

  // Le compte existe et le mot de passe est bon, mais l'admin l'a désactivé.
  if (!user.isActive) {
    throw new ApiError(403, 'Compte désactivé');
  }

  // Remarque : un apprenant dont l'inscription a expiré PEUT se connecter
  // (cahier des charges) ; c'est l'accès aux contenus qui lui sera refusé.
  const token = signAccessToken(user);
  return { token, user: user.toJSON() }; // toJSON retire passwordHash
}

// Profil de l'utilisateur connecté + son inscription la plus récente.
export async function getMe(user) {
  const enrollment = await Enrollment.findOne({ user: user._id })
    .sort({ endDate: -1 }) // la date de fin la plus lointaine en premier
    .populate('level', 'number title'); // remplace l'identifiant du niveau par ces champs

  if (!enrollment) {
    return { user: user.toJSON(), enrollment: null };
  }

  return {
    user: user.toJSON(),
    enrollment: {
      ...enrollment.toJSON(),
      isExpired: enrollment.endDate < new Date(),
    },
  };
}

// Modification de son propre profil (prénom, nom, téléphone).
// data a déjà été validé par updateMeSchema : il ne peut contenir AUCUN autre champ
// (ni email, ni role, ni isActive...). Renvoie la même forme que GET /auth/me.
export async function updateMe(user, data) {
  Object.assign(user, data);
  await user.save(); // relance les validateurs Mongoose
  return getMe(user);
}

// Changement de mot de passe par l'utilisateur lui-même.
export async function changePassword(user, currentPassword, newPassword) {
  // req.user a été chargé sans le hash : on le recharge avec.
  const fullUser = await User.findById(user._id).select('+passwordHash');

  const isMatch = await fullUser.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Mot de passe actuel incorrect', {
      currentPassword: 'Mot de passe actuel incorrect',
    });
  }

  fullUser.passwordHash = await User.hashPassword(newPassword);
  fullUser.mustChangePassword = false; // le mot de passe temporaire n'est plus utilisé
  await fullUser.save();
}
