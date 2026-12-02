// Middleware de validation : vérifie req.body avec un schéma zod.
// Utilisation : router.post('/login', validate(loginSchema), controller.login);
import { ApiError } from '../utils/ApiError.js';

export function validate(schema) {
  return (req, res, next) => {
    // safeParse ne lève pas d'exception : il renvoie { success, data } ou { success, error }.
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      // On construit un objet { champ: message } (premier message trouvé pour chaque champ).
      const details = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.') || 'body';
        if (!details[field]) details[field] = issue.message;
      }
      return next(new ApiError(400, 'Données invalides', details));
    }

    // On remplace le corps par la donnée nettoyée (trim, minuscules, champs inconnus retirés).
    req.body = result.data;
    next();
  };
}
