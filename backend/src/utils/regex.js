// Échappe les caractères spéciaux d'une expression régulière :
// la recherche "C++" doit chercher le texte "C++", pas interpréter "+".
// Utilisé par les recherches texte (formations, apprenants, demandes de contact).
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
