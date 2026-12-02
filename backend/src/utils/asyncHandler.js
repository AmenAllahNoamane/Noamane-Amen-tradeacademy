// Enveloppe un contrôleur async : toute promesse rejetée est transmise à next(err),
// donc au middleware errorHandler. (Express 5 le fait déjà nativement, mais
// l'enveloppe rend le comportement explicite et indépendant de la version.)
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
