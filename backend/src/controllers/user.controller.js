// Contrôleurs des apprenants (ADMIN) : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as userService from '../services/user.service.js';

// GET /api/users
export const list = asyncHandler(async (req, res) => {
  const result = await userService.listStudents(req.validatedQuery);
  res.json(result);
});

// GET /api/users/check-email?email=...&excludeId=...
export const checkEmail = asyncHandler(async (req, res) => {
  const { email, excludeId } = req.validatedQuery;
  const available = await userService.isEmailAvailable(email, excludeId);
  res.json({ available });
});

// GET /api/users/:id
export const getOne = asyncHandler(async (req, res) => {
  const student = await userService.getStudent(req.params.id);
  res.json(student);
});

// POST /api/users
export const create = asyncHandler(async (req, res) => {
  const result = await userService.createStudent(req.body);
  res.status(201).json(result); // { user, enrollment, temporaryPassword }
});

// PUT /api/users/:id
export const update = asyncHandler(async (req, res) => {
  const student = await userService.updateStudent(req.params.id, req.body);
  res.json(student);
});

// DELETE /api/users/:id
export const remove = asyncHandler(async (req, res) => {
  await userService.deleteStudent(req.params.id);
  res.status(204).end(); // 204 No Content : succès, pas de corps
});

// POST /api/users/:id/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const result = await userService.resetPassword(req.params.id);
  res.json(result); // { temporaryPassword }
});
