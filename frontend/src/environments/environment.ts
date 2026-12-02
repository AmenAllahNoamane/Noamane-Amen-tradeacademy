// Configuration de production (build `ng build`, image Docker).
// apiUrl est relatif : Nginx renvoie /api vers le backend, donc même origine que le site.
export const environment = {
  production: true,
  apiUrl: '/api',
};
