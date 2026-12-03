import { arcPath, clockText, pointAt } from '../livella/giro';
import { CurveCard, PluginView, readCards } from './plugin.model';
import { t } from '../i18n/i18n';

/** L'id del plugin «Energia prevista» (docs/adr/0052). */
export const ENERGY_PLUGIN_ID = 'energy';

/** La curva dell'energia del giorno, dalla prima card `curve` del plugin. `null` se non c'è. */
export function energyCurveOf(view: PluginView): CurveCard | null {
  const card = readCards(view.result?.cards ?? []).find((c) => c.type === 'curve');
  return card?.type === 'curve' ? card : null;
}

/** Minuto dell'ultimo punto della curva. */
export function curveEnd(curve: CurveCard): number {
  return curve.fromMin + (curve.points.length - 1) * curve.stepMin;
}

/** Il valore al punto più vicino a `minute`, o `null` fuori dalla curva. */
export function curveValueAt(curve: CurveCard, minute: number): number | null {
  const index = Math.round((minute - curve.fromMin) / curve.stepMin);
  return index < 0 || index >= curve.points.length ? null : curve.points[index];
}

/** Minuti dopo la mezzanotte, da quelli dell'orologio (0-1439): dopo mezzanotte vale come il giorno della curva. */
function onCurveDay(curve: CurveCard, nowMin: number): number {
  // Una curva che va oltre mezzanotte (coricarsi all'1) continua a valere nelle prime ore del giorno dopo.
  return nowMin < curve.fromMin && nowMin + 1440 <= curveEnd(curve) ? nowMin + 1440 : nowMin;
}

const lower = (label: string): string => label.charAt(0).toLowerCase() + label.slice(1);

/**
 * The names the server gives to the dip and the peak, in either language. The marks' labels are server text
 * (docs/adr/0054): only these two are recognised, to phrase the dip and to find the peak.
 */
const DIP_LABELS = ['calo', 'dip'];
const PEAK_LABELS = ['picco', 'peak'];

/** «calo verso le 14:15», «picco alle 16:45». */
function markText(label: string, min: number): string {
  const time = clockText(min);
  return DIP_LABELS.includes(lower(label))
    ? t('plugins.energy.dipAround', { time })
    : t('plugins.energy.markAt', { label: lower(label), time });
}

/**
 * La riga sotto il giro (docs/adr/0052): l'energia adesso e il prossimo evento della curva, scelto con l'orologio del
 * telefono. Prima del risveglio dice gli eventi del giorno; dopo l'ultimo evento, che scende verso sera; dopo la fine
 * della curva, solo il picco del giorno.
 */
export function energyLine(curve: CurveCard, nowMin: number): string {
  const now = onCurveDay(curve, nowMin);
  const marks = [...curve.marks].sort((a, b) => a.min - b.min);
  if (now < curve.fromMin) {
    const events = marks.map((m) => markText(m.label, m.min)).join(', ');
    return events === '' ? t('plugins.energy.fromWaking') : t('plugins.energy.todayEvents', { events });
  }
  const value = curveValueAt(curve, now);
  if (value === null) {
    const peak = marks.find((m) => PEAK_LABELS.includes(lower(m.label)));
    return peak ? t('plugins.energy.todayMark', { mark: markText(peak.label, peak.min) }) : t('plugins.energy.today');
  }
  const next = marks.find((m) => m.min > now);
  const tail = next ? markText(next.label, next.min) : t('plugins.energy.falling');
  // «72 su 100» non va a capo a metà.
  return t('plugins.energy.now', { value, tail });
}

/** Raggio dell'arco dell'energia nel giro: un cerchio regolare dentro il tubo. */
export const ENERGY_RADIUS = 80;
/**
 * Valori disegnati dal più tenue al più pieno: sotto 20 il tratto è al minimo, da 80 è pieno. Una giornata va di
 * solito da 25 a 80. Scala fissa: i giorni si confrontano.
 */
