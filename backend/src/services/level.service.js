// Logique métier des niveaux. Les 3 niveaux sont fixes (créés par le seed) :
// on peut les lire et les modifier, mais ni en créer ni en supprimer.
import { Level } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

// Liste des niveaux, du 1 au 3.
export function listLevels() {
  return Level.find().sort({ number: 1 });
}

// Un niveau par son identifiant (404 s'il n'existe pas).
export async function getLevel(id) {
  const level = await Level.findById(id); // id mal formé → CastError → 400
  if (!level) {
    throw new ApiError(404, 'Niveau introuvable');
  }
  return level;
}

// Modification du titre, de la description et/ou du prix.
export async function updateLevel(id, data) {
  const level = await getLevel(id);
  Object.assign(level, data); // copie les champs validés par zod dans le document
  await level.save(); // save() relance les validateurs Mongoose (prix > 0)
  return level;
}
