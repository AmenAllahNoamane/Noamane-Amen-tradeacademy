// Logique métier des fichiers de leçon (vidéo MP4, support PDF).
import { Lesson } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { deleteMediaFile, toRelativeMediaPath } from '../utils/mediaStorage.js';
import { getLessonOrFail } from './lesson.service.js';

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
