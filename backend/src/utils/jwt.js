// Création et vérification des jetons (JWT) de l'API.
// Deux sortes de jetons, signés avec le même secret mais distingués par le champ `typ` :
// - jeton d'ACCÈS : envoyé dans l'en-tête Authorization, donne accès aux routes protégées ;
// - jeton de MÉDIA (typ: 'media') : 5 minutes, une seule leçon, uniquement pour lire un fichier.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Durée de validité d'un jeton de média, en secondes.
export const MEDIA_TOKEN_TTL_SECONDS = 5 * 60;

// Signe un jeton pour un utilisateur : sub = identifiant, role = ADMIN ou STUDENT.
// Le jeton ne contient aucune donnée sensible (il est lisible par le client).
export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

// Vérifie la signature et l'expiration ; lève une erreur si le jeton est invalide.
// Un jeton de média est refusé : il circule dans les URL (moins protégé), il ne doit
// donc JAMAIS ouvrir les autres routes de l'API.
// Renvoie le contenu (payload) du jeton.
export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  if (payload.typ === 'media') {
    throw new Error("Un jeton de média n'est pas un jeton d'accès");
  }
  return payload;
}

// Jeton de média : limité à UNE leçon et valable 5 minutes.
export function signMediaToken(userId, lessonId) {
  return jwt.sign(
    { typ: 'media', sub: String(userId), lessonId: String(lessonId) },
    env.jwtSecret,
    { expiresIn: MEDIA_TOKEN_TTL_SECONDS },
  );
}

// Vérifie un jeton de média (signature, expiration, type) ; lève une erreur sinon.
export function verifyMediaToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  if (payload.typ !== 'media') {
    throw new Error("Ce jeton n'est pas un jeton de média");
  }
  return payload;
}
