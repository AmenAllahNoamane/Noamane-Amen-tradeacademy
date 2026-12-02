// Routes des niveaux, montées sur /api/levels.
// Pas de POST ni de DELETE : les 3 niveaux sont fixes (cahier des charges, F06).
import { Router } from 'express';
import * as controller from '../controllers/level.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { levelUpdateSchema } from '../validators/level.schemas.js';

const router = Router();

/**
 * @openapi
 * /levels:
 *   get:
 *     tags: [Levels]
 *     summary: Lister les niveaux
 *     description: >
 *       Route publique. Renvoie les 3 niveaux de formation triés par numéro : titre, description,
 *       tarifs 6 mois et 1 an, points forts, et les compteurs calculés courseCount, lessonCount
 *       et totalLessonCount (contenu publié uniquement, cumulé avec les niveaux inférieurs).
 *       Utilisée par la landing page (tarifs) et par le formulaire de demande d'inscription.
 *     responses:
 *       200:
 *         description: Liste des niveaux triés de 1 à 3
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Level' }
 */
router.get('/', controller.list);

/**
 * @openapi
 * /levels/{id}:
 *   get:
 *     tags: [Levels]
 *     summary: Détail d'un niveau
 *     description: Route publique. Renvoie un niveau à partir de son identifiant MongoDB.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB du niveau
 *     responses:
 *       200:
 *         description: Le niveau demandé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Level' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       404:
 *         description: Niveau introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Niveau introuvable' }
 */
router.get('/:id', controller.getOne);

/**
 * @openapi
 * /levels/{id}:
 *   put:
 *     tags: [Levels]
 *     summary: Modifier un niveau
 *     description: >
 *       Réservé à l'administrateur. Modifie le titre, la description et/ou le tarif d'un niveau
 *       (mise à jour partielle : seuls les champs envoyés changent). Le tarif doit être strictement positif.
 *       Le numéro du niveau n'est pas modifiable (champ ignoré s'il est envoyé).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB du niveau
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LevelInput' }
 *     responses:
 *       200:
 *         description: Niveau modifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Level' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { price: 'Le prix doit être strictement supérieur à 0' } }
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
 *         description: Niveau introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Niveau introuvable' }
 */
router.put('/:id', requireAuth(), requireRole('ADMIN'), validate(levelUpdateSchema), controller.update);

export default router;
