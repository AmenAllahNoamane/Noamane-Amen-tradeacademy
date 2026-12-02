// Limitation du nombre de requêtes (protection contre les attaques par force brute).
import { rateLimit } from 'express-rate-limit';

// Connexion : 5 tentatives maximum par adresse IP sur une fenêtre de 15 minutes.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes en millisecondes
  limit: 5,
  standardHeaders: 'draft-8', // en-tête RateLimit standard (quota restant, délai)
  legacyHeaders: false, // pas d'anciens en-têtes X-RateLimit-*
  // Au-delà : réponse 429 (Too Many Requests) au format JSON habituel de l'API.
  message: { message: 'Trop de tentatives de connexion, réessayez dans 15 minutes.' },
});
