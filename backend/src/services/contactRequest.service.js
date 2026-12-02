// Logique métier des demandes de contact (F08) : envoi public par un visiteur.
import mongoose from 'mongoose';
import { ContactRequest, Level } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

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
