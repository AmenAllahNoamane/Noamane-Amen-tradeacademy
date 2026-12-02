// Contrôleurs des leçons : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as lessonService from '../services/lesson.service.js';

// GET /api/lessons/:id
export const getOne = asyncHandler(async (req, res) => {
  const lesson = await lessonService.getLesson(req.user, req.params.id);
  res.json(lesson);
});

// POST /api/modules/:moduleId/lessons
export const create = asyncHandler(async (req, res) => {
  const lesson = await lessonService.createLesson(req.params.moduleId, req.body);
  res.status(201).json(lesson);
});

// PUT /api/modules/:moduleId/lessons/order
export const reorder = asyncHandler(async (req, res) => {
  const lessons = await lessonService.reorderLessons(req.params.moduleId, req.body.lessonIds);
  res.json(lessons);
});

// PUT /api/lessons/:id
export const update = asyncHandler(async (req, res) => {
  const lesson = await lessonService.updateLesson(req.params.id, req.body);
  res.json(lesson);
});

// DELETE /api/lessons/:id
export const remove = asyncHandler(async (req, res) => {
  await lessonService.deleteLesson(req.params.id);
  res.status(204).end();
});
