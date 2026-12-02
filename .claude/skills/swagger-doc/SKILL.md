---
name: swagger-doc
description: Modèle obligatoire pour documenter chaque endpoint de l'API TradeAcademy avec OpenAPI (swagger-jsdoc). À appliquer à chaque route créée ou modifiée dans backend/src/routes.
---

# Documentation Swagger — règle : aucun endpoint sans bloc @openapi complet

Exigence du prof : **description, paramètres, corps de requête, codes de réponse** pour chaque endpoint, visible sur `http://localhost:5000/swagger`.

## Config (`backend/src/docs/swagger.js`)
- `openapi: 3.0.3`, `info` (titre « TradeAcademy API », version, description), `servers: [{ url: '/api' }]`.
- `components.securitySchemes.bearerAuth` (`http`, `bearer`, `JWT`).
- `components.schemas` : un schéma par modèle (`Level`, `User`, `Course`, `Module`, `Lesson`, `Enrollment`, `Progress`, `ContactRequest`) + `Error` + `*Input` pour les corps.
- `tags` : Auth, Levels, Courses, Modules, Lessons, Media, Progress, Users, Enrollments, ContactRequests, Stats.
- Monté avec `app.use('/swagger', swaggerUi.serve, swaggerUi.setup(spec))`.

## Modèle à copier au-dessus de chaque route
```js
/**
 * @openapi
 * /courses/{id}:
 *   put:
 *     tags: [Courses]
 *     summary: Modifier une formation
 *     description: Réservé à l'administrateur. Met à jour le titre, la description, le niveau ou la publication.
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
 *     responses:
 *       200: { description: Formation modifiée, content: { application/json: { schema: { $ref: '#/components/schemas/Course' } } } }
 *       400: { description: Données invalides, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { description: Non authentifié }
 *       403: { description: Rôle administrateur requis }
 *       404: { description: Formation introuvable }
 */
router.put('/:id', auth, requireRole('ADMIN'), validate(courseSchema), controller.update);
```

## Checklist par endpoint
- [ ] `tags`, `summary`, `description` en français
- [ ] `security` si protégé
- [ ] tous les `parameters` (path, query avec filtres/pagination)
- [ ] `requestBody` avec `$ref` vers un schéma `*Input` (multipart/form-data pour les uploads)
- [ ] toutes les réponses possibles (200/201/204, 400, 401, 403, 404, 409, 422) avec exemples quand utile

En fin de backend : capture d'écran de Swagger UI → `docs/swagger.png`, référencée dans le README.
