/**
 * Renvoie une COPIE de la liste où l'élément à la position `index` est déplacé d'un cran
 * vers le haut (delta = -1) ou vers le bas (delta = +1), en l'échangeant avec son voisin.
 * Si le déplacement sort de la liste (premier élément vers le haut…), la copie est inchangée.
 *
 * Sert à réordonner modules et leçons avec les boutons « monter / descendre » :
 *   moveItem(['a', 'b', 'c'], 2, -1) → ['a', 'c', 'b']
 * La liste d'identifiants obtenue est ensuite envoyée à l'API (PUT …/order).
 */
export function moveItem<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const copy = [...list];
  const target = index + delta;
  if (index < 0 || index >= copy.length || target < 0 || target >= copy.length) {
    return copy;
  }
  [copy[index], copy[target]] = [copy[target], copy[index]]; // échange par décomposition
  return copy;
}
