// Routes des demandes de contact (F08), montées sur /api/contact-requests.
// L'envoi (POST /) est PUBLIC : c'est le formulaire de la vitrine.
import { Router } from 'express';
import * as controller from '../controllers/contactRequest.controller.js';
import { validate } from '../middlewares/validate.js';
import { contactLimiter } from '../middlewares/rateLimit.js';
import { contactRequestCreateSchema } from '../validators/contactRequest.schemas.js';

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

export default router;
