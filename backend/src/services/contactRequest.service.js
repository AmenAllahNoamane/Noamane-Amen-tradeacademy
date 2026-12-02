// Logique métier des demandes de contact (F08) : envoi public par un visiteur,
// puis consultation, changement de statut, suppression et création du compte par l'administrateur.
import mongoose from 'mongoose';
import { ContactRequest, Level } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/regex.js';
import { createStudent } from './user.service.js';

// Champs du compte créé renvoyés avec une demande (jamais le mot de passe : il n'est pas sélectionné).
const USER_FIELDS = 'email firstName lastName';

// Enregistre une demande envoyée depuis la vitrine. Renvoie { id } (jamais toute la demande :
// la route est publique). data = corps validé par contactRequestCreateSchema.
export async function createContactRequest(data) {
  const { website, ...fields } = data;

  // Pot de miel : le champ « website » est caché dans le formulaire, un humain ne le voit donc pas
  // et le laisse vide. Un robot, lui, remplit souvent tous les champs qu'il trouve.
  // S'il est rempli, on ne sauvegarde rien MAIS on répond comme si tout allait bien
  // (avec un identifiant inventé) : le robot ne sait pas qu'il a été détecté.
  if (website) {
    return { id: new mongoose.Types.ObjectId().toString() };
  }

  // Le niveau souhaité doit exister en base (les 3 niveaux sont créés par le seed).
  const levelExists = await Level.exists({ number: fields.desiredLevel });
  if (!levelExists) {
    throw new ApiError(400, 'Données invalides', {
      desiredLevel: `Le niveau ${fields.desiredLevel} n'existe pas`,
    });
  }

  // Le statut n'est jamais fourni par le visiteur : il vaut NEW (valeur par défaut du modèle).
  const request = await ContactRequest.create(fields);
  return { id: request.id };
}

// Demande par son identifiant, sinon 404. id mal formé → CastError → 400 (errorHandler).
async function getContactRequestOrFail(id) {
  const request = await ContactRequest.findById(id);
  if (!request) {
    throw new ApiError(404, 'Demande introuvable');
  }
  return request;
}

// Liste paginée. filters = { status?, level?, search?, page, limit } (validés par zod).
// Tous les filtres portent sur la collection contactrequests : MongoDB fait donc tout
// (filtrage, tri, pagination avec skip/limit), sans traitement en JavaScript.
export async function listContactRequests(filters) {
  const query = {};
  if (filters.status) query.status = filters.status;
  if (filters.level) query.desiredLevel = filters.level;

  if (filters.search) {
    // Nom, e-mail OU téléphone contenant le texte, insensible à la casse.
    const regex = { $regex: escapeRegex(filters.search), $options: 'i' };
    // Le téléphone est stocké sans espaces : on retire aussi les espaces du texte cherché
    // ("20 123" doit trouver "+21620123456").
    const phoneRegex = { $regex: escapeRegex(filters.search.replace(/\s/g, '')), $options: 'i' };
    query.$or = [{ fullName: regex }, { email: regex }, { phone: phoneRegex }];
  }

  const { page, limit } = filters;
  const [items, total] = await Promise.all([
    ContactRequest.find(query)
      .sort({ createdAt: -1, _id: -1 }) // plus récentes d'abord (_id départage les égalités)
      .skip((page - 1) * limit) // page 1 : on saute 0 élément, page 2 : limit éléments...
      .limit(limit)
      .populate('user', USER_FIELDS),
    ContactRequest.countDocuments(query), // total = nombre de demandes correspondant aux filtres
  ]);
  return { items, total, page, limit };
}

// Détail d'une demande, avec le compte créé (s'il existe) : sert aussi à pré-remplir
// le formulaire de création de compte côté Angular (nom, e-mail, téléphone, niveau).
export async function getContactRequest(id) {
  const request = await getContactRequestOrFail(id);
  await request.populate('user', USER_FIELDS);
  return request;
}

// Changement de statut par l'administrateur.
export async function updateContactStatus(id, status) {
  const request = await getContactRequestOrFail(id);

  // Un compte a été créé depuis cette demande : elle doit rester ACCEPTED (cohérence de l'historique).
  if (request.user && status !== 'ACCEPTED') {
    throw new ApiError(409, 'Un compte a déjà été créé depuis cette demande : elle doit rester acceptée');
  }

  // handledAt ne change que si le statut change réellement.
  if (request.status !== status) {
    request.status = status;
    request.handledAt = new Date();
    await request.save();
  }
  await request.populate('user', USER_FIELDS);
  return request;
}

// Suppression RÉELLE : c'est une demande, pas un compte. Le compte éventuellement créé
// depuis cette demande n'est pas touché.
export async function deleteContactRequest(id) {
  const request = await getContactRequestOrFail(id);
  await request.deleteOne();
}

// Découpe « nom et prénom » en prénom + nom, car le formulaire public n'a qu'un seul champ.
// Règle : le PREMIER mot est le prénom, TOUT LE RESTE est le nom de famille
//   "Ali Ben Salah" → { firstName: 'Ali', lastName: 'Ben Salah' }.
// Un seul mot ("Madonna") : il sert de prénom ET de nom, car le nom est obligatoire dans User.
// L'administrateur peut toujours corriger en envoyant firstName / lastName.
export function splitFullName(fullName) {
  const words = fullName.trim().split(/\s+/); // découpe sur un ou plusieurs espaces
  const firstName = words[0];
  const lastName = words.slice(1).join(' ') || firstName;
  return { firstName, lastName };
}

// Crée le compte apprenant (et sa première inscription) depuis une demande ACCEPTED.
// data = { durationMonths, startDate?, level?, firstName?, lastName? } (validé par zod).
// Renvoie { user, enrollment, temporaryPassword } comme POST /users.
export async function createAccountFromRequest(id, data) {
  const request = await getContactRequestOrFail(id);

  // 409 Conflict : la requête est valide mais incompatible avec l'état actuel de la demande.
  if (request.status !== 'ACCEPTED') {
    throw new ApiError(409, "La demande doit être acceptée (statut ACCEPTED) avant de créer le compte");
  }
  if (request.user) {
    throw new ApiError(409, 'Un compte a déjà été créé depuis cette demande');
  }

  // Valeurs proposées par la demande, remplacées par celles saisies par l'admin si présentes (??).
  const names = splitFullName(request.fullName);
  // On réutilise la création d'apprenant de POST /users : e-mail unique (409), mot de passe
  // temporaire, mustChangePassword, inscription. Aucune logique n'est dupliquée.
  const result = await createStudent({
    firstName: data.firstName ?? names.firstName,
    lastName: data.lastName ?? names.lastName,
    email: request.email,
    phone: request.phone,
    level: data.level ?? request.desiredLevel,
    startDate: data.startDate,
    durationMonths: data.durationMonths,
  });

  // On mémorise le compte créé : une 2e création depuis cette demande sera refusée.
  request.user = result.user._id;
  await request.save();
  return result;
}
