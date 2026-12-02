// Contrôleurs des formations : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as courseService from '../services/course.service.js';

// GET /api/courses — req.user est absent pour un visiteur (optionalAuth).
export const list = asyncHandler(async (req, res) => {
  const courses = await courseService.listCourses(req.user, req.validatedQuery);
  res.json(courses);
});

// GET /api/courses/:id
export const getOne = asyncHandler(async (req, res) => {
  const course = await courseService.getCourse(req.user, req.params.id);
  res.json(course);
});

// POST /api/courses
export const create = asyncHandler(async (req, res) => {
  const course = await courseService.createCourse(req.body);
  res.status(201).json(course); // 201 Created
});

// PUT /api/courses/:id
export const update = asyncHandler(async (req, res) => {
  const course = await courseService.updateCourse(req.params.id, req.body);
  res.json(course);
});

// DELETE /api/courses/:id
export const remove = asyncHandler(async (req, res) => {
  await courseService.deleteCourse(req.params.id);
  res.status(204).end(); // 204 No Content : succès, pas de corps
});
