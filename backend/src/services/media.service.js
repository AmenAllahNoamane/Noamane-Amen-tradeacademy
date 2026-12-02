// Logique métier des fichiers de leçon (vidéo MP4, support PDF).
import fs from 'node:fs/promises';
import { Lesson, User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { deleteMediaFile, resolveMediaPath, toRelativeMediaPath } from '../utils/mediaStorage.js';
import { signMediaToken, verifyMediaToken, MEDIA_TOKEN_TTL_SECONDS } from '../utils/jwt.js';
import { getLessonOrFail, getReadableLesson } from './lesson.service.js';

// Champ du modèle Lesson et libellé pour chaque type de fichier.
const FILE_FIELDS = {
  video: { field: 'videoPath', label: 'vidéo' },
  pdf: { field: 'pdfPath', label: 'PDF' },
};

// Rattache le fichier importé par Multer à la leçon (ADMIN).
// Remplacement : l'ancien fichier est supprimé du disque APRÈS l'enregistrement du nouveau chemin.
export async function attachFile(lessonId, kind, file) {
  const { field } = FILE_FIELDS[kind];
  const relativePath = toRelativeMediaPath(file.path);

  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    await deleteMediaFile(relativePath); // leçon supprimée pendant l'envoi : on ne garde pas le fichier
    throw new ApiError(404, 'Leçon introuvable');
  }

  const oldPath = lesson[field];
  lesson[field] = relativePath;
  await lesson.save();
  await deleteMediaFile(oldPath);
  return lesson;
}

// Retire le fichier d'une leçon (ADMIN) : supprimé du disque, chemin remis à null.
export async function removeFile(lessonId, kind) {
  const { field, label } = FILE_FIELDS[kind];
  const lesson = await getLessonOrFail(lessonId);
  if (!lesson[field]) {
    throw new ApiError(404, `Aucun fichier ${label} pour cette leçon`);
  }

  await deleteMediaFile(lesson[field]);
  lesson[field] = null;
  await lesson.save();
  return lesson;
}

// ---------------------------------------------------------------------------
// Lecture sécurisée : la balise <video> du navigateur n'envoie pas l'en-tête Authorization.
// 1. Angular demande un jeton de média (route protégée par le JWT d'accès) ;
// 2. le lecteur charge /api/media/:lessonId/stream?token=... ;
// 3. le serveur revérifie le jeton ET les droits de l'utilisateur à chaque requête.
// ---------------------------------------------------------------------------

// GET /lessons/:id/media-token — mêmes vérifications que la lecture de la leçon.
// Les URL sont relatives (/api/...) : en Docker, le frontend et l'API partagent la même origine.
export async function createMediaToken(user, lessonId) {
  const { lesson } = await getReadableLesson(user, lessonId);
  const token = signMediaToken(user._id, lesson._id);
  const base = `/api/media/${lesson._id}`;
  return {
    token,
    expiresIn: MEDIA_TOKEN_TTL_SECONDS,
    videoUrl: lesson.videoPath ? `${base}/stream?token=${token}` : null,
    pdfUrl: lesson.pdfPath ? `${base}/pdf?token=${token}` : null,
  };
}

// Vérifie le jeton de média puis les droits, et renvoie le fichier à servir : { fullPath, size }.
export async function getProtectedFile(lessonId, token, kind) {
  // 1. Jeton présent, signé par nous, non expiré, de type 'media'.
  if (typeof token !== 'string' || !token) {
    throw new ApiError(401, 'Jeton de média requis');
  }
  let payload;
  try {
    payload = verifyMediaToken(token);
  } catch {
    throw new ApiError(401, 'Jeton de média invalide ou expiré');
  }

  // 2. Jeton émis pour CETTE leçon (un jeton ne peut pas servir à lire une autre leçon).
  if (payload.lessonId !== lessonId) {
    throw new ApiError(403, 'Ce jeton ne donne pas accès à cette leçon');
  }

  // 3. Le compte est toujours actif et non supprimé (il a pu être désactivé depuis l'émission).
  const user = await User.findById(payload.sub);
  if (!user || user.deletedAt || !user.isActive) {
    throw new ApiError(401, 'Compte introuvable ou désactivé');
  }

  // 4. L'accès est toujours valable (formation publiée, inscription non expirée, niveau suffisant).
  const { lesson } = await getReadableLesson(user, lessonId);

  // 5. Le fichier existe.
  const { field, label } = FILE_FIELDS[kind];
  if (!lesson[field]) {
    throw new ApiError(404, `Aucun fichier ${label} pour cette leçon`);
  }
  const fullPath = resolveMediaPath(lesson[field]);
  try {
    const { size } = await fs.stat(fullPath);
    return { fullPath, size };
  } catch {
    throw new ApiError(404, 'Fichier introuvable sur le serveur');
  }
}
