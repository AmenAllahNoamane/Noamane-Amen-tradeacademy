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

// Formulaire public de demande d'inscription : 5 envois maximum par adresse IP et par heure.
// Évite qu'un robot remplisse la base de fausses demandes (la route n'exige pas de compte).
// Chaque requête compte, même invalide : un robot qui envoie n'importe quoi est aussi freiné.
export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure en millisecondes
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Trop de demandes envoyées depuis cette adresse, réessayez dans une heure.' },
});
