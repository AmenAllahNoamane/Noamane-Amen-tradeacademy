// Middleware de validation : vérifie req.body (ou req.query) avec un schéma zod.
// Utilisation : router.post('/login', validate(loginSchema), controller.login);
//               router.get('/', validate(courseQuerySchema, 'query'), controller.list);
import { ApiError } from '../utils/ApiError.js';

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    // safeParse ne lève pas d'exception : il renvoie { success, data } ou { success, error }.
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      // On construit un objet { champ: message } (premier message trouvé pour chaque champ).
      const details = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.') || source;
        if (!details[field]) details[field] = issue.message;
      }
      return next(new ApiError(400, 'Données invalides', details));
    }

    if (source === 'query') {
      // En Express 5, req.query est en lecture seule : on range la version nettoyée à part.
      req.validatedQuery = result.data;
    } else {
      // On remplace le corps par la donnée nettoyée (trim, minuscules, champs inconnus retirés).
      req.body = result.data;
    }
    next();
  };
}
