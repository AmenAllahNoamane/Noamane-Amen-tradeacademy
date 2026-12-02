// Logique métier des demandes de contact (F08) : envoi public par un visiteur,
// puis consultation, changement de statut et suppression par l'administrateur.
import mongoose from 'mongoose';
import { ContactRequest, Level } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/regex.js';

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
