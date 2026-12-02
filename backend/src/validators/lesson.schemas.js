// Schémas zod des leçons. Les fichiers (vidéo, PDF) passent par des routes d'import dédiées.
import { z } from 'zod';
import { orderSchema, idListSchema } from './module.schemas.js';

const lessonFields = {
  title: z
    .string({ error: 'Le titre est obligatoire' })
    .trim()
    .min(1, 'Le titre est obligatoire')
    .max(150, 'Le titre ne doit pas dépasser 150 caractères'),
  description: z
    .string({ error: 'La description doit être une chaîne de caractères' })
    .trim()
    .max(5000, 'La description ne doit pas dépasser 5000 caractères')
    .optional(),
  // Durée de la vidéo en secondes (saisie par l'administrateur), au plus 10 heures.
  durationSeconds: z
    .number({ error: 'La durée doit être un nombre de secondes' })
    .int('La durée doit être un nombre entier de secondes')
    .min(0, 'La durée ne peut pas être négative')
    .max(36000, 'La durée ne doit pas dépasser 10 heures')
    .optional(),
};

// POST /modules/:moduleId/lessons — order facultatif (par défaut : à la fin du module).
export const lessonCreateSchema = z.object({
  ...lessonFields,
  order: orderSchema.optional(),
});

// PUT /lessons/:id — mise à jour partielle (l'ordre passe par la route de réordonnancement).
export const lessonUpdateSchema = z
  .object(lessonFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (title, description ou durationSeconds)',
  });

// PUT /modules/:moduleId/lessons/order
export const lessonReorderSchema = z.object({
  lessonIds: idListSchema('lessonIds'),
});
