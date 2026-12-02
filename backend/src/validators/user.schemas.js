// Schémas zod des apprenants (corps de requête et filtres de la liste).
import { z } from 'zod';
import { phoneSchema, emailSchema, objectIdSchema, dateSchema } from './common.schemas.js';
import { levelNumberSchema, durationSchema } from './enrollment.schemas.js';

// Prénom / nom : texte obligatoire de 1 à 50 caractères (réutilisé par les demandes de contact).
export function nameSchema(label) {
  return z
    .string({ error: `Le ${label} est obligatoire` })
    .trim()
    .min(1, `Le ${label} est obligatoire`)
    .max(50, `Le ${label} ne doit pas dépasser 50 caractères`);
}

// Champs d'identité d'un apprenant (communs à la création et à la modification).
const identityFields = {
  firstName: nameSchema('prénom'),
  lastName: nameSchema('nom'),
  email: emailSchema,
  phone: phoneSchema,
};

// POST /users — identité + première inscription.
// Pas de mot de passe : l'API en génère un temporaire.
export const userCreateSchema = z.object({
  ...identityFields,
  level: levelNumberSchema,
  startDate: dateSchema.optional(), // absente → aujourd'hui (géré par le service)
  durationMonths: durationSchema,
});

// PUT /users/:id — mise à jour partielle ; isActive permet d'activer / désactiver le compte.
export const userUpdateSchema = z
  .object({
    ...identityFields,
    isActive: z.boolean({ error: 'isActive doit valoir true ou false' }),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (firstName, lastName, email, phone ou isActive)',
  });

// GET /users?search=sara&level=2&status=active&page=1&limit=20
// Les paramètres d'URL sont des chaînes : z.coerce.number() les convertit en nombres.
export const userQuerySchema = z.object({
  search: z
    .string({ error: 'search doit être une chaîne de caractères' })
    .trim()
    .max(100, 'La recherche ne doit pas dépasser 100 caractères')
    .optional(),
  level: z
    .enum(['1', '2', '3'], { error: 'Le niveau doit valoir 1, 2 ou 3' })
    .transform(Number)
    .optional(),
  status: z
    .enum(['active', 'inactive', 'expired'], { error: 'status doit valoir active, inactive ou expired' })
    .optional(),
  page: z.coerce
    .number({ error: 'page doit être un nombre' })
    .int('page doit être un entier')
    .min(1, 'page doit être supérieur ou égal à 1')
    .default(1),
  limit: z.coerce
    .number({ error: 'limit doit être un nombre' })
    .int('limit doit être un entier')
    .min(1, 'limit doit être compris entre 1 et 100')
    .max(100, 'limit doit être compris entre 1 et 100')
    .default(20),
});

// GET /users/check-email?email=...&excludeId=...
// excludeId : en modification, l'e-mail actuel de l'apprenant ne doit pas compter comme « pris ».
export const checkEmailQuerySchema = z.object({
  email: emailSchema,
  excludeId: objectIdSchema.optional(),
});
