// Schémas zod des modules (chapitres d'une formation).
import { z } from 'zod';
import { objectIdSchema } from './common.schemas.js';

const titleSchema = z
  .string({ error: 'Le titre est obligatoire' })
  .trim()
  .min(1, 'Le titre est obligatoire')
  .max(150, 'Le titre ne doit pas dépasser 150 caractères');

// Ordre d'affichage : entier ≥ 1. Réutilisé par les leçons.
export const orderSchema = z
  .number({ error: "L'ordre doit être un nombre" })
  .int("L'ordre doit être un entier")
  .min(1, "L'ordre doit être supérieur ou égal à 1");

// POST /courses/:courseId/modules — order facultatif (par défaut : à la fin).
export const moduleCreateSchema = z.object({
  title: titleSchema,
  order: orderSchema.optional(),
});

// PUT /modules/:id — seul le titre se modifie ici (l'ordre passe par la route de réordonnancement).
export const moduleUpdateSchema = z.object({
  title: titleSchema,
});

// Liste d'identifiants dans le nouvel ordre (au moins un élément).
export function idListSchema(label) {
  return z
    .array(objectIdSchema, { error: `${label} doit être une liste d'identifiants` })
    .min(1, `${label} ne doit pas être vide`);
}

// PUT /courses/:courseId/modules/order
export const moduleReorderSchema = z.object({
  moduleIds: idListSchema('moduleIds'),
});
