// Schémas zod des demandes de contact (F08).
import { z } from 'zod';
import { phoneSchema, emailSchema } from './common.schemas.js';
import { levelNumberSchema } from './enrollment.schemas.js';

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
