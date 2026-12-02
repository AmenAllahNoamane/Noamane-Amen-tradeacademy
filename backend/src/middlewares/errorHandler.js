// Middleware de gestion d'erreurs : traduit chaque type d'erreur en réponse JSON uniforme
// { message, code?, details? }. Express le reconnaît grâce à ses 4 paramètres.
import mongoose from 'mongoose';
import multer from 'multer';
import { MEDIA_TYPES } from './upload.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Erreur interne du serveur';
  let details;
  let code;

  if (err instanceof ApiError) {
    // Erreur levée volontairement par notre code.
    status = err.statusCode;
    message = err.message;
    details = err.details;
    code = err.code; // ex. 'MUST_CHANGE_PASSWORD'
  } else if (err instanceof mongoose.Error.ValidationError) {
    // Un ou plusieurs champs ne respectent pas le schéma Mongoose.
    status = 400;
    message = 'Données invalides';
    // Même format que la validation zod : { champ: message }.
    details = {};
    for (const e of Object.values(err.errors)) {
      details[e.path] = e.message;
    }
  } else if (err instanceof mongoose.Error.CastError) {
    // Ex. : identifiant qui n'est pas un ObjectId valide.
    status = 400;
    message = `Valeur invalide pour le champ « ${err.path} »`;
  } else if (err.code === 11000) {
    // Violation d'un index unique MongoDB (ex. e-mail déjà utilisé).
    status = 409;
    const fields = Object.keys(err.keyValue || {});
    message = `Valeur déjà utilisée : ${fields.join(', ')}`;
    details = {};
    for (const field of fields) {
      details[field] = 'Cette valeur est déjà utilisée';
    }
  } else if (err instanceof multer.MulterError) {
    // Erreurs d'import de fichier levées par Multer (le fichier partiel est déjà supprimé par Multer).
    if (err.code === 'LIMIT_FILE_SIZE') {
      status = 413; // Payload Too Large
      const type = MEDIA_TYPES[err.field]; // le nom du champ (video / pdf) donne la limite
      message = type ? `Fichier trop volumineux : ${type.maxSizeMb} Mo maximum` : 'Fichier trop volumineux';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      status = 400;
      message = `Champ de fichier inattendu : « ${err.field} »`;
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      status = 400;
      message = 'Un seul fichier peut être envoyé à la fois';
    } else {
      status = 400;
      message = "Erreur lors de l'envoi du fichier";
    }
  } else if (err.type === 'entity.parse.failed') {
    // Corps de requête qui n'est pas du JSON valide.
    status = 400;
    message = 'Corps de requête JSON invalide';
  }

  // Les erreurs inattendues sont journalisées côté serveur.
  if (status === 500) console.error(err);

  const body = { message };
  if (code) body.code = code;
  if (details) body.details = details;
  // La pile d'appels n'est exposée qu'en développement (jamais en production).
  if (status === 500 && !env.isProduction) body.stack = err.stack;

  res.status(status).json(body);
}
