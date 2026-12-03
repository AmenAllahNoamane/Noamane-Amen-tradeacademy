// Données de marché FICTIVES qui servent à dessiner la scène 3D (courbe de prix et chandeliers).
// Générateur pseudo-aléatoire « à graine » : la même graine donne toujours la même courbe,
// la scène est donc identique à chaque visite (et facile à déboguer).

/** Générateur pseudo-aléatoire mulberry32 : renvoie une fonction qui donne un nombre entre 0 et 1. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Une bougie : ouverture, plus haut, plus bas, clôture. */
export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
}

/**
 * Marche aléatoire avec une légère tendance haussière (symbole de la progression de l'apprenant).
 * Renvoie `count` bougies ; la clôture d'une bougie est l'ouverture de la suivante.
 */
export function generateCandles(count: number, seed: number, drift = 0.06): Candle[] {
  const random = seededRandom(seed);
  const candles: Candle[] = [];
  let price = 0;
  for (let i = 0; i < count; i++) {
    const open = price;
    // Variation entre -1 et +1, plus la tendance, plus une vague lente pour un dessin plus « vivant ».
    const close = open + (random() * 2 - 1) * 0.9 + drift + Math.sin(i * 0.12) * 0.12;
    const high = Math.max(open, close) + random() * 0.45;
    const low = Math.min(open, close) - random() * 0.45;
    candles.push({ open, high, low, close });
    price = close;
  }
  return candles;
}
