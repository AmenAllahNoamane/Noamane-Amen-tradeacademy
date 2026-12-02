// Contrôleurs des modules : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as moduleService from '../services/module.service.js';

// GET /api/courses/:courseId/modules — req.user est absent pour un visiteur (optionalAuth).
export const listByCourse = asyncHandler(async (req, res) => {
  const result = await moduleService.listModules(req.user, req.params.courseId);
  res.json(result);
});

// POST /api/courses/:courseId/modules
export const create = asyncHandler(async (req, res) => {
  const mod = await moduleService.createModule(req.user, req.params.courseId, req.body);
  res.status(201).json(mod);
});

// PUT /api/courses/:courseId/modules/order
export const reorder = asyncHandler(async (req, res) => {
  const modules = await moduleService.reorderModules(req.user, req.params.courseId, req.body.moduleIds);
  res.json(modules);
});

// PUT /api/modules/:id
export const update = asyncHandler(async (req, res) => {
  const mod = await moduleService.updateModule(req.params.id, req.body);
  res.json(mod);
});

// DELETE /api/modules/:id
export const remove = asyncHandler(async (req, res) => {
  await moduleService.deleteModule(req.params.id);
  res.status(204).end();
});
