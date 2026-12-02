// Connexion / déconnexion à MongoDB via Mongoose.
import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  await mongoose.connect(env.mongoUri);
  // On affiche l'hôte et le nom de la base, jamais l'URI complète (elle peut contenir un mot de passe).
  const { host, name } = mongoose.connection;
  console.log(`[db] Connecté à MongoDB (${host}/${name})`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  console.log('[db] Déconnecté de MongoDB');
}
