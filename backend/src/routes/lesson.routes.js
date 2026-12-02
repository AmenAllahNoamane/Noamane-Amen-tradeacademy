// Routes des leçons, montées sur /api/lessons.
// Lecture : utilisateur connecté (accès vérifié par le service). Écriture : administrateur uniquement.
// La création et l'ordre se font depuis le module : voir module.routes.js (/modules/:moduleId/lessons).
import { Router } from 'express';
import * as controller from '../controllers/lesson.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { lessonUpdateSchema } from '../validators/lesson.schemas.js';
import * as mediaController from '../controllers/media.controller.js';
import { uploadVideo, uploadPdf } from '../middlewares/upload.js';
import * as progressController from '../controllers/progress.controller.js';

const router = Router();

/**
 * @openapi
 * /lessons/{id}:
 *   get:
 *     tags: [Lessons]
 *     summary: Détail d'une leçon (lecteur)
 *     description: >
 *       Utilisateur connecté. Administrateur : tous les champs, y compris les chemins des fichiers.
 *       Apprenant : la formation doit être publiée (sinon 404), l'inscription non expirée
 *       (sinon 403 `ENROLLMENT_EXPIRED`) et le niveau acquis suffisant (sinon 403 `LEVEL_LOCKED`).
 *       Renvoie hasVideo / hasPdf (jamais les chemins), le module, la formation, les leçons précédente
 *       et suivante (dans toute la formation, d'un module à l'autre) et `completed`.
 *       La consultation est enregistrée (Progress.lastViewedAt et dernière leçon vue de l'apprenant).
 *       Pour lire la vidéo ou le PDF : GET /lessons/{id}/media-token.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: La leçon
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/ContentLocked' }
 *       404:
 *         description: Leçon introuvable, ou formation non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.get('/:id', requireAuth(), controller.getOne);

/**
 * @openapi
 * /lessons/{id}/media-token:
 *   get:
 *     tags: [Media]
 *     summary: Obtenir un jeton de lecture des fichiers d'une leçon
 *     description: >
 *       Utilisateur connecté, mêmes vérifications que GET /lessons/{id} (formation publiée, inscription
 *       non expirée, niveau suffisant). Renvoie un jeton signé valable 5 minutes et limité à cette leçon,
 *       ainsi que les URL relatives prêtes à l'emploi (`videoUrl` pour la balise <video>, `pdfUrl`),
 *       ou null si la leçon n'a pas ce fichier. Ce jeton n'ouvre aucune autre route de l'API.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: Jeton de média et URL de lecture
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/MediaToken' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/ContentLocked' }
 *       404:
 *         description: Leçon introuvable, ou formation non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.get('/:id/media-token', requireAuth(), mediaController.createToken);

// ---------------------------------------------------------------------------
// Progression de l'apprenant sur la leçon
// ---------------------------------------------------------------------------

/**
 * @openapi
 * /lessons/{id}/complete:
 *   post:
 *     tags: [Progress]
 *     summary: Marquer une leçon comme terminée
 *     description: >
 *       Réservé à un apprenant, avec les mêmes vérifications d'accès que GET /lessons/{id}
 *       (formation publiée, inscription non expirée, niveau suffisant).
 *       Enregistre completed = true et la date (completedAt). Peut être rappelé sans effet de bord.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: Ligne de progression à jour
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Progress' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: >
 *           Rôle apprenant requis, contenu verrouillé (code LEVEL_LOCKED / ENROLLMENT_EXPIRED)
 *           ou mot de passe temporaire à changer (code MUST_CHANGE_PASSWORD)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             examples:
 *               niveau: { summary: 'Niveau insuffisant', value: { message: 'Contenu verrouillé', code: 'LEVEL_LOCKED' } }
 *               role: { summary: 'Rôle apprenant requis', value: { message: 'Accès refusé' } }
 *               motDePasse: { summary: 'Mot de passe temporaire', value: { message: 'Vous devez changer votre mot de passe', code: 'MUST_CHANGE_PASSWORD' } }
 *       404:
 *         description: Leçon introuvable, ou formation non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.post('/:id/complete', requireAuth(), requireRole('STUDENT'), progressController.complete);

/**
 * @openapi
 * /lessons/{id}/complete:
 *   delete:
 *     tags: [Progress]
 *     summary: Annuler « leçon terminée »
 *     description: >
 *       Réservé à un apprenant, avec les mêmes vérifications d'accès que GET /lessons/{id}
 *       (formation publiée, inscription non expirée, niveau suffisant).
 *       Remet completed à false et completedAt à null.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: Ligne de progression à jour
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Progress' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: >
 *           Rôle apprenant requis, contenu verrouillé (code LEVEL_LOCKED / ENROLLMENT_EXPIRED)
 *           ou mot de passe temporaire à changer (code MUST_CHANGE_PASSWORD)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             examples:
 *               niveau: { summary: 'Niveau insuffisant', value: { message: 'Contenu verrouillé', code: 'LEVEL_LOCKED' } }
 *               role: { summary: 'Rôle apprenant requis', value: { message: 'Accès refusé' } }
 *               motDePasse: { summary: 'Mot de passe temporaire', value: { message: 'Vous devez changer votre mot de passe', code: 'MUST_CHANGE_PASSWORD' } }
 *       404:
 *         description: Leçon introuvable, ou formation non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.delete('/:id/complete', requireAuth(), requireRole('STUDENT'), progressController.uncomplete);

/**
 * @openapi
 * /lessons/{id}:
 *   put:
 *     tags: [Lessons]
 *     summary: Modifier une leçon
 *     description: >
 *       Réservé à l'administrateur. Mise à jour partielle du titre, de la description et de la durée.
 *       L'ordre se change avec PUT /modules/{moduleId}/lessons/order ; les fichiers avec les routes
 *       /lessons/{id}/video et /lessons/{id}/pdf.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LessonInput' }
 *           example: { durationSeconds: 615 }
 *     responses:
 *       200:
 *         description: Leçon modifiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { durationSeconds: 'La durée ne peut pas être négative' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.put('/:id', requireAuth(), requireRole('ADMIN'), validate(lessonUpdateSchema), controller.update);

/**
 * @openapi
 * /lessons/{id}:
 *   delete:
 *     tags: [Lessons]
 *     summary: Supprimer une leçon
 *     description: >
 *       Réservé à l'administrateur. Supprime la leçon, ses fichiers vidéo et PDF sur le disque,
 *       les lignes de progression des apprenants qui la concernent, et efface la « dernière leçon vue »
 *       des apprenants qui pointaient vers elle.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       204:
 *         description: Leçon supprimée (aucun contenu renvoyé)
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 */
router.delete('/:id', requireAuth(), requireRole('ADMIN'), controller.remove);

