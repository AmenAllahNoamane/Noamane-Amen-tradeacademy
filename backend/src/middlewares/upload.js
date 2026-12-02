// Import des fichiers de leçon avec Multer (formulaire multipart/form-data).
// Trois contrôles successifs :
// 1. limite de taille (Multer coupe l'envoi au-delà → erreur 413 traduite par errorHandler) ;
// 2. type MIME DÉCLARÉ par le navigateur (fileFilter) → 400 si ce n'est pas MP4 / PDF ;
// 3. octets RÉELS du fichier, après écriture : le MIME déclaré peut mentir
//    (un .exe renommé en .mp4) → 400 et fichier supprimé.
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { MEDIA_FOLDERS } from '../utils/mediaStorage.js';

const MB = 1024 * 1024;

// Règles par type de fichier. La clé est aussi le nom du champ du formulaire.
export const MEDIA_TYPES = {
  video: {
    label: 'MP4',
    extension: 'mp4',
    mimeTypes: ['video/mp4'],
    maxSizeMb: 500,
    // Un MP4 contient la « boîte » ftyp : les octets 4 à 7 valent "ftyp".
    hasValidSignature: (bytes) => bytes.toString('latin1', 4, 8) === 'ftyp',
  },
  pdf: {
    label: 'PDF',
    extension: 'pdf',
    mimeTypes: ['application/pdf'],
    maxSizeMb: 20,
    // Un PDF commence toujours par "%PDF-".
    hasValidSignature: (bytes) => bytes.toString('latin1', 0, 5) === '%PDF-',
  },
};

// Middleware Multer pour un type ('video' ou 'pdf') : un seul fichier, dans le champ du même nom.
function multerFor(kind) {
  const type = MEDIA_TYPES[kind];

  const storage = multer.diskStorage({
    // Dossier privé : MEDIA_DIR/videos ou MEDIA_DIR/pdfs (créés au démarrage).
    destination: path.join(env.mediaDir, MEDIA_FOLDERS[kind]),
    // Nom généré par le serveur, JAMAIS le nom d'origine (il pourrait contenir "../" ou des caractères
    // spéciaux). req.params.id est l'identifiant d'une leçon existante (vérifié avant Multer).
    filename: (req, file, cb) => cb(null, `${req.params.id}-${Date.now()}.${type.extension}`),
  });

  return multer({
    storage,
    limits: { fileSize: type.maxSizeMb * MB, files: 1 },
    fileFilter: (req, file, cb) => {
      if (type.mimeTypes.includes(file.mimetype)) {
        cb(null, true); // accepté
      } else {
        cb(new ApiError(400, `Type de fichier refusé : un fichier ${type.label} est attendu`, {
          [kind]: `Type reçu : ${file.mimetype}`,
        }));
      }
    },
  }).single(kind);
}

// Après l'écriture : vérifie qu'un fichier a bien été reçu et que ses premiers octets
// correspondent au type attendu. Sinon le fichier est supprimé.
function checkSignature(kind) {
  const type = MEDIA_TYPES[kind];

  return async (req, res, next) => {
    try {
      if (!req.file) {
        throw new ApiError(400, `Aucun fichier reçu : envoyez-le dans le champ « ${kind} » (multipart/form-data)`);
      }

      // Lecture des 8 premiers octets seulement (inutile de charger 500 Mo en mémoire).
      const bytes = Buffer.alloc(8);
      const handle = await fs.open(req.file.path, 'r');
      try {
        await handle.read(bytes, 0, 8, 0);
      } finally {
        await handle.close();
      }

      if (!type.hasValidSignature(bytes)) {
        await fs.unlink(req.file.path);
        throw new ApiError(400, `Le contenu du fichier n'est pas un ${type.label} valide`);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Chaînes de middlewares prêtes à l'emploi (Express accepte un tableau de middlewares).
export const uploadVideo = [multerFor('video'), checkSignature('video')];
export const uploadPdf = [multerFor('pdf'), checkSignature('pdf')];
