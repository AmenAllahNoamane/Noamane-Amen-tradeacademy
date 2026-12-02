// Routes d'authentification, montées sur /api/auth.
import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { loginLimiter } from '../middlewares/rateLimit.js';
import { loginSchema, changePasswordSchema } from '../validators/auth.schemas.js';

const router = Router();

// Ordre des middlewares : limitation → validation du corps → contrôleur.
router.post('/login', loginLimiter, validate(loginSchema), controller.login);

// Accessibles même avec un mot de passe temporaire (sinon l'utilisateur serait bloqué).
router.get('/me', requireAuth({ allowMustChangePassword: true }), controller.me);

router.post(
  '/change-password',
  requireAuth({ allowMustChangePassword: true }),
  validate(changePasswordSchema),
  controller.changePassword,
);

export default router;
