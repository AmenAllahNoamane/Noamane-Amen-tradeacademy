// Routes des leçons, montées sur /api/lessons.
// Lecture : utilisateur connecté (accès vérifié par le service). Écriture : administrateur uniquement.
// La création et l'ordre se font depuis le module : voir module.routes.js (/modules/:moduleId/lessons).
import { Router } from 'express';
import * as controller from '../controllers/lesson.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { lessonUpdateSchema } from '../validators/lesson.schemas.js';

const router = Router();

/**
 * @openapi
 * /lessons/{id}:
 *   get:
 *     tags: [Lessons]
 *     summary: Détail d'une leçon (lecteur)
 *     description: >
 *       Utilisateur connecté. Administrateur : tous les champs, y compris les chemins des fichiers.
 *       Apprenant : la formation doit être publiée (sinon 404), l'inscription non expirée
 *       (sinon 403 `ENROLLMENT_EXPIRED`) et le niveau acquis suffisant (sinon 403 `LEVEL_LOCKED`).
 *       Renvoie hasVideo / hasPdf (jamais les chemins), le module, la formation, les leçons précédente
 *       et suivante (dans toute la formation, d'un module à l'autre) et `completed`.
 *       La consultation est enregistrée (Progress.lastViewedAt et dernière leçon vue de l'apprenant).
 *       Pour lire la vidéo ou le PDF : GET /lessons/{id}/media-token.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: La leçon
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/ContentLocked' }
 *       404:
 *         description: Leçon introuvable, ou formation non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.get('/:id', requireAuth(), controller.getOne);

/**
 * @openapi
 * /lessons/{id}:
 *   put:
 *     tags: [Lessons]
 *     summary: Modifier une leçon
 *     description: >
 *       Réservé à l'administrateur. Mise à jour partielle du titre, de la description et de la durée.
 *       L'ordre se change avec PUT /modules/{moduleId}/lessons/order ; les fichiers avec les routes
 *       /lessons/{id}/video et /lessons/{id}/pdf.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LessonInput' }
 *           example: { durationSeconds: 615 }
 *     responses:
 *       200:
 *         description: Leçon modifiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { durationSeconds: 'La durée ne peut pas être négative' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.put('/:id', requireAuth(), requireRole('ADMIN'), validate(lessonUpdateSchema), controller.update);

/**
 * @openapi
 * /lessons/{id}:
 *   delete:
 *     tags: [Lessons]
 *     summary: Supprimer une leçon
 *     description: >
 *       Réservé à l'administrateur. Supprime la leçon, les lignes de progression des apprenants
 *       qui la concernent, et efface la « dernière leçon vue » des apprenants qui pointaient vers elle.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       204:
 *         description: Leçon supprimée (aucun contenu renvoyé)
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.delete('/:id', requireAuth(), requireRole('ADMIN'), controller.remove);

export default router;
