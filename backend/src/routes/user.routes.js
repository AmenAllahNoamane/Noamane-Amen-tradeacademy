// Routes de gestion des apprenants (F05), montées sur /api/users.
// Toutes réservées à l'administrateur : requireAuth() puis requireRole('ADMIN').
// Un compte ADMIN ou supprimé n'est jamais ciblé par ces routes (404).
import { Router } from 'express';
import * as controller from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  userCreateSchema,
  userUpdateSchema,
  userQuerySchema,
  checkEmailQuerySchema,
} from '../validators/user.schemas.js';
import * as enrollmentController from '../controllers/enrollment.controller.js';
import { enrollmentUpdateSchema, renewSchema } from '../validators/enrollment.schemas.js';

const router = Router();

/**
 * @openapi
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: Lister les apprenants
 *     description: >
 *       Réservé à l'administrateur. Apprenants (rôle STUDENT) non supprimés, du plus récent au plus ancien,
 *       avec leur inscription la plus récente (`enrollment`, ou null) et un `status` calculé :
 *       `inactive` (compte désactivé), `expired` (compte actif mais inscription la plus récente expirée)
 *       ou `active`. Les filtres se cumulent ; la pagination s'applique après le filtrage
 *       (`total` = nombre d'apprenants correspondant aux filtres).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: search
 *         required: false
 *         schema: { type: string, maxLength: 100 }
 *         description: Texte recherché dans le prénom, le nom ou l'e-mail (insensible à la casse)
 *       - in: query
 *         name: level
 *         required: false
 *         schema: { type: integer, enum: [1, 2, 3] }
 *         description: Niveau de l'inscription la plus récente
 *       - in: query
 *         name: status
 *         required: false
 *         schema: { type: string, enum: [active, inactive, expired] }
 *         description: Statut calculé de l'apprenant
 *       - in: query
 *         name: page
 *         required: false
 *         schema: { type: integer, minimum: 1, default: 1 }
 *         description: Numéro de page (à partir de 1)
 *       - in: query
 *         name: limit
 *         required: false
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *         description: Nombre d'apprenants par page
 *     responses:
 *       200:
 *         description: Page d'apprenants
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/UserListResponse' }
 *       400:
 *         description: Filtre ou pagination invalide
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { limit: 'limit doit être compris entre 1 et 100' } }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 */
router.get('/', requireAuth(), requireRole('ADMIN'), validate(userQuerySchema, 'query'), controller.list);

/**
 * @openapi
 * /users/check-email:
 *   get:
 *     tags: [Users]
 *     summary: Vérifier si un e-mail est disponible
 *     description: >
 *       Réservé à l'administrateur. Utilisé par le validateur asynchrone Angular `uniqueEmailValidator`.
 *       Tous les comptes sont pris en compte (administrateurs et comptes supprimés compris),
 *       car l'e-mail est protégé par un index unique. En modification, `excludeId` ignore le compte édité.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: true
 *         schema: { type: string, format: email }
 *         description: E-mail à tester (espaces et majuscules ignorés)
 *       - in: query
 *         name: excludeId
 *         required: false
 *         schema: { type: string }
 *         description: Identifiant du compte à ignorer (formulaire de modification)
 *     responses:
 *       200:
 *         description: Résultat de la vérification
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 available: { type: boolean, example: false }
 *       400:
 *         description: E-mail ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { email: "Format d'e-mail invalide" } }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 */
// Déclarée AVANT /:id, sinon Express prendrait "check-email" pour un identifiant.
router.get(
  '/check-email',
  requireAuth(),
  requireRole('ADMIN'),
  validate(checkEmailQuerySchema, 'query'),
  controller.checkEmail,
);

/**
 * @openapi
 * /users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Détail d'un apprenant
 *     description: >
 *       Réservé à l'administrateur. Renvoie l'apprenant et l'historique complet de ses inscriptions
 *       (`enrollments`, de la plus récente à la plus ancienne, avec leurs renouvellements).
 *       Un administrateur ou un compte supprimé répond 404.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de l'apprenant
 *     responses:
 *       200:
 *         description: L'apprenant et ses inscriptions
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/UserDetail' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Apprenant introuvable (inexistant, supprimé ou administrateur)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Apprenant introuvable' }
 */
router.get('/:id', requireAuth(), requireRole('ADMIN'), controller.getOne);

/**
 * @openapi
 * /users:
 *   post:
 *     tags: [Users]
 *     summary: Créer un apprenant et son inscription
 *     description: >
 *       Réservé à l'administrateur (il n'y a pas d'inscription publique). Crée le compte (rôle STUDENT,
 *       `mustChangePassword: true`) et sa première inscription (niveau, date de début, 6 ou 12 mois ;
 *       la date de fin est calculée). L'API génère un mot de passe temporaire de 12 caractères :
 *       il est renvoyé UNE SEULE FOIS dans `temporaryPassword` et seul son hash bcrypt est stocké.
 *       Le téléphone est enregistré sans espaces.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/UserInput' }
 *     responses:
 *       201:
 *         description: Apprenant et inscription créés
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *                 enrollment: { $ref: '#/components/schemas/Enrollment' }
 *                 temporaryPassword:
 *                   type: string
 *                   description: Mot de passe temporaire, affiché une seule fois à l'administrateur
 *                   example: 'k7Mx2pQa9RtZ'
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               message: 'Données invalides'
 *               details: { phone: 'Numéro de téléphone invalide : format attendu +216 suivi de 8 chiffres ou +33 suivi de 9 chiffres' }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       409:
 *         description: E-mail déjà utilisé par un autre compte
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Cet e-mail est déjà utilisé', details: { email: 'Cet e-mail est déjà utilisé' } }
 */
