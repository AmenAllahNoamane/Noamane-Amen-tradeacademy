// Dernière route : aucune route précédente n'a répondu → 404 au format JSON.
export function notFound(req, res) {
  res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
}