const DRAWN_LOW = 20;
const DRAWN_HIGH = 80;
const MIN_OPACITY = 0.15;

/** Quanto è pieno il tratto per un valore 0-100: da 0,15 a 1. */
export function energyOpacity(value: number): number {
  const share = Math.min(1, Math.max(0, (value - DRAWN_LOW) / (DRAWN_HIGH - DRAWN_LOW)));
  return Math.round((MIN_OPACITY + (1 - MIN_OPACITY) * share) * 100) / 100;
}

/** Un tratto dell'arco: un quarto d'ora intorno a un punto della curva, con la sua intensità. */
export interface EnergySegment {
  d: string;
  opacity: number;
  /** Il colore pieno del tratto: il testo mescolato con lo sfondo, così i tratti sovrapposti non fanno giunture. */
  color: string;
}

/** Minuti di sovrapposizione tra un tratto e il successivo: senza, tra due tratti resta un filo chiaro. */
const OVERLAP_MIN = 1;

/**
 * L'energia sul giro (docs/adr/0052): un arco a raggio fisso dal risveglio a quando ti corichi, fatto di tratti
 * contigui, uno per punto; più è pieno, più energia. I punti di calo e picco stanno sull'arco.
 */
export function energyArc(curve: CurveCard): { segments: EnergySegment[]; marks: { min: number; x: number; y: number }[] } {
  const end = curveEnd(curve);
  const half = curve.stepMin / 2;
  const segments = curve.points.map((value, i) => {
    const min = curve.fromMin + i * curve.stepMin;
    const range = { startMin: Math.max(curve.fromMin, min - half), endMin: Math.min(end, min + half + OVERLAP_MIN) };
    const opacity = energyOpacity(value);
    const color = `color-mix(in srgb, var(--rl-text) ${Math.round(opacity * 100)}%, var(--rl-bg))`;
    return { d: arcPath(range, ENERGY_RADIUS), opacity, color };
  });
  const marks = curve.marks
    .filter((m) => m.min >= curve.fromMin && m.min <= end)
    .map((m) => ({ min: m.min, ...pointAt(m.min, ENERGY_RADIUS) }));
  // Una curva di un solo punto non ha un arco da disegnare.
  return { segments: curve.points.length > 1 ? segments : [], marks };
}

/** Il disegno di una card `curve` nella pagina del plugin: linea, punti segnati e ore sull'asse. */
export interface CurveChart {
  line: string;
  marks: { x: number; y: number; label: string; time: string }[];
  hours: { x: number; label: string }[];
}

export const CHART_WIDTH = 320;
export const CHART_HEIGHT = 120;
/** Spazio in alto per i nomi dei punti segnati. */
const CHART_TOP = 18;

/** Coordinate della curva in un rettangolo di 320 × 120: 0 in basso, 100 in alto; ore intere ogni 4 ore. */
export function curveChart(curve: CurveCard): CurveChart {
  const end = curveEnd(curve);
  const span = Math.max(1, end - curve.fromMin);
  const x = (min: number): number => Math.round(((min - curve.fromMin) / span) * CHART_WIDTH * 10) / 10;
  const y = (value: number): number => Math.round((CHART_TOP + (CHART_HEIGHT - CHART_TOP) * (1 - value / 100)) * 10) / 10;
  const line = curve.points.map((value, i) => `${x(curve.fromMin + i * curve.stepMin)},${y(value)}`).join(' ');
  const marks = curve.marks
    .filter((m) => m.min >= curve.fromMin && m.min <= end)
    .map((m) => ({ x: x(m.min), y: y(curveValueAt(curve, m.min) ?? 0), label: m.label, time: clockText(m.min) }));
  const hours: { x: number; label: string }[] = [];
  for (let h = Math.ceil(curve.fromMin / 240) * 4; h * 60 <= end; h += 4) {
    hours.push({ x: x(h * 60), label: clockText(h * 60).slice(0, 2) });
  }
  return { line, marks, hours };
}
