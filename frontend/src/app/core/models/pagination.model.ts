// Réponse paginée des listes d'administration (GET /users, GET /contact-requests).
export interface Paginated<T> {
  items: T[];
  /** Nombre total d'éléments correspondant aux filtres (toutes pages confondues). */
  total: number;
  page: number;
  limit: number;
}
