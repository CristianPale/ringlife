import type { CurveCard } from '../plugins/plugin.model';
import { t } from '../i18n/i18n';

/**
 * Il giro delle 24 ore (ADR 0020): il tubo della livella piegato a cerchio, mezzanotte in alto, senso orario.
 * Funzioni pure: gli orari sono minuti dopo la mezzanotte locale, anche negativi (23:40 prima di mezzanotte = −20).
 */

export const DAY_MINUTES = 1440;

/** Un intervallo del giorno. La fine può essere prima dell'inizio se attraversa la mezzanotte. */
export interface DayRange {
  startMin: number;
  endMin: number;
}

export interface GiroData {
  /** L'orario abituale di sonno: mediana di inizio e fine delle ultime 28 notti. `null` in calibrazione. */
  usual: DayRange | null;
  /** Il sonno di stanotte. `null` se la notte non è ancora arrivata dall'anello. */
  sleep: DayRange | null;
  /** La finestra caffeina, solo con il plugin acceso. */
  caffeine: DayRange | null;
  /** L'energia prevista di oggi, solo con il plugin acceso (docs/adr/0052). */
  energy?: CurveCard | null;
  /** Adesso, in minuti dopo la mezzanotte locale. */
  nowMin: number;
}

/** Minuti dopo la mezzanotte, riportati nell'intervallo [0, 1440). */
export function normalizeMinutes(minutes: number): number {
  return ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

export const GIRO_SIZE = 216;
export const GIRO_CENTER = GIRO_SIZE / 2;
export const GIRO_RADIUS = 96;

export interface Point {
  x: number;
  y: number;
}

/** Punto del cerchio per un orario. 0:00 è in alto e le ore crescono in senso orario. */
export function pointAt(minutes: number, radius = GIRO_RADIUS): Point {
  const angle = (2 * Math.PI * normalizeMinutes(minutes)) / DAY_MINUTES;
  return {
    x: round(GIRO_CENTER + radius * Math.sin(angle)),
    y: round(GIRO_CENTER - radius * Math.cos(angle)),
  };
}

/** Arco tra due orari, in senso orario. Una fine prima dell'inizio attraversa la mezzanotte. */
export function arcPath(range: DayRange, radius = GIRO_RADIUS): string {
  const start = normalizeMinutes(range.startMin);
  let span = normalizeMinutes(range.endMin) - start;
  if (span <= 0) {
    span += DAY_MINUTES;
  }
  const from = pointAt(start, radius);
  const to = pointAt(start + span, radius);
  const large = span > DAY_MINUTES / 2 ? 1 : 0;
  return `M${from.x} ${from.y}A${radius} ${radius} 0 ${large} 1 ${to.x} ${to.y}`;
}

/** Segmento radiale per una tacca: dal raggio interno a quello esterno. */
export function tickLine(minutes: number, inner = 88, outer = 104): { x1: number; y1: number; x2: number; y2: number } {
  const a = pointAt(minutes, inner);
  const b = pointAt(minutes, outer);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}

/** Minuti dopo la mezzanotte locale di un istante, nel fuso di presentazione (`Europe/Rome`). */
export function localMinutes(date: Date, timeZone = 'Europe/Rome'): number {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).formatToParts(date);
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return value('hour') * 60 + value('minute');
}

/** «07:05» da minuti dopo la mezzanotte. */
export function clockText(minutes: number): string {
  const m = Math.round(normalizeMinutes(minutes));
  const hh = Math.floor(m / 60) % 24;
  return `${hh.toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')}`;
}

/** Descrizione per VoiceOver: il cerchio non si può leggere a colpo d'occhio, quindi si dice tutto a parole. */
export function describeGiro(data: GiroData, centerText: string): string {
  const parts: string[] = [t('livella.giro.title')];
  if (data.sleep) {
    parts.push(t('livella.giro.sleep', { start: clockText(data.sleep.startMin), end: clockText(data.sleep.endMin) }));
  }
  if (data.usual) {
    parts.push(t('livella.giro.usual', { start: clockText(data.usual.startMin), end: clockText(data.usual.endMin) }));
  }
  if (data.caffeine) {
    parts.push(t('livella.giro.caffeine', { start: clockText(data.caffeine.startMin), end: clockText(data.caffeine.endMin) }));
  }
  if (data.energy) {
    parts.push(energyDescription(data.energy));
  }
  parts.push(t('livella.giro.now', { time: clockText(data.nowMin) }), centerText);
  return parts.join(' ');
}

