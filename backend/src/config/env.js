// Lecture centralisée des variables d'environnement.
// Tout le reste du code importe `env` au lieu de lire process.env directement.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dossier backend/ (deux niveaux au-dessus de src/config/).
const BACKEND_DIR = fileURLToPath(new URL('../../', import.meta.url));

// En développement, on charge backend/.env (API native de Node >= 20.12, pas besoin de dotenv).
// En Docker, le fichier n'existe pas : les variables viennent de docker-compose, on ignore l'erreur.
try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch {
  // Pas de fichier .env : on utilise uniquement les variables déjà définies.
}

// Variables sans lesquelles l'API ne peut pas fonctionner.
const REQUIRED = ['MONGO_URI', 'JWT_SECRET'];
const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`[config] Variables d'environnement manquantes : ${missing.join(', ')}`);
  console.error('[config] Copiez backend/.env.example en backend/.env puis complétez-le.');
  process.exit(1);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:4200',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  // Dossier PRIVÉ des vidéos et PDF (jamais servi en statique), converti en chemin absolu.
  // Un chemin relatif part du dossier backend/ ; par défaut backend/media.
  // En Docker : /app/media (volume media_data).
  mediaDir: path.resolve(BACKEND_DIR, process.env.MEDIA_DIR || 'media'),
  // Utilisées uniquement par le seed (vérifiées là-bas).
  adminEmail: process.env.ADMIN_EMAIL,
  adminPassword: process.env.ADMIN_PASSWORD,
  adminFirstName: process.env.ADMIN_FIRST_NAME || 'Admin',
  adminLastName: process.env.ADMIN_LAST_NAME || 'TradeAcademy',
  seedStudentPassword: process.env.SEED_STUDENT_PASSWORD,
};
