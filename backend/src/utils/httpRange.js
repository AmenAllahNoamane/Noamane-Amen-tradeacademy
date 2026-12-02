// Lecture de l'en-tête HTTP « Range » envoyé par le lecteur vidéo du navigateur.
// Le navigateur ne télécharge pas toute la vidéo : il demande des morceaux (plages d'octets),
// par exemple pour démarrer vite ou pour sauter à la minute 12.
//
// Formes acceptées (une seule plage) :
//   bytes=0-1023   → octets 0 à 1023 inclus
//   bytes=1024-    → de l'octet 1024 jusqu'à la fin
//   bytes=-500     → les 500 derniers octets
//
// Renvoie { start, end } (bornes INCLUSES) ou null si la plage est invalide ou hors du fichier
// (le contrôleur répond alors 416 Range Not Satisfiable).
export function parseRange(header, fileSize) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, first, last] = match;
  if (first === '' && last === '') return null; // "bytes=-" n'a pas de sens

  let start;
  let end;
  if (first === '') {
    // Suffixe : les N derniers octets.
    const suffixLength = Number(last);
    if (suffixLength === 0) return null;
    start = Math.max(fileSize - suffixLength, 0);
    end = fileSize - 1;
  } else {
    start = Number(first);
    // Une fin au-delà du fichier est ramenée au dernier octet (autorisé par la norme HTTP).
    end = last === '' ? fileSize - 1 : Math.min(Number(last), fileSize - 1);
  }

  if (start >= fileSize || start > end) return null;
  return { start, end };
}
