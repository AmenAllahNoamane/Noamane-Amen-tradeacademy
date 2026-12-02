// Routes de la progression, montées sur /api/progress (apprenant connecté).
// Marquer une leçon terminée : voir lesson.routes.js (/lessons/:id/complete).
import { Router } from 'express';
import * as controller from '../controllers/progress.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

/**
 * @openapi
 * /progress:
 *   get:
 *     tags: [Progress]
 *     summary: Ma progression (tableau de bord apprenant)
 *     description: >
 *       Réservé à un apprenant. Pour chaque formation publiée de niveau inférieur ou égal à son niveau
 *       acquis : nombre de leçons terminées, nombre total de leçons et pourcentage (arrondi).
 *       Si l'inscription a expiré, les formations restent listées avec `isLocked: true` : la progression
 *       est conservée et retrouvée après renouvellement. `lastLessonViewed` permet de reprendre
 *       la dernière leçon consultée (null si aucune, ou si elle n'est plus disponible).
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Progression par formation et dernière leçon consultée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ProgressSummary' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: Rôle apprenant requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 */
router.get('/', requireAuth(), requireRole('STUDENT'), controller.getMine);

export default router;
