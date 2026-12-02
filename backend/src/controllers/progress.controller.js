// Contrôleurs de la progression : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as progressService from '../services/progress.service.js';

// GET /api/progress
export const getMine = asyncHandler(async (req, res) => {
  const progress = await progressService.getMyProgress(req.user);
  res.json(progress);
});

// POST /api/lessons/:id/complete
export const complete = asyncHandler(async (req, res) => {
  const progress = await progressService.markCompleted(req.user, req.params.id);
  res.json(progress);
});

// DELETE /api/lessons/:id/complete
export const uncomplete = asyncHandler(async (req, res) => {
  const progress = await progressService.unmarkCompleted(req.user, req.params.id);
  res.json(progress);
});
