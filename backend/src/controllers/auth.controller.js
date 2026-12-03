// Contrôleurs d'authentification : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body; // déjà validé par validate(loginSchema)
  const result = await authService.login(email, password);
  res.json(result);
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  const result = await authService.getMe(req.user); // req.user fourni par requireAuth
  res.json(result);
});

// PATCH /api/auth/me
export const updateMe = asyncHandler(async (req, res) => {
  const result = await authService.updateMe(req.user, req.body); // corps nettoyé par validate(updateMeSchema)
  res.json(result);
});

// POST /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user, currentPassword, newPassword);
  res.json({ message: 'Mot de passe modifié' });
});
