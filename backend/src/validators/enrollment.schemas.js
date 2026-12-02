// Schémas zod des inscriptions (niveau acquis + durée d'accès).
import { z } from 'zod';
import { dateSchema } from './common.schemas.js';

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

// PUT /users/:id/enrollment — correction de l'inscription la plus récente (au moins un champ).
// La date de fin n'est jamais envoyée : le modèle la recalcule.
export const enrollmentUpdateSchema = z
  .object({
    level: levelNumberSchema,
    startDate: dateSchema,
    durationMonths: durationSchema,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (level, startDate ou durationMonths)',
  });

// POST /users/:id/enrollment/renew — nouvelle période d'accès.
// level est facultatif (par défaut : niveau actuel), sauf si l'apprenant n'a encore aucune inscription.
export const renewSchema = z.object({
  durationMonths: durationSchema,
  level: levelNumberSchema.optional(),
});
