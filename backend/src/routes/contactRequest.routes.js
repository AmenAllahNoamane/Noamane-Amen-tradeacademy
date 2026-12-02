// Routes des demandes de contact (F08), montées sur /api/contact-requests.
// L'envoi (POST /) est PUBLIC : c'est le formulaire de la vitrine.
// Toutes les autres routes sont réservées à l'administrateur : requireAuth() puis requireRole('ADMIN').
import { Router } from 'express';
import * as controller from '../controllers/contactRequest.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { contactLimiter } from '../middlewares/rateLimit.js';
import {
  contactRequestCreateSchema,
  contactRequestQuerySchema,
  contactStatusSchema,
  createAccountFromRequestSchema,
} from '../validators/contactRequest.schemas.js';

const router = Router();

/**
 * @openapi
 * /contact-requests:
 *   post:
 *     tags: [ContactRequests]
 *     summary: Envoyer une demande d'inscription (public)
 *     description: >
 *       Route publique, sans authentification : formulaire de contact de la vitrine. La demande est
 *       enregistrée avec le statut NEW ; seuls un message de confirmation et l'identifiant sont renvoyés.
 *       Le téléphone est enregistré sans espaces et l'e-mail en minuscules. Le niveau souhaité doit exister en base.
 *       Anti-abus : 5 envois maximum par adresse IP et par heure (429 au-delà), et champ « pot de miel »
 *       `website` qui doit rester vide (s'il est rempli, l'API répond 201 mais n'enregistre rien).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ContactRequestInput' }
 *     responses:
 *       201:
 *         description: Demande enregistrée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: 'Votre demande a bien été envoyée. Nous vous recontacterons très prochainement.' }
 *                 id: { type: string, description: 'Identifiant de la demande', example: '665f1c2e9b1d4a0012345800' }
 *       400:
 *         description: Données invalides (ou niveau souhaité inexistant)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               message: 'Données invalides'
 *               details: { phone: 'Numéro de téléphone invalide : format attendu +216 suivi de 8 chiffres ou +33 suivi de 9 chiffres' }
 *       429:
 *         description: Trop de demandes envoyées depuis la même adresse IP (5 par heure)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Trop de demandes envoyées depuis cette adresse, réessayez dans une heure.' }
 */
// Le limiteur passe AVANT la validation : même un envoi invalide est compté.
router.post('/', contactLimiter, validate(contactRequestCreateSchema), controller.create);

/**
 * @openapi
 * /contact-requests:
 *   get:
 *     tags: [ContactRequests]
 *     summary: Lister les demandes de contact
 *     description: >
 *       Réservé à l'administrateur. Demandes triées de la plus récente à la plus ancienne (date d'envoi),
 *       avec le compte créé depuis chacune (`user`, ou null). Les filtres se cumulent ; le filtrage, le tri
 *       et la pagination sont faits par MongoDB (`total` = nombre de demandes correspondant aux filtres).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         schema: { type: string, enum: [NEW, IN_PROGRESS, ACCEPTED, REJECTED] }
 *         description: Statut de la demande
 *       - in: query
 *         name: level
 *         required: false
 *         schema: { type: integer, enum: [1, 2, 3] }
 *         description: Niveau souhaité
 *       - in: query
 *         name: search
 *         required: false
 *         schema: { type: string, maxLength: 100 }
 *         description: Texte recherché dans le nom, l'e-mail ou le téléphone (insensible à la casse ; espaces ignorés pour le téléphone)
 *       - in: query
 *         name: page
 *         required: false
 *         schema: { type: integer, minimum: 1, default: 1 }
 *         description: Numéro de page (à partir de 1)
 *       - in: query
 *         name: limit
 *         required: false
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *         description: Nombre de demandes par page
 *     responses:
 *       200:
 *         description: Page de demandes
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ContactRequestListResponse' }
 *       400:
 *         description: Filtre ou pagination invalide
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { status: 'Le statut doit valoir NEW, IN_PROGRESS, ACCEPTED ou REJECTED' } }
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
router.get(
  '/',
  requireAuth(),
  requireRole('ADMIN'),
  validate(contactRequestQuerySchema, 'query'),
  controller.list,
);

/**
 * @openapi
 * /contact-requests/{id}:
 *   get:
 *     tags: [ContactRequests]
 *     summary: Détail d'une demande de contact
 *     description: >
 *       Réservé à l'administrateur. Renvoie la demande complète, avec le compte créé depuis celle-ci
 *       (`user` peuplé : _id, email, firstName, lastName ; null si aucun compte). Sert aussi à pré-remplir
 *       le formulaire de création de compte (nom, e-mail, téléphone, niveau souhaité).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la demande
 *     responses:
 *       200:
 *         description: La demande
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ContactRequest' }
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
 *         description: Demande introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Demande introuvable' }
 */
