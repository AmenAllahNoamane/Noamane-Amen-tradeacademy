// Routes d'authentification, montées sur /api/auth.
import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { loginLimiter } from '../middlewares/rateLimit.js';
import { loginSchema, changePasswordSchema } from '../validators/auth.schemas.js';

const router = Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Se connecter
 *     description: >
 *       Vérifie l'e-mail et le mot de passe puis renvoie un jeton JWT et le profil.
 *       Un apprenant dont l'inscription a expiré peut se connecter (l'accès aux contenus lui sera refusé).
 *       Si `user.mustChangePassword` vaut true, le frontend doit rediriger vers le changement de mot de passe.
 *       Limité à 5 tentatives par adresse IP toutes les 15 minutes.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginInput' }
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/LoginResponse' }
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { email: "Format d'e-mail invalide" } }
 *       401:
 *         description: Identifiants incorrects (même message que le compte existe ou non)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'E-mail ou mot de passe incorrect' }
 *       403:
 *         description: Compte désactivé par l'administrateur
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Compte désactivé' }
 *       429:
 *         description: Trop de tentatives
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Trop de tentatives de connexion, réessayez dans 15 minutes.' }
 */
// Ordre des middlewares : limitation → validation du corps → contrôleur.
router.post('/login', loginLimiter, validate(loginSchema), controller.login);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Profil de l'utilisateur connecté
 *     description: >
 *       Renvoie l'utilisateur connecté et son inscription la plus récente (niveau, dates, `isExpired`),
 *       ou `enrollment: null`. Accessible même si l'utilisateur doit changer son mot de passe.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Profil et inscription
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Me' }
 *       401:
 *         description: Jeton absent, invalide ou expiré, ou compte désactivé/supprimé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 */
// Accessibles même avec un mot de passe temporaire (sinon l'utilisateur serait bloqué).
router.get('/me', requireAuth({ allowMustChangePassword: true }), controller.me);

/**
 * @openapi
 * /auth/change-password:
 *   post:
 *     tags: [Auth]
 *     summary: Changer son mot de passe
 *     description: >
 *       Remplace le mot de passe de l'utilisateur connecté et remet `mustChangePassword` à false.
 *       Le nouveau mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule
 *       et un chiffre, être confirmé et différer de l'actuel.
 *       Accessible même si l'utilisateur doit changer son mot de passe (c'est son but).
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ChangePasswordInput' }
 *     responses:
 *       200:
 *         description: Mot de passe modifié
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: 'Mot de passe modifié' }
 *       400:
 *         description: Données invalides ou mot de passe actuel incorrect
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             examples:
 *               confirmation:
 *                 summary: Confirmation différente
 *                 value: { message: 'Données invalides', details: { confirmPassword: 'Les mots de passe ne correspondent pas' } }
 *               actuel:
 *                 summary: Mot de passe actuel incorrect
 *                 value: { message: 'Mot de passe actuel incorrect', details: { currentPassword: 'Mot de passe actuel incorrect' } }
 *       401:
 *         description: Jeton absent, invalide ou expiré, ou compte désactivé/supprimé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Jeton invalide ou expiré' }
 */
router.post(
  '/change-password',
  requireAuth({ allowMustChangePassword: true }),
  validate(changePasswordSchema),
  controller.changePassword,
);

export default router;
