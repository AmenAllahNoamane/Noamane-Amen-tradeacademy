// Routes de lecture des fichiers, montées sur /api/media.
// Pas d'en-tête Authorization ici : la balise <video> (ou l'onglet PDF) ne l'envoie pas.
// C'est le jeton de média passé dans l'URL (?token=...) qui fait foi ; le service revérifie
// aussi le compte et les droits d'accès à chaque requête.
import { Router } from 'express';
import * as controller from '../controllers/media.controller.js';

const router = Router();

/**
 * @openapi
 * /media/{lessonId}/stream:
 *   get:
 *     tags: [Media]
 *     summary: Lire la vidéo d'une leçon (streaming)
 *     description: >
 *       Utilisée directement comme `src` de la balise <video>. Le jeton de média (obtenu via
 *       GET /lessons/{id}/media-token, valable 5 minutes, limité à cette leçon) est vérifié, puis le compte
 *       (actif, non supprimé) et les droits d'accès (formation publiée, inscription non expirée, niveau).
 *       Sans en-tête Range : 200 et tout le fichier. Avec `Range: bytes=début-fin` : 206 Partial Content
 *       et seulement la plage demandée (le navigateur peut ainsi démarrer vite et se déplacer dans la vidéo).
 *       Plage invalide : 416.
 *     security: []
 *     parameters:
 *       - in: path
 *         name: lessonId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *       - in: query
 *         name: token
 *         required: true
 *         schema: { type: string }
 *         description: Jeton de média de la leçon
 *       - in: header
 *         name: Range
 *         required: false
 *         schema: { type: string }
 *         example: bytes=0-1048575
 *         description: Plage d'octets demandée (envoyée automatiquement par le lecteur vidéo)
 *     responses:
 *       200:
 *         description: Vidéo complète (pas d'en-tête Range)
 *         headers:
 *           Accept-Ranges: { schema: { type: string, example: bytes } }
 *           Content-Length: { schema: { type: integer }, description: Taille du fichier en octets }
 *         content:
 *           video/mp4:
 *             schema: { type: string, format: binary }
 *       206:
 *         description: Partie de la vidéo (Partial Content)
 *         headers:
 *           Content-Range: { schema: { type: string, example: 'bytes 0-1048575/52428800' } }
 *           Accept-Ranges: { schema: { type: string, example: bytes } }
 *           Content-Length: { schema: { type: integer }, description: Taille de la plage envoyée }
 *         content:
 *           video/mp4:
 *             schema: { type: string, format: binary }
 *       401:
 *         description: Jeton absent, invalide, expiré ou qui n'est pas un jeton de média ; compte désactivé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Jeton de média invalide ou expiré' }
 *       403:
 *         description: Jeton émis pour une autre leçon, ou contenu verrouillé (LEVEL_LOCKED / ENROLLMENT_EXPIRED)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Ce jeton ne donne pas accès à cette leçon' }
 *       404:
 *         description: Leçon introuvable, formation non publiée, ou leçon sans vidéo
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Aucun fichier vidéo pour cette leçon' }
 *       416:
 *         description: Plage demandée invalide ou hors du fichier
 *         headers:
 *           Content-Range:
 *             schema: { type: string }
 *             description: Taille réelle du fichier, au format « bytes *&#47;taille »
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Plage demandée invalide' }
 */
router.get('/:lessonId/stream', controller.streamVideo);

/**
 * @openapi
 * /media/{lessonId}/pdf:
 *   get:
 *     tags: [Media]
 *     summary: Consulter le support PDF d'une leçon
 *     description: >
 *       Mêmes vérifications que la vidéo (jeton de média, compte, droits d'accès).
 *       Le PDF est envoyé avec `Content-Disposition: inline` : affiché dans le navigateur,
 *       qui propose aussi de le télécharger.
 *     security: []
 *     parameters:
 *       - in: path
 *         name: lessonId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la leçon
 *       - in: query
 *         name: token
 *         required: true
 *         schema: { type: string }
 *         description: Jeton de média de la leçon
 *     responses:
 *       200:
 *         description: Le fichier PDF
 *         headers:
 *           Content-Disposition: { schema: { type: string, example: 'inline; filename="lecon-665f1c2e9b1d4a0012345801.pdf"' } }
 *         content:
 *           application/pdf:
 *             schema: { type: string, format: binary }
 *       401:
 *         description: Jeton absent, invalide ou expiré ; compte désactivé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Jeton de média requis' }
 *       403:
 *         description: Jeton émis pour une autre leçon, ou contenu verrouillé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Contenu verrouillé', code: 'ENROLLMENT_EXPIRED' }
 *       404:
 *         description: Leçon introuvable, formation non publiée, ou leçon sans PDF
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Aucun fichier PDF pour cette leçon' }
 */
router.get('/:lessonId/pdf', controller.sendPdf);

export default router;
