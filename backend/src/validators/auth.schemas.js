// Schémas zod des corps de requête de l'authentification.
import { z } from 'zod';
import { phoneSchema } from './common.schemas.js';
import { nameSchema } from './user.schemas.js';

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

// PATCH /auth/me — l'utilisateur modifie SON profil : prénom, nom, téléphone uniquement.
// Mêmes règles que la création d'un apprenant (nameSchema, phoneSchema).
// strictObject : tout autre champ (email, role, level, isActive, password...) est REFUSÉ (400),
// au lieu d'être ignoré en silence : l'appelant sait que sa demande n'est pas autorisée.
// partial() : chaque champ est facultatif, mais il en faut au moins un (refine).
export const updateMeSchema = z
  .strictObject(
    {
      firstName: nameSchema('prénom'),
      lastName: nameSchema('nom'),
      phone: phoneSchema,
    },
    {
      error: (issue) =>
        issue.code === 'unrecognized_keys'
          ? `Champ(s) non modifiable(s) depuis le profil : ${issue.keys.join(', ')}`
          : undefined, // autres erreurs : message par défaut de zod
    },
  )
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Aucune donnée à modifier (firstName, lastName ou phone)',
  });
