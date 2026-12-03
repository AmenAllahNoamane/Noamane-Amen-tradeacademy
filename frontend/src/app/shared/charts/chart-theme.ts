// Thème UNIQUE des graphiques Chart.js (couleurs, polices, info-bulles, formats français).
// Tous les composants de shared/components/charts/ passent par ce fichier : changer une couleur ici
// (ou dans tailwind.config.js) change tous les graphiques.
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  ChartType,
  DoughnutController,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  TooltipOptions,
} from 'chart.js';
import { provideCharts } from 'ng2-charts';

/**
 * Enregistrement CIBLÉ des seules briques Chart.js utilisées (courbe, anneau, barres, info-bulle).
 * Plutôt que withDefaultRegisterables() (tous les graphiques : radar, polaire, bulles, légende…),
 * on garde uniquement ce qui sert : le reste de chart.js est retiré du bundle (tree shaking).
 * À placer dans les `providers` des composants graphiques : chart.js reste ainsi dans le chunk
 * chargé à la demande du tableau de bord admin, jamais dans le bundle principal.
 */
export const CHART_PROVIDERS = provideCharts({
  registerables: [
    LineController,
    LineElement,
    PointElement,
    Filler, // remplissage sous la courbe
    DoughnutController,
    ArcElement,
    BarController,
    BarElement,
    LinearScale,
    CategoryScale,
    Tooltip,
  ],
});

/** Teintes disponibles pour les séries (noms des tokens de couleur). */
export type ChartTone = 'accent' | 'accent-light' | 'info' | 'success' | 'warning' | 'error' | 'muted';

/** Un point de données : libellé + valeur (format commun aux 3 graphiques). */
export interface ChartPoint {
  label: string;
  value: number;
}

/** Format d'affichage des valeurs : entier (« 1 234 ») ou pourcentage (« 42 % »). */
export type ChartValueFormat = 'number' | 'percent';

/** Unité affichée après un nombre, au singulier et au pluriel (« 1 apprenant », « 3 apprenants »). */
export interface ChartUnit {
  singular: string;
  plural: string;
}

export interface ChartPalette {
  text: string;
  muted: string;
  grid: string;
  border: string;
  surface: string;
  track: string;
  fontBody: string;
  fontMono: string;
  tones: Record<ChartTone, string>;
}

/** Lit une variable CSS définie dans styles.css (:root). */
function cssVar(name: string): string {
  if (typeof document === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * Palette lue dans les variables CSS --chart-* (elles-mêmes générées depuis tailwind.config.js).
 * Valeur de repli « gray » / « sans-serif » seulement si la feuille de style n'est pas chargée.
 */
export function chartPalette(): ChartPalette {
  const color = (name: string) => cssVar(name) || 'gray';
  return {
    text: color('--chart-text'),
    muted: color('--chart-muted'),
    grid: color('--chart-grid'),
    border: color('--chart-border'),
    surface: color('--chart-surface'),
    track: color('--chart-track'),
    fontBody: cssVar('--chart-font-body') || 'sans-serif',
    fontMono: cssVar('--chart-font-mono') || 'monospace',
    tones: {
      accent: color('--chart-accent'),
      'accent-light': color('--chart-accent-light'),
      info: color('--chart-info'),
      success: color('--chart-success'),
      warning: color('--chart-warning'),
      error: color('--chart-error'),
      muted: color('--chart-muted'),
    },
  };
}

/** '#C9CED6' + 0.2 → 'rgba(201, 206, 214, 0.2)' (dégradé sous la courbe). Autre format : renvoyé tel quel. */
export function withAlpha(hex: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return hex;
  const value = parseInt(match[1], 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

// ---------- Formats français ----------
const NUMBER_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const PERCENT_FORMAT = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });

/**
 * Valeur formatée en français :
 *   formatChartValue(1234, 'number')                       → « 1 234 »
 *   formatChartValue(42, 'percent')                        → « 42 % »
 *   formatChartValue(3, 'number', { singular: 'apprenant', plural: 'apprenants' }) → « 3 apprenants »
 */
export function formatChartValue(value: number, format: ChartValueFormat = 'number', unit?: ChartUnit | null): string {
  const text = format === 'percent' ? PERCENT_FORMAT.format(value / 100) : NUMBER_FORMAT.format(value);
  if (!unit) return text;
  return `${text} ${Math.abs(value) > 1 ? unit.plural : unit.singular}`;
}

/** Résumé textuel pour les lecteurs d'écran : « Titre : A 3, B 5. » */
export function chartSummary(title: string, data: ChartPoint[], format: ChartValueFormat, unit?: ChartUnit | null): string {
  if (data.length === 0) return `${title} : aucune donnée.`;
  const items = data.map((point) => `${point.label} ${formatChartValue(point.value, format, unit)}`);
  return `${title} : ${items.join(', ')}.`;
}

/** Vrai si aucune valeur n'est strictement positive (graphique vide). */
export function isChartEmpty(data: ChartPoint[] | null | undefined): boolean {
  return !data || data.every((point) => !(point.value > 0));
}

/** Vrai si l'utilisateur a demandé à réduire les animations. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Animation d'apparition (900 ms, ease-out) ou aucune animation si prefers-reduced-motion. */
export function chartAnimation(): false | { duration: number; easing: 'easeOutQuart' } {
  return prefersReducedMotion() ? false : { duration: 900, easing: 'easeOutQuart' };
}

/** Info-bulle aux couleurs du site : fond surface-toast, bordure, polices Manrope / JetBrains Mono. */
export function chartTooltip<T extends ChartType>(
  palette: ChartPalette,
  label: (value: number) => string,
  titlePrefix = '',
): Partial<TooltipOptions<T>> {
  return {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    cornerRadius: 6,
    padding: 12,
    displayColors: false,
    titleColor: palette.muted,
    titleFont: { family: palette.fontMono, size: 11, weight: 500 },
    bodyColor: palette.text,
    bodyFont: { family: palette.fontBody, size: 14, weight: 600 },
    callbacks: {
      title: (items) => (items[0] ? `${titlePrefix}${items[0].label}` : ''),
      // parsed : nombre (anneau) ou { x, y } (courbe, barres) selon le type de graphique.
      label: (item) => {
        const parsed = item.parsed as number | { x: number; y: number };
        const value = typeof parsed === 'number' ? parsed : item.chart.options.indexAxis === 'y' ? parsed.x : parsed.y;
        return label(value);
      },
    },
  } as Partial<TooltipOptions<T>>;
}

/** Graduations discrètes : texte atténué en mono, grille très légère, pas de bordure d'axe. */
export function chartScale(palette: ChartPalette, options: { grid: boolean; percent?: boolean }) {
  return {
    border: { display: false },
    grid: { display: options.grid, color: palette.grid, drawTicks: false },
    ticks: {
      color: palette.muted,
      padding: 8,
      font: { family: palette.fontMono, size: 11 },
      precision: 0, // pas de graduation « 0,5 inscription »
      ...(options.percent ? { callback: (value: number | string) => formatChartValue(Number(value), 'percent') } : {}),
    },
  };
}
