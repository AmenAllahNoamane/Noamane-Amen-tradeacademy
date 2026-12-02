// Routeur principal de l'API, monté sur /api dans app.js.
import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import levelRoutes from './level.routes.js';
import courseRoutes from './course.routes.js';
import userRoutes from './user.routes.js';
import moduleRoutes from './module.routes.js';
import lessonRoutes from './lesson.routes.js';
import mediaRoutes from './media.routes.js';
import progressRoutes from './progress.routes.js';
import contactRequestRoutes from './contactRequest.routes.js';
import statsRoutes from './stats.routes.js';

const router = Router();

// Libellés lisibles pour mongoose.connection.readyState (0, 1, 2, 3).
const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: État de l'API
 *     description: Route publique qui vérifie que l'API répond et indique l'état de la connexion MongoDB.
 *     responses:
 *       200:
 *         description: L'API fonctionne
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 *                 db:
 *                   type: string
 *                   enum: [disconnected, connected, connecting, disconnecting, unknown]
 *                   example: connected
 */
router.get('/health', (req, res) => {
  const state = DB_STATES[mongoose.connection.readyState] || 'unknown';
  res.json({ status: 'ok', db: state });
});

router.use('/auth', authRoutes);
router.use('/levels', levelRoutes);
router.use('/courses', courseRoutes);
router.use('/users', userRoutes);
router.use('/modules', moduleRoutes);
router.use('/lessons', lessonRoutes);
router.use('/media', mediaRoutes);
router.use('/progress', progressRoutes);
router.use('/contact-requests', contactRequestRoutes);
router.use('/stats', statsRoutes);

export default router;
