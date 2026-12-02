// Routes des modules, montées sur /api/modules (administrateur uniquement).
// La liste et la création se font depuis la formation : voir course.routes.js (/courses/:courseId/modules).
// Les leçons d'un module sont imbriquées ici : /api/modules/:moduleId/lessons.
import { Router } from 'express';
import * as controller from '../controllers/module.controller.js';
import * as lessonController from '../controllers/lesson.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { moduleUpdateSchema } from '../validators/module.schemas.js';
import { lessonCreateSchema, lessonReorderSchema } from '../validators/lesson.schemas.js';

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

// ---------------------------------------------------------------------------
// Leçons d'un module
// ---------------------------------------------------------------------------

/**
 * @openapi
 * /modules/{moduleId}/lessons:
 *   post:
 *     tags: [Lessons]
 *     summary: Ajouter une leçon à un module
 *     description: >
 *       Réservé à l'administrateur. Sans `order`, la leçon est placée à la fin du module.
 *       Un ordre déjà utilisé dans le module répond 409. La vidéo et le PDF s'ajoutent ensuite avec
 *       POST /lessons/{id}/video et POST /lessons/{id}/pdf.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: moduleId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB du module
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LessonInput' }
 *     responses:
 *       201:
 *         description: Leçon créée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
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
 *       409:
 *         description: Ordre déjà utilisé dans le module
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Cet ordre est déjà utilisé dans le module', details: { order: 'Cet ordre est déjà utilisé' } }
 */
router.post(
  '/:moduleId/lessons',
  requireAuth(),
  requireRole('ADMIN'),
  validate(lessonCreateSchema),
  lessonController.create,
);

/**
 * @openapi
 * /modules/{moduleId}/lessons/order:
 *   put:
 *     tags: [Lessons]
 *     summary: Réordonner les leçons d'un module
 *     description: >
 *       Réservé à l'administrateur. `lessonIds` doit contenir exactement TOUTES les leçons du module,
 *       chacune une seule fois, dans le nouvel ordre (la première reçoit l'ordre 1). Sinon 400.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: moduleId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB du module
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReorderInput' }
 *           example: { lessonIds: ['665f1c2e9b1d4a0012345802', '665f1c2e9b1d4a0012345801'] }
 *     responses:
 *       200:
 *         description: Leçons du module dans leur nouvel ordre
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Liste invalide (identifiant manquant, en double ou étranger au module)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               message: 'Données invalides'
 *               details: { lessonIds: 'La liste doit contenir exactement tous les éléments, chacun une seule fois' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Module introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Module introuvable' }
 */
router.put(
  '/:moduleId/lessons/order',
  requireAuth(),
  requireRole('ADMIN'),
  validate(lessonReorderSchema),
  lessonController.reorder,
);

export default router;
