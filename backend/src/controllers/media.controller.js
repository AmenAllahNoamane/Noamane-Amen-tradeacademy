// Contrôleurs des médias : import / retrait des fichiers de leçon.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as mediaService from '../services/media.service.js';
import { getLessonOrFail } from '../services/lesson.service.js';

// Middleware placé AVANT Multer : inutile de recevoir 500 Mo pour une leçon qui n'existe pas.
// Garantit aussi que req.params.id (utilisé dans le nom du fichier) est un identifiant valide.
export const checkLessonExists = asyncHandler(async (req, res, next) => {
  await getLessonOrFail(req.params.id);
  next();
});

// POST /api/lessons/:id/video — req.file a été écrit et vérifié par le middleware upload.
export const uploadVideo = asyncHandler(async (req, res) => {
  const lesson = await mediaService.attachFile(req.params.id, 'video', req.file);
  res.json(lesson);
});

// DELETE /api/lessons/:id/video
export const removeVideo = asyncHandler(async (req, res) => {
  const lesson = await mediaService.removeFile(req.params.id, 'video');
  res.json(lesson);
});

// POST /api/lessons/:id/pdf
export const uploadPdf = asyncHandler(async (req, res) => {
  const lesson = await mediaService.attachFile(req.params.id, 'pdf', req.file);
  res.json(lesson);
});

// DELETE /api/lessons/:id/pdf
export const removePdf = asyncHandler(async (req, res) => {
  const lesson = await mediaService.removeFile(req.params.id, 'pdf');
  res.json(lesson);
});