// ---------------------------------------------------------------------------
// Fichiers de la leçon (import Multer, administrateur)
// ---------------------------------------------------------------------------

/**
 * @openapi
 * /lessons/{id}/video:
 *   post:
 *     tags: [Media]
 *     summary: Importer ou remplacer la vidéo d'une leçon
 *     description: >
 *       Réservé à l'administrateur. Envoi en multipart/form-data, un seul fichier dans le champ `video`.
 *       MP4 uniquement, 500 Mo maximum. Le type MIME déclaré (video/mp4) puis les premiers octets réels
 *       du fichier sont vérifiés côté serveur (boîte 'ftyp') ; un fichier invalide est supprimé.
 *       Le fichier est stocké dans le dossier privé des médias sous un nom généré par le serveur
 *       (jamais le nom d'origine) ; l'ancien fichier éventuel est supprimé.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [video]
 *             properties:
 *               video:
 *                 type: string
 *                 format: binary
 *                 description: Fichier MP4 (500 Mo maximum)
 *     responses:
 *       200:
 *         description: Fichier enregistré ; la leçon à jour (videoPath renseigné)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Aucun fichier, champ inattendu, type MIME refusé ou contenu qui n'est pas un MP4
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: "Le contenu du fichier n'est pas un MP4 valide" }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 *       413:
 *         description: Fichier trop volumineux
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Fichier trop volumineux : 500 Mo maximum' }
 */
router.post(
  '/:id/video',
  requireAuth(),
  requireRole('ADMIN'),
  mediaController.checkLessonExists,
  uploadVideo,
  mediaController.uploadVideo,
);

/**
 * @openapi
 * /lessons/{id}/video:
 *   delete:
 *     tags: [Media]
 *     summary: Retirer la vidéo d'une leçon
 *     description: Réservé à l'administrateur. Supprime le fichier du disque et remet videoPath à null.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: Fichier retiré ; la leçon à jour
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable, ou leçon sans fichier MP4
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Aucun fichier vidéo pour cette leçon' }
 */
router.delete('/:id/video', requireAuth(), requireRole('ADMIN'), mediaController.removeVideo);

/**
 * @openapi
 * /lessons/{id}/pdf:
 *   post:
 *     tags: [Media]
 *     summary: Importer ou remplacer le support PDF d'une leçon
 *     description: >
 *       Réservé à l'administrateur. Envoi en multipart/form-data, un seul fichier dans le champ `pdf`.
 *       PDF uniquement, 20 Mo maximum. Le type MIME déclaré (application/pdf) puis les premiers octets réels
 *       du fichier sont vérifiés côté serveur ('%PDF-') ; un fichier invalide est supprimé.
 *       Le fichier est stocké dans le dossier privé des médias sous un nom généré par le serveur
 *       (jamais le nom d'origine) ; l'ancien fichier éventuel est supprimé.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [pdf]
 *             properties:
 *               pdf:
 *                 type: string
 *                 format: binary
 *                 description: Fichier PDF (20 Mo maximum)
 *     responses:
 *       200:
 *         description: Fichier enregistré ; la leçon à jour (pdfPath renseigné)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Aucun fichier, champ inattendu, type MIME refusé ou contenu qui n'est pas un PDF
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: "Le contenu du fichier n'est pas un PDF valide" }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Leçon introuvable' }
 *       413:
 *         description: Fichier trop volumineux
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Fichier trop volumineux : 20 Mo maximum' }
 */
router.post(
  '/:id/pdf',
  requireAuth(),
  requireRole('ADMIN'),
  mediaController.checkLessonExists,
  uploadPdf,
  mediaController.uploadPdf,
);

/**
 * @openapi
 * /lessons/{id}/pdf:
 *   delete:
 *     tags: [Media]
 *     summary: Retirer le support PDF d'une leçon
 *     description: Réservé à l'administrateur. Supprime le fichier du disque et remet pdfPath à null.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *     responses:
 *       200:
 *         description: Fichier retiré ; la leçon à jour
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Lesson' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Leçon introuvable, ou leçon sans fichier PDF
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Aucun fichier PDF pour cette leçon' }
 */
router.delete('/:id/pdf', requireAuth(), requireRole('ADMIN'), mediaController.removePdf);

export default router;
