// Routes des formations, montées sur /api/courses.
// Lecture : authentification facultative (catalogue public). Écriture : administrateur uniquement.
import { Router } from 'express';
import * as controller from '../controllers/course.controller.js';
import { requireAuth, requireRole, optionalAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { courseCreateSchema, courseUpdateSchema, courseQuerySchema } from '../validators/course.schemas.js';
// Les modules d'une formation sont imbriqués sous /api/courses/:courseId/modules.
import * as moduleController from '../controllers/module.controller.js';
import { moduleCreateSchema, moduleReorderSchema } from '../validators/module.schemas.js';

const router = Router();

/**
 * @openapi
 * /courses:
 *   get:
 *     tags: [Courses]
 *     summary: Lister les formations
 *     description: >
 *       Authentification facultative (un jeton absent ou invalide n'est pas une erreur).
 *       Visiteur anonyme : formations publiées uniquement (page « Formations et tarifs »).
 *       Apprenant : formations publiées + champ `isLocked` (true si le niveau de la formation dépasse
 *       son niveau acquis, ou si son inscription a expiré).
 *       Administrateur : toutes les formations ; le filtre `published` ne s'applique qu'à lui.
 *       Résultat trié par numéro de niveau puis par titre.
 *     security: [{}, { bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: level
 *         required: false
 *         schema: { type: integer, enum: [1, 2, 3] }
 *         description: Ne garder que les formations de ce niveau
 *       - in: query
 *         name: published
 *         required: false
 *         schema: { type: boolean }
 *         description: (Administrateur) true = publiées, false = masquées
 *       - in: query
 *         name: search
 *         required: false
 *         schema: { type: string, maxLength: 100 }
 *         description: Texte recherché dans le titre (insensible à la casse)
 *     responses:
 *       200:
 *         description: Liste des formations visibles par l'utilisateur
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Course' }
 *       400:
 *         description: Filtre invalide
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { level: 'Le niveau doit valoir 1, 2 ou 3' } }
 */
router.get('/', optionalAuth, validate(courseQuerySchema, 'query'), controller.list);

/**
 * @openapi
 * /courses/{id}:
 *   get:
 *     tags: [Courses]
 *     summary: Détail d'une formation
 *     description: >
 *       Authentification facultative. Renvoie la formation, son niveau et son nombre de modules (`moduleCount`).
 *       Une formation non publiée répond 404 sauf pour l'administrateur.
 *       Pour un apprenant, `isLocked` indique si son niveau acquis (inscription non expirée) lui donne accès.
 *     security: [{}, { bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la formation
 *     responses:
 *       200:
 *         description: La formation demandée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Course' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       404:
 *         description: Formation introuvable ou non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Formation introuvable' }
 */
router.get('/:id', optionalAuth, controller.getOne);

/**
 * @openapi
 * /courses:
 *   post:
 *     tags: [Courses]
 *     summary: Créer une formation
 *     description: >
 *       Réservé à l'administrateur. Le niveau est envoyé par son numéro (1, 2 ou 3).
 *       Une formation est masquée par défaut (`isPublished: false`).
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CourseInput' }
 *     responses:
 *       201:
 *         description: Formation créée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Course' }
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { level: 'Le niveau doit valoir 1, 2 ou 3' } }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 */
router.post('/', requireAuth(), requireRole('ADMIN'), validate(courseCreateSchema), controller.create);

/**
 * @openapi
 * /courses/{id}:
 *   put:
 *     tags: [Courses]
 *     summary: Modifier une formation
 *     description: >
 *       Réservé à l'administrateur. Mise à jour partielle (titre, description, niveau, publication) :
 *       seuls les champs envoyés changent. Publier ou masquer = envoyer `{ "isPublished": true | false }`.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la formation
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CourseInput' }
 *           example: { isPublished: false }
 *     responses:
 *       200:
 *         description: Formation modifiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Course' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { title: 'Le titre est obligatoire' } }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Formation introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Formation introuvable' }
 */
router.put('/:id', requireAuth(), requireRole('ADMIN'), validate(courseUpdateSchema), controller.update);

/**
 * @openapi
 * /courses/{id}:
 *   delete:
 *     tags: [Courses]
 *     summary: Supprimer une formation
 *     description: >
 *       Réservé à l'administrateur. Refusé (409) si la formation contient des modules (règle F06) :
 *       il faut d'abord la masquer ou supprimer ses modules.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la formation
 *     responses:
 *       204:
 *         description: Formation supprimée (aucun contenu renvoyé)
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401:
 *         description: Jeton absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Authentification requise' }
 *       403:
 *         description: Rôle administrateur requis (ou mot de passe temporaire à changer)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Accès refusé' }
 *       404:
 *         description: Formation introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Formation introuvable' }
 *       409:
 *         description: La formation contient des modules
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Impossible de supprimer une formation qui contient des modules' }
 */
router.delete('/:id', requireAuth(), requireRole('ADMIN'), controller.remove);

// ---------------------------------------------------------------------------
// Modules d'une formation
// ---------------------------------------------------------------------------

/**
 * @openapi
 * /courses/{courseId}/modules:
 *   get:
 *     tags: [Modules]
 *     summary: Modules et leçons d'une formation
 *     description: >
 *       Authentification obligatoire : le sommaire (titres des modules et des leçons) fait partie
 *       du contenu protégé, avec les mêmes règles d'accès que GET /lessons/{id}.
 *       Une formation non publiée répond 404 sauf pour l'administrateur.
 *       Apprenant : inscription non expirée (sinon 403 `ENROLLMENT_EXPIRED`) et niveau acquis
 *       supérieur ou égal au niveau de la formation (sinon 403 `LEVEL_LOCKED`).
 *       L'administrateur a toujours accès à tout.
 *       Renvoie la formation et ses modules triés par ordre, chacun avec ses leçons triées
 *       (titre, durée, ordre, hasVideo, hasPdf). Les chemins des fichiers ne sont jamais envoyés
 *       à un non-administrateur. Pour un apprenant : `course.isLocked` et `completed` sur chaque leçon.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la formation
 *     responses:
 *       200:
 *         description: La formation et ses modules
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/CourseModules' }
 *       400:
 *         description: Identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Valeur invalide pour le champ « _id »' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/ContentLocked' }
 *       404:
 *         description: Formation introuvable ou non publiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Formation introuvable' }
 */
router.get('/:courseId/modules', requireAuth(), moduleController.listByCourse);

/**
 * @openapi
 * /courses/{courseId}/modules:
 *   post:
 *     tags: [Modules]
 *     summary: Ajouter un module à une formation
 *     description: >
 *       Réservé à l'administrateur. Sans `order`, le module est placé à la fin (dernier ordre + 1).
 *       Un ordre déjà utilisé dans la formation répond 409.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la formation
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ModuleInput' }
 *           example: { title: 'Les chandeliers japonais' }
 *     responses:
 *       201:
 *         description: Module créé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Module' }
 *       400:
 *         description: Données invalides ou identifiant mal formé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Données invalides', details: { title: 'Le titre est obligatoire' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Formation introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Formation introuvable' }
 *       409:
 *         description: Ordre déjà utilisé dans la formation
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Cet ordre est déjà utilisé dans la formation', details: { order: 'Cet ordre est déjà utilisé' } }
 */
router.post(
  '/:courseId/modules',
  requireAuth(),
  requireRole('ADMIN'),
  validate(moduleCreateSchema),
  moduleController.create,
);

/**
 * @openapi
 * /courses/{courseId}/modules/order:
 *   put:
 *     tags: [Modules]
 *     summary: Réordonner les modules d'une formation
 *     description: >
 *       Réservé à l'administrateur. `moduleIds` doit contenir exactement TOUS les modules de la formation,
 *       chacun une seule fois, dans le nouvel ordre (le premier reçoit l'ordre 1). Sinon 400.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema: { type: string }
 *         description: Identifiant MongoDB de la formation
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReorderInput' }
 *           example: { moduleIds: ['665f1c2e9b1d4a0012345702', '665f1c2e9b1d4a0012345701'] }
 *     responses:
 *       200:
 *         description: Modules de la formation dans leur nouvel ordre
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Module' }
 *       400:
 *         description: Liste invalide (identifiant manquant, en double ou étranger à la formation)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example:
 *               message: 'Données invalides'
 *               details: { moduleIds: 'La liste doit contenir exactement tous les éléments, chacun une seule fois' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/AdminOnly' }
 *       404:
 *         description: Formation introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { message: 'Formation introuvable' }
 */
router.put(
  '/:courseId/modules/order',
  requireAuth(),
  requireRole('ADMIN'),
  validate(moduleReorderSchema),
  moduleController.reorder,
);

export default router;
