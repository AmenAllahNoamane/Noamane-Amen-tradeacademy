// Contrôleurs des médias : import / retrait des fichiers de leçon, jeton de média et lecture.
import fs from 'node:fs';
import { pipeline } from 'node:stream';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { parseRange } from '../utils/httpRange.js';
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

// GET /api/lessons/:id/media-token — jeton de 5 minutes pour lire les fichiers de la leçon.
export const createToken = asyncHandler(async (req, res) => {
  const result = await mediaService.createMediaToken(req.user, req.params.id);
  res.json(result);
});

// Envoie le fichier (ou une partie) au client par morceaux, sans le charger en mémoire.
// pipeline relie le flux de lecture du fichier à la réponse HTTP et ferme tout proprement.
// Ses erreurs sont ignorées : le plus souvent, le navigateur a simplement interrompu le
// téléchargement (saut dans la vidéo, page fermée), ce qui est normal.
function sendFile(res, fullPath, range) {
  pipeline(fs.createReadStream(fullPath, range), res, () => {});
}

// GET /api/media/:lessonId/stream?token=... — lecture de la vidéo, avec prise en charge de Range.
export const streamVideo = asyncHandler(async (req, res) => {
  const { fullPath, size } = await mediaService.getProtectedFile(req.params.lessonId, req.query.token, 'video');
  const rangeHeader = req.headers.range;

  // Sans en-tête Range : tout le fichier, statut 200.
  if (!rangeHeader) {
    res.status(200).set({
      'Content-Type': 'video/mp4',
      'Content-Length': size,
      'Accept-Ranges': 'bytes', // annonce au navigateur qu'il peut demander des plages
    });
    return sendFile(res, fullPath);
  }

  // Avec Range : seulement la plage demandée, statut 206 Partial Content.
  const range = parseRange(rangeHeader, size);
  if (!range) {
    // 416 : plage impossible ; Content-Range indique la taille réelle du fichier.
    res.set('Content-Range', `bytes */${size}`);
    throw new ApiError(416, 'Plage demandée invalide');
  }

  res.status(206).set({
    'Content-Type': 'video/mp4',
    'Content-Length': range.end - range.start + 1, // taille du morceau, pas du fichier
    'Content-Range': `bytes ${range.start}-${range.end}/${size}`,
    'Accept-Ranges': 'bytes',
  });
  sendFile(res, fullPath, range); // createReadStream lit de start à end INCLUS
});

// GET /api/media/:lessonId/pdf?token=... — support PDF affiché dans le navigateur.
export const sendPdf = asyncHandler(async (req, res) => {
  const { fullPath, size } = await mediaService.getProtectedFile(req.params.lessonId, req.query.token, 'pdf');
  res.status(200).set({
    'Content-Type': 'application/pdf',
    'Content-Length': size,
    // inline : affiché dans le navigateur (et non téléchargé d'office) ; nom proposé à l'enregistrement.
    'Content-Disposition': `inline; filename="lecon-${req.params.lessonId}.pdf"`,
  });
  sendFile(res, fullPath);
});
