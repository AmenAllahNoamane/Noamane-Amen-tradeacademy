// Schémas zod des inscriptions (niveau acquis + durée d'accès).
import { z } from 'zod';

const LEVEL_MESSAGE = 'Le niveau doit valoir 1, 2 ou 3';
const DURATION_MESSAGE = 'La durée doit être de 6 ou 12 mois';

// Numéro de niveau (1 à 3) : le service le convertit en identifiant du document Level.
export const levelNumberSchema = z
  .number({ error: LEVEL_MESSAGE })
  .int(LEVEL_MESSAGE)
  .min(1, LEVEL_MESSAGE)
  .max(3, LEVEL_MESSAGE);

// Durée d'accès : exactement 6 ou 12 mois (règle F05).
export const durationSchema = z.literal([6, 12], { error: DURATION_MESSAGE });
