// Route des statistiques du tableau de bord (F09), montée sur /api/stats.
// Réservée à l'administrateur : requireAuth() puis requireRole('ADMIN').
import { Router } from 'express';
import * as controller from '../controllers/stats.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

/**
 * @openapi
 * /stats:
 *   get:
 *     tags: [Stats]
 *     summary: Statistiques du tableau de bord administrateur
 *     description: >
 *       Réservé à l'administrateur (F09). Compteurs calculés à la demande, apprenants supprimés exclus partout.
 *       `students` : apprenants non supprimés répartis par statut, avec la même règle que GET /users
 *       (`inactive` = compte désactivé ; `expired` = compte actif mais inscription la plus récente expirée ;
 *       `active` = sinon, y compris un apprenant sans inscription). `studentsByLevel` : nombre d'apprenants
 *       selon le niveau de leur inscription la plus récente (date de fin la plus lointaine), quel que soit
 *       leur statut — même règle que le filtre `level` de GET /users ; les 3 niveaux sont toujours présents.
 *       `videos` = nombre de leçons ayant une vidéo (une vidéo au plus par leçon). `expiringSoon` : apprenants
 *       au statut `active` dont l'inscription la plus récente se termine dans les 30 jours. `latestEnrollments` :
 *       les 5 inscriptions créées le plus récemment ; `latestContactRequests` : les 5 dernières demandes reçues.
 *       Données des graphiques : `enrollmentsByWeek` (12 semaines, semaines vides à 0), `courseProgress`
 *       (progression moyenne des apprenants ayant accès à chaque formation publiée) et `expiringAccesses`
 *       (accès actifs qui se terminent dans les 60 jours). Toutes les requêtes sont lancées en parallèle.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Statistiques du tableau de bord
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/StatsResponse' }
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 */
router.get('/', requireAuth(), requireRole('ADMIN'), controller.getStats);

export default router;
