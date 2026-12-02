// Point d'entrée : connexion à la base puis démarrage du serveur HTTP.
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js';
import { ensureMediaDirs } from './utils/mediaStorage.js';

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('[db] Connexion à MongoDB impossible :', err.message);
    process.exit(1);
  }

  // Dossier privé des médias (videos/, pdfs/) : créé s'il n'existe pas.
  await ensureMediaDirs();
  console.log(`[media] Dossier des médias : ${env.mediaDir}`);

  const server = app.listen(env.port, () => {
    console.log(`[server] API démarrée sur http://localhost:${env.port}`);
  });

  // Arrêt propre (Ctrl+C ou `docker stop`) : on ferme le serveur puis la base.
  const shutdown = (signal) => {
    console.log(`[server] Signal ${signal} reçu, arrêt en cours...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
