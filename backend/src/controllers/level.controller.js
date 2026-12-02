// Contrôleurs des niveaux : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as levelService from '../services/level.service.js';

// GET /api/levels
export const list = asyncHandler(async (req, res) => {
  const levels = await levelService.listLevels();
  res.json(levels);
});

// GET /api/levels/:id
export const getOne = asyncHandler(async (req, res) => {
  const level = await levelService.getLevel(req.params.id);
  res.json(level);
});

// PUT /api/levels/:id
export const update = asyncHandler(async (req, res) => {
  const level = await levelService.updateLevel(req.params.id, req.body); // corps validé par zod
  res.json(level);
});
