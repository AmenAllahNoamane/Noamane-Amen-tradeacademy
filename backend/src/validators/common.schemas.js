// Schémas zod réutilisables par plusieurs ressources (apprenants, demandes de contact...).
import { z } from 'zod';

// Téléphone : formats tunisien (+216 suivi de 8 chiffres) et français (+33 suivi de 9 chiffres).
// Les espaces sont tolérés à la saisie ("+216 20 123 456") puis retirés avant la vérification :
// on stocke donc toujours la forme compacte ("+21620123456").
const PHONE_REGEX = /^(\+216\d{8}|\+33\d{9})$/;
const PHONE_MESSAGE =
  'Numéro de téléphone invalide : format attendu +216 suivi de 8 chiffres ou +33 suivi de 9 chiffres';

export const phoneSchema = z
  .string({ error: 'Le téléphone est obligatoire' })
  .transform((value) => value.replace(/\s/g, '')) // retire tous les espaces
  .pipe(z.string().regex(PHONE_REGEX, PHONE_MESSAGE));

// E-mail : nettoyé (espaces, majuscules) puis vérifié.
export const emailSchema = z
  .string({ error: "L'e-mail est obligatoire" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Format d'e-mail invalide").max(254, "L'e-mail ne doit pas dépasser 254 caractères"));

// Identifiant MongoDB (ObjectId) : 24 caractères hexadécimaux.
export const objectIdSchema = z
  .string({ error: "L'identifiant est obligatoire" })
  .regex(/^[0-9a-fA-F]{24}$/, 'Identifiant invalide');

// Date envoyée en texte ISO ("2026-12-02" ou "2026-12-02T10:00:00Z"), convertie en objet Date.
export const dateSchema = z
  .string({ error: 'La date doit être une chaîne au format AAAA-MM-JJ' })
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Date invalide (format attendu : AAAA-MM-JJ)')
  .transform((value) => new Date(value));
