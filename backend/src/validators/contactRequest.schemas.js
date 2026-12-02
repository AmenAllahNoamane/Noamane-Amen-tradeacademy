// Schémas zod des demandes de contact (F08).
import { z } from 'zod';
import { phoneSchema, emailSchema, dateSchema } from './common.schemas.js';
import { levelNumberSchema, durationSchema } from './enrollment.schemas.js';
import { nameSchema } from './user.schemas.js';
import { CONTACT_STATUSES } from '../models/ContactRequest.js';

// POST /contact-requests — formulaire public de la vitrine (cahier des charges : « Formulaire de demande »).
export const contactRequestCreateSchema = z.object({
  fullName: z
    .string({ error: 'Le nom et prénom sont obligatoires' })
    .trim()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(80, 'Le nom ne doit pas dépasser 80 caractères'),
  email: emailSchema,
  phone: phoneSchema,
  desiredLevel: levelNumberSchema,
  message: z
    .string({ error: 'Le message doit être un texte' })
    .trim()
    .max(1000, 'Le message ne doit pas dépasser 1000 caractères')
    .default(''),
  // Pot de miel (anti-robot) : champ caché dans le formulaire Angular, toujours vide pour un humain.
  website: z.string({ error: 'Champ invalide' }).max(200, 'Champ invalide').optional(),
});

const STATUS_MESSAGE = 'Le statut doit valoir NEW, IN_PROGRESS, ACCEPTED ou REJECTED';

// PATCH /contact-requests/:id/status
export const contactStatusSchema = z.object({
  status: z.enum(CONTACT_STATUSES, { error: STATUS_MESSAGE }),
});

// GET /contact-requests?status=NEW&level=2&search=ali&page=1&limit=20
// Les paramètres d'URL sont des chaînes : z.coerce.number() les convertit en nombres.
export const contactRequestQuerySchema = z.object({
  status: z.enum(CONTACT_STATUSES, { error: STATUS_MESSAGE }).optional(),
  level: z
    .enum(['1', '2', '3'], { error: 'Le niveau doit valoir 1, 2 ou 3' })
    .transform(Number)
    .optional(),
  search: z
    .string({ error: 'search doit être une chaîne de caractères' })
    .trim()
    .max(100, 'La recherche ne doit pas dépasser 100 caractères')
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

// POST /contact-requests/:id/create-account — création du compte depuis une demande acceptée.
// E-mail et téléphone sont repris de la demande. Tous les autres champs sont facultatifs,
// sauf la durée : level → niveau souhaité, firstName / lastName → découpés depuis fullName.
export const createAccountFromRequestSchema = z.object({
  durationMonths: durationSchema,
  startDate: dateSchema.optional(), // absente → aujourd'hui
  level: levelNumberSchema.optional(),
  firstName: nameSchema('prénom').optional(),
  lastName: nameSchema('nom').optional(),
});