/**
 * L'etichetta del calo, come la scrive il server nella lingua del dispositivo (docs/adr/0054): «Calo» in italiano,
 * «Dip» in inglese.
 */
const DIP_LABELS: readonly string[] = ['calo', 'dip'];

/** «Energia prevista dalle 07:00 alle 23:00: calo verso le 13:30, picco alle 16:15.» */
export function energyDescription(curve: CurveCard): string {
  const end = curve.fromMin + (curve.points.length - 1) * curve.stepMin;
  const marks = [...curve.marks]
    .sort((a, b) => a.min - b.min)
    .map((m) =>
      DIP_LABELS.includes(m.label.toLowerCase())
        ? t('livella.giro.dip', { time: clockText(m.min) })
        : t('livella.giro.mark', { label: m.label.toLowerCase(), time: clockText(m.min) }),
    );
  const range = { start: clockText(curve.fromMin), end: clockText(end) };
  return marks.length ? t('livella.giro.energyMarks', { ...range, marks: marks.join(', ') }) : t('livella.giro.energy', range);
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Distanza dal centro del giro, nella griglia di 216 punti. */
export function radiusOf(x: number, y: number): number {
  return Math.hypot(x - GIRO_CENTER, y - GIRO_CENTER);
}

/** I tocchi da qui in fuori leggono l'anello; più dentro c'è il centro, che apre il Recupero. */
export const READ_FROM_RADIUS = 66;

/** L'orario di un punto del giro, arrotondato al quarto d'ora: 0:00 in alto, senso orario. */
export function minutesAt(x: number, y: number): number {
  const angle = Math.atan2(x - GIRO_CENTER, GIRO_CENTER - y);
  return normalizeMinutes(Math.round((angle / (2 * Math.PI)) * (DAY_MINUTES / 15)) * 15);
}

/** L'orario sta nell'intervallo, anche quando l'intervallo attraversa la mezzanotte. */
export function inRange(range: DayRange, minutes: number): boolean {
  const start = normalizeMinutes(range.startMin);
  const end = normalizeMinutes(range.endMin);
  const m = normalizeMinutes(minutes);
  return start <= end ? m >= start && m <= end : m >= start || m <= end;
}

/** Quello che il giro dice a un orario: l'ora e al massimo tre righe. */
export interface GiroReading {
  minutes: number;
  time: string;
  lines: string[];
}

/** Le righe del giro a un orario: energia prevista, sonno di stanotte, il tuo solito, finestra caffeina. */
export function readingAt(data: GiroData, minutes: number): GiroReading {
  const lines: string[] = [];
  const curve = data.energy;
  if (curve) {
    const at = (m: number): number | null => {
      const index = Math.round((m - curve.fromMin) / curve.stepMin);
      return index < 0 || index >= curve.points.length ? null : curve.points[index];
    };
    // Una curva che passa la mezzanotte continua nelle prime ore dopo.
    const value = at(minutes) ?? at(minutes + DAY_MINUTES);
    if (value !== null) {
      lines.push(t('livella.giro.read.energy', { value }));
    }
  }
  if (data.sleep && inRange(data.sleep, minutes)) {
    lines.push(t('livella.giro.read.sleep'));
  } else if (data.usual && inRange(data.usual, minutes)) {
    lines.push(t('livella.giro.read.usual'));
  }
  if (data.caffeine && inRange(data.caffeine, minutes)) {
    lines.push(t('livella.giro.read.caffeine'));
  }
  if (lines.length === 0) {
    lines.push(t('livella.giro.read.nothing'));
  }
  return { minutes, time: clockText(minutes), lines: lines.slice(0, 3) };
}
