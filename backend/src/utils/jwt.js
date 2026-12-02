// Création et vérification des jetons d'accès (JWT) de l'API.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Signe un jeton pour un utilisateur : sub = identifiant, role = ADMIN ou STUDENT.
// Le jeton ne contient aucune donnée sensible (il est lisible par le client).
export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

// Vérifie la signature et l'expiration ; lève une erreur si le jeton est invalide.
// Renvoie le contenu (payload) du jeton.
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}
