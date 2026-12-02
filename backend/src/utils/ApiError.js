// Erreur "métier" portant un code HTTP, levée volontairement dans les services/contrôleurs.
// Exemple : throw new ApiError(404, 'Formation introuvable');
export class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details; // informations complémentaires facultatives (ex. erreurs par champ)
  }
}
