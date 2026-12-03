/** Résumé d'une leçon découpé pour l'affichage : paragraphes + points clés numérotés. */
export interface LessonDescription {
  paragraphs: string[];
  points: string[];
}

/** Ligne de liste : « - texte », « • texte », « * texte » ou « 1. texte » / « 1) texte ». */
const LIST_ITEM = /^\s*(?:[-•*]|\d+[.)])\s+/;

/**
 * Découpe la description saisie par l'administrateur (texte libre, une idée par ligne) :
 * les lignes en forme de liste deviennent des points clés numérotés (01, 02… dans la maquette),
 * les autres lignes non vides des paragraphes. Fonction pure, sans Angular.
 */
export function splitDescription(text: string | null | undefined): LessonDescription {
  const paragraphs: string[] = [];
  const points: string[] = [];
  for (const line of (text ?? '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (LIST_ITEM.test(trimmed)) {
      points.push(trimmed.replace(LIST_ITEM, ''));
    } else {
      paragraphs.push(trimmed);
    }
  }
  return { paragraphs, points };
}
