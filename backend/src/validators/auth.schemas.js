// Schémas zod des corps de requête de l'authentification.
import { z } from 'zod';

// Mot de passe robuste : 8 caractères minimum, une majuscule, une minuscule, un chiffre.
const strongPassword = z
  .string({ error: 'Le nouveau mot de passe est obligatoire' })
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une majuscule')
  .regex(/[a-z]/, 'Le mot de passe doit contenir au moins une minuscule')
  .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre');

// POST /auth/login
export const loginSchema = z.object({
  // On nettoie l'e-mail (espaces, majuscules) puis on vérifie son format.
  email: z
    .string({ error: "L'e-mail est obligatoire" })
    .trim()
    .toLowerCase()
    .pipe(z.email("Format d'e-mail invalide")),
  password: z
    .string({ error: 'Le mot de passe est obligatoire' })
    .min(1, 'Le mot de passe est obligatoire'),
});

// POST /auth/change-password
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Le mot de passe actuel est obligatoire' })
      .min(1, 'Le mot de passe actuel est obligatoire'),
    newPassword: strongPassword,
    confirmPassword: z.string({ error: 'La confirmation est obligatoire' }),
  })
  // Règles qui comparent plusieurs champs : l'erreur est rattachée au champ concerné (path).
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Le nouveau mot de passe doit être différent de l'actuel",
    path: ['newPassword'],
  });
