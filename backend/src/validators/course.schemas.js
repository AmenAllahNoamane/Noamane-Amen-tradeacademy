// Schémas zod des formations (corps de requête et filtres de recherche).
import { z } from 'zod';

const LEVEL_MESSAGE = 'Le niveau doit valoir 1, 2 ou 3';

// Champs d'une formation. Le niveau est envoyé par son NUMÉRO (1 à 3) :
// le service le convertit en identifiant du document Level.
const courseFields = {
  title: z
    .string({ error: 'Le titre est obligatoire' })
    .trim()
    .min(1, 'Le titre est obligatoire')
    .max(150, 'Le titre ne doit pas dépasser 150 caractères'),
  description: z
    .string({ error: 'La description doit être une chaîne de caractères' })
    .trim()
    .max(2000, 'La description ne doit pas dépasser 2000 caractères')
    .optional(),
  level: z
    .number({ error: LEVEL_MESSAGE })
    .int(LEVEL_MESSAGE)
    .min(1, LEVEL_MESSAGE)
    .max(3, LEVEL_MESSAGE),
  isPublished: z.boolean({ error: 'isPublished doit valoir true ou false' }).optional(),
};

// POST /courses — titre et niveau obligatoires.
export const courseCreateSchema = z.object(courseFields);

// PUT /courses/:id — mise à jour partielle (ex. { isPublished: false } pour masquer).
export const courseUpdateSchema = z
  .object(courseFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (title, description, level ou isPublished)',
  });

// GET /courses?level=2&published=true&search=bougie
// Les paramètres d'URL sont toujours des chaînes : on les convertit après vérification.
export const courseQuerySchema = z.object({
  level: z
    .enum(['1', '2', '3'], { error: LEVEL_MESSAGE })
    .transform(Number)
    .optional(),
  published: z
    .enum(['true', 'false'], { error: 'published doit valoir true ou false' })
    .transform((value) => value === 'true')
    .optional(),
  search: z
    .string({ error: 'search doit être une chaîne de caractères' })
    .trim()
    .max(100, 'La recherche ne doit pas dépasser 100 caractères')
    .optional(),
});
