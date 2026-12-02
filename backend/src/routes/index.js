// Routeur principal de l'API, monté sur /api dans app.js.
import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';

const router = Router();

// Libellés lisibles pour mongoose.connection.readyState (0, 1, 2, 3).
const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

// Route de santé : permet de vérifier que l'API et la base répondent.
router.get('/health', (req, res) => {
  const state = DB_STATES[mongoose.connection.readyState] || 'unknown';
  res.json({ status: 'ok', db: state });
});

router.use('/auth', authRoutes);

export default router;
