// Schémas zod des corps de requête des niveaux.
import { z } from 'zod';

// PUT /levels/:id — mise à jour partielle : seuls les champs envoyés sont modifiés.
// Le numéro (1, 2, 3) n'est pas modifiable : il n'est pas dans le schéma, donc zod le retire.
export const levelUpdateSchema = z
  .object({
    title: z
      .string({ error: 'Le titre doit être une chaîne de caractères' })
      .trim()
      .min(1, 'Le titre est obligatoire')
      .max(100, 'Le titre ne doit pas dépasser 100 caractères'),
    description: z
      .string({ error: 'La description doit être une chaîne de caractères' })
      .trim()
      .max(1000, 'La description ne doit pas dépasser 1000 caractères'),
    price: z
      .number({ error: 'Le prix doit être un nombre' })
      .positive('Le prix doit être strictement supérieur à 0'),
  })
  .partial()
  // Un corps vide ne modifierait rien : on le refuse.
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (title, description ou price)',
  });