router.post('/', requireAuth(), requireRole('ADMIN'), validate(userCreateSchema), controller.create);

/**
 * @openapi
 * /users/{id}:
 *   put:
 *     tags: [Users]
 *     summary: Modifier un apprenant
 *     description: >
 *       Réservé à l'administrateur. Mise à jour partielle de l'identité (prénom, nom, e-mail, téléphone)
 *       et activation / désactivation du compte (`isActive`). Un compte désactivé ne peut plus se connecter.
 *       Le niveau et les dates se modifient via PUT /users/{id}/enrollment.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de l'apprenant
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/UserUpdateInput' }
 *           example: { isActive: false }
 *     responses:
 *       200:
 *         description: Apprenant modifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { firstName: 'Le prénom est obligatoire' } }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Apprenant introuvable (inexistant, supprimé ou administrateur)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Apprenant introuvable' }
 *       409:
 *         description: E-mail déjà utilisé par un autre compte
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Cet e-mail est déjà utilisé', details: { email: 'Cet e-mail est déjà utilisé' } }
 */
router.put('/:id', requireAuth(), requireRole('ADMIN'), validate(userUpdateSchema), controller.update);

/**
 * @openapi
 * /users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Supprimer un apprenant (suppression logique)
 *     description: >
 *       Réservé à l'administrateur. Le compte n'est pas effacé : `deletedAt` reçoit la date du jour et
 *       `isActive` passe à false. L'historique des inscriptions et la progression sont conservés,
 *       mais l'apprenant ne peut plus se connecter et disparaît de la liste.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de l'apprenant
 *     responses:
 *       204:
 *         description: Apprenant supprimé (aucun contenu renvoyé)
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Apprenant introuvable (inexistant, déjà supprimé ou administrateur)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Apprenant introuvable' }
 */
router.delete('/:id', requireAuth(), requireRole('ADMIN'), controller.remove);

/**
 * @openapi
 * /users/{id}/reset-password:
 *   post:
 *     tags: [Users]
 *     summary: Réinitialiser le mot de passe d'un apprenant
 *     description: >
 *       Réservé à l'administrateur. Génère un nouveau mot de passe temporaire aléatoire (12 caractères),
 *       le renvoie UNE SEULE FOIS et active `mustChangePassword` : l'apprenant devra le remplacer à sa
 *       prochaine connexion. L'ancien mot de passe ne fonctionne plus. Aucun corps de requête.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de l'apprenant
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/TemporaryPasswordResponse' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Apprenant introuvable (inexistant, supprimé ou administrateur)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Apprenant introuvable' }
 */
router.post('/:id/reset-password', requireAuth(), requireRole('ADMIN'), controller.resetPassword);

/**
 * @openapi
 * /users/{id}/enrollment:
 *   put:
 *     tags: [Enrollments]
 *     summary: Modifier l'inscription actuelle d'un apprenant
 *     description: >
 *       Réservé à l'administrateur. Corrige l'inscription la plus récente : niveau acquis, date de début
 *       et/ou durée (6 ou 12 mois). La date de fin est recalculée automatiquement.
 *       Il s'agit d'une correction : aucune entrée n'est ajoutée à l'historique `renewals`
 *       (pour prolonger l'accès, utiliser POST /users/{id}/enrollment/renew).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de l'apprenant
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/EnrollmentInput' }
 *           example: { level: 2, durationMonths: 12 }
 *     responses:
 *       200:
 *         description: Inscription modifiée (endDate recalculée)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Enrollment' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { durationMonths: 'La durée doit être de 6 ou 12 mois' } }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Apprenant introuvable, ou apprenant sans aucune inscription
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: "Cet apprenant n'a aucune inscription" }
 */
router.put(
  '/:id/enrollment',
  requireAuth(),
  requireRole('ADMIN'),
  validate(enrollmentUpdateSchema),
  enrollmentController.updateCurrent,
);

/**
 * @openapi
 * /users/{id}/enrollment/renew:
 *   post:
 *     tags: [Enrollments]
 *     summary: Renouveler l'accès d'un apprenant
 *     description: >
 *       Réservé à l'administrateur. Ajoute une nouvelle période de 6 ou 12 mois :
 *       si l'inscription actuelle est encore valide, la nouvelle période démarre à sa date de fin
 *       (aucun jour perdu) ; si elle est expirée, elle démarre aujourd'hui.
 *       L'ancienne période (niveau, dates, durée) est archivée dans `renewals`, puis l'inscription est
 *       mise à jour (niveau inchangé si `level` est absent). La progression de l'apprenant n'est jamais modifiée.
 *       Si l'apprenant n'a encore aucune inscription, une première inscription est créée (201) :
 *       `level` est alors obligatoire.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de l'apprenant
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/RenewInput' }
 *     responses:
 *       200:
 *         description: Inscription renouvelée (ancienne période ajoutée à `renewals`)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Enrollment' }
 *       201:
 *         description: Aucune inscription n'existait, une première inscription a été créée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Enrollment' }
 *       400:
 *         description: Données invalides (durée, niveau, ou niveau manquant pour une première inscription)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               message: 'Données invalides'
 *               details: { level: "Le niveau est obligatoire : cet apprenant n'a encore aucune inscription" }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Apprenant introuvable (inexistant, supprimé ou administrateur)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Apprenant introuvable' }
 */
router.post(
  '/:id/enrollment/renew',
  requireAuth(),
  requireRole('ADMIN'),
  validate(renewSchema),
  enrollmentController.renew,
);

export default router;
