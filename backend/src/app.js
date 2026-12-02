// Construction de l'application Express (sans la démarrer : voir server.js).
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

// En-têtes HTTP de sécurité (X-Content-Type-Options, etc.).
app.use(helmet());

// Seul le frontend Angular est autorisé à appeler l'API depuis un navigateur.
app.use(cors({ origin: env.clientUrl }));

// Lecture des corps JSON, taille limitée pour éviter les abus.
app.use(express.json({ limit: '1mb' }));

// Libellés lisibles pour mongoose.connection.readyState (0, 1, 2, 3).
const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

// Route de santé : permet de vérifier que l'API et la base répondent.
app.get('/api/health', (req, res) => {
  const state = DB_STATES[mongoose.connection.readyState] || 'unknown';
  res.json({ status: 'ok', db: state });
});

// Toujours en dernier : route inconnue (404) puis gestion centralisée des erreurs.
app.use(notFound);
app.use(errorHandler);

export default app;
