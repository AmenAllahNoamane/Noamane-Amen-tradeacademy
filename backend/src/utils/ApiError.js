// Erreur "métier" portant un code HTTP, levée volontairement dans les services/contrôleurs.
// Exemple : throw new ApiError(404, 'Formation introuvable');
// Le 4e paramètre `code` est un identifiant stable lisible par le frontend
// (ex. 'MUST_CHANGE_PASSWORD'), contrairement au message qui peut changer.
export class ApiError extends Error {
  constructor(statusCode, message, details = undefined, code = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details; // informations complémentaires facultatives (ex. erreurs par champ)
    this.code = code; // code d'erreur facultatif destiné au frontend
  }
}