router.get('/:id', requireAuth(), requireRole('ADMIN'), controller.getOne);

/**
 * @openapi
 * /contact-requests/{id}/status:
 *   patch:
 *     tags: [ContactRequests]
 *     summary: Changer le statut d'une demande
 *     description: >
 *       Réservé à l'administrateur. NEW → IN_PROGRESS → ACCEPTED (inscription confirmée hors plateforme)
 *       ou REJECTED. `handledAt` reçoit la date du jour si le statut change réellement.
 *       Une demande depuis laquelle un compte a été créé doit rester ACCEPTED (409 sinon).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la demande
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ContactStatusInput' }
 *     responses:
 *       200:
 *         description: Demande mise à jour
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ContactRequest' }
 *       400:
 *         description: Statut invalide ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { status: 'Le statut doit valoir NEW, IN_PROGRESS, ACCEPTED ou REJECTED' } }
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
 *         description: Demande introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Demande introuvable' }
 *       409:
 *         description: Un compte a déjà été créé depuis cette demande, qui doit rester ACCEPTED
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Un compte a déjà été créé depuis cette demande : elle doit rester acceptée' }
 */
router.patch(
  '/:id/status',
  requireAuth(),
  requireRole('ADMIN'),
  validate(contactStatusSchema),
  controller.updateStatus,
);

/**
 * @openapi
 * /contact-requests/{id}:
 *   delete:
 *     tags: [ContactRequests]
 *     summary: Supprimer une demande de contact
 *     description: >
 *       Réservé à l'administrateur. Suppression définitive de la demande (ce n'est pas un compte :
 *       pas de suppression logique). Le compte éventuellement créé depuis cette demande n'est pas modifié.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la demande
 *     responses:
 *       204:
 *         description: Demande supprimée (aucun contenu renvoyé)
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
 *         description: Demande introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Demande introuvable' }
 */
router.delete('/:id', requireAuth(), requireRole('ADMIN'), controller.remove);

/**
 * @openapi
 * /contact-requests/{id}/create-account:
 *   post:
 *     tags: [ContactRequests]
 *     summary: Créer le compte apprenant depuis une demande acceptée
 *     description: >
 *       Réservé à l'administrateur. La demande doit avoir le statut ACCEPTED et ne pas avoir déjà de compte.
 *       Même traitement que POST /users : compte STUDENT avec `mustChangePassword: true`, première inscription
 *       (date de fin calculée) et mot de passe temporaire renvoyé UNE SEULE FOIS. L'e-mail et le téléphone
 *       sont repris de la demande ; le niveau vaut par défaut le niveau souhaité. Sans firstName / lastName,
 *       `fullName` est découpé : premier mot = prénom, reste = nom (« Ali Ben Salah » → Ali / Ben Salah ;
 *       un seul mot sert de prénom et de nom). Le compte créé est enregistré dans `user` de la demande.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la demande
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CreateAccountFromRequestInput' }
 *     responses:
 *       201:
 *         description: Apprenant et inscription créés
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/StudentCreatedResponse' }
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
 *         description: Demande introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Demande introuvable' }
 *       409:
 *         description: Demande non acceptée, compte déjà créé depuis cette demande, ou e-mail déjà utilisé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             examples:
 *               nonAcceptee:
 *                 summary: Demande non acceptée
 *                 value: { message: 'La demande doit être acceptée (statut ACCEPTED) avant de créer le compte' }
 *               dejaCree:
 *                 summary: Compte déjà créé
 *                 value: { message: 'Un compte a déjà été créé depuis cette demande' }
 *               emailPris:
 *                 summary: E-mail déjà utilisé
 *                 value: { message: 'Cet e-mail est déjà utilisé', details: { email: 'Cet e-mail est déjà utilisé' } }
 */
router.post(
  '/:id/create-account',
  requireAuth(),
  requireRole('ADMIN'),
  validate(createAccountFromRequestSchema),
  controller.createAccount,
);

export default router;
