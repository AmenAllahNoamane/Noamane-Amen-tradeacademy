// Contrôleur des statistiques : appelle le service et envoie la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as statsService from '../services/stats.service.js';

// GET /api/stats (ADMIN)
export const getStats = asyncHandler(async (req, res) => {
  const stats = await statsService.getDashboardStats();
  res.json(stats);
});
