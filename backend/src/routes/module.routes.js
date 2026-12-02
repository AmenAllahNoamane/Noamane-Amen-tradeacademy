// Routes des modules, montées sur /api/modules (administrateur uniquement).
// La liste et la création se font depuis la formation : voir course.routes.js (/courses/:courseId/modules).
import { Router } from 'express';
import * as controller from '../controllers/module.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { moduleUpdateSchema } from '../validators/module.schemas.js';

const router = Router();

/**
 * @openapi
 * /modules/{id}:
 *   put:
 *     tags: [Modules]
 *     summary: Renommer un module
 *     description: >
 *       Réservé à l'administrateur. Modifie le titre du module.
 *       L'ordre se change avec PUT /courses/{courseId}/modules/order.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB du module
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string, maxLength: 150, example: 'Les figures de retournement' }
 *     responses:
 *       200:
 *         description: Module modifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Module' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { title: 'Le titre est obligatoire' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Module introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Module introuvable' }
 */
router.put('/:id', requireAuth(), requireRole('ADMIN'), validate(moduleUpdateSchema), controller.update);

/**
 * @openapi
 * /modules/{id}:
 *   delete:
 *     tags: [Modules]
 *     summary: Supprimer un module
 *     description: >
 *       Réservé à l'administrateur. Refusé (409) tant que le module contient des leçons :
 *       il faut d'abord supprimer ses leçons.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB du module
 *     responses:
 *       204:
 *         description: Module supprimé (aucun contenu renvoyé)
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Module introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Module introuvable' }
 *       409:
 *         description: Le module contient des leçons
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Impossible de supprimer un module qui contient des leçons' }
 */
router.delete('/:id', requireAuth(), requireRole('ADMIN'), controller.remove);

export default router;
