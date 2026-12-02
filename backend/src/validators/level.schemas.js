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
    yearlyPrice: z
      .number({ error: 'Le prix sur 1 an doit être un nombre' })
      .positive('Le prix sur 1 an doit être strictement supérieur à 0'),
    // Liste des points forts : au plus 8 lignes de 120 caractères.
    features: z
      .array(
        z.string({ error: 'Chaque point fort doit être un texte' })
          .trim()
          .min(1, 'Un point fort ne peut pas être vide')
          .max(120, 'Un point fort ne doit pas dépasser 120 caractères'),
        { error: 'Les points forts doivent être une liste de textes' },
      )
      .max(8, 'Pas plus de 8 points forts'),
  })
  .partial()
  // Un corps vide ne modifierait rien : on le refuse.
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (title, description, price, yearlyPrice ou features)',
  });
