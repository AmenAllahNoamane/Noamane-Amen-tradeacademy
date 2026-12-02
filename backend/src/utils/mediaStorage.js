// Accès au dossier PRIVÉ des médias (MEDIA_DIR) : création, chemins, suppression.
// En base, on stocke un chemin RELATIF à MEDIA_DIR (ex. "videos/<id>-<date>.mp4") :
// si le dossier change (développement → Docker), les chemins restent valables.
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

// Sous-dossiers par type de fichier.
export const MEDIA_FOLDERS = { video: 'videos', pdf: 'pdfs' };

// Crée MEDIA_DIR/videos et MEDIA_DIR/pdfs s'ils n'existent pas (appelé au démarrage et par le seed).
// recursive: true crée aussi les dossiers parents et ne lève pas d'erreur si le dossier existe.
export async function ensureMediaDirs() {
  for (const folder of Object.values(MEDIA_FOLDERS)) {
    await fs.mkdir(path.join(env.mediaDir, folder), { recursive: true });
  }
}

// Chemin relatif (stocké en base) → chemin absolu sur le disque.
// Protection contre le « path traversal » : un chemin comme "../../.env" sortirait de MEDIA_DIR.
// path.relative calcule le trajet de MEDIA_DIR vers le fichier : s'il commence par ".."
// (ou est absolu, autre lecteur Windows), le fichier est en dehors → refus.
export function resolveMediaPath(relativePath) {
  const fullPath = path.resolve(env.mediaDir, relativePath);
  const fromMediaDir = path.relative(env.mediaDir, fullPath);
  if (!fromMediaDir || fromMediaDir.startsWith('..') || path.isAbsolute(fromMediaDir)) {
    throw new ApiError(400, 'Chemin de fichier invalide');
  }
  return fullPath;
}

// Chemin absolu (fichier écrit par Multer) → chemin relatif à MEDIA_DIR, toujours avec des "/".
export function toRelativeMediaPath(fullPath) {
  return path.relative(env.mediaDir, fullPath).split(path.sep).join('/');
}

// Supprime un fichier du stockage ; ne fait rien si le chemin est vide ou si le fichier n'existe plus.
export async function deleteMediaFile(relativePath) {
  if (!relativePath) return;
  try {
    await fs.unlink(resolveMediaPath(relativePath));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err; // ENOENT = fichier déjà absent : ce n'est pas une erreur
  }
}
