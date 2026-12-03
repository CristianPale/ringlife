import { zoneForScore } from '../oggi/zone';
import { GLOSSARY } from '../indici/glossary';
import {
  NightMidpoint,
  SLEEP_WEIGHTS,
  SleepSignalId,
  SleepStage,
  SonnoData,
  asleepMinutes,
  awakeningCount,
  efficiency,
  expandSegments,
  formatHoursMinutes,
  regularity,
  sleepScore,
  sleepSignalLabel,
  totalsByStage,
} from './sonno.model';
import { bodyRows, stageRows } from './sonno.rows';
import { dateFormat, t } from '../i18n/i18n';

/** Notte SINTETICA: a letto alle 23:40, in piedi alle 06:17 (6 h 37), 5 h 52 di sonno. */
const PARTS: readonly (readonly [SleepStage, number])[] = [
  ['awake', 14],
  ['light', 22],
  ['deep', 24],
  ['light', 18],
  ['rem', 10],
  ['light', 26],
  ['deep', 18],
  ['light', 16],
  ['awake', 9],
  ['light', 20],
  ['rem', 14],
  ['light', 28],
  ['awake', 12],
  ['light', 24],
  ['rem', 16],
  ['light', 22],
  ['awake', 10],
  ['light', 30],
  ['rem', 22],
  ['light', 42],
];

const segments = expandSegments(PARTS);

/** Ultime 7 notti, dal mercoledì al martedì di oggi. I risvegli del sabato e della domenica sono il fine settimana. */
const NIGHTS: readonly NightMidpoint[] = [
  { midpointMin: 190, weekend: false },
  { midpointMin: 180, weekend: false },
  { midpointMin: 200, weekend: false },
  { midpointMin: 250, weekend: true },
  { midpointMin: 265, weekend: true },
  { midpointMin: 185, weekend: false },
  { midpointMin: 150, weekend: false },
];

const regularityResult = regularity(NIGHTS) ?? { score: 0, variationMin: 0, weekendGapMin: null };

function historySeries(days: number, last: number): number[] {
  let state = 11;
  const earlier: number[] = [];
  for (let i = 0; i < days - 1; i++) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const noise = (state / 2147483648 - 0.5) * 30;
    earlier.push(Math.round(Math.max(25, Math.min(95, 62 + Math.sin(i / 6) * 8 + noise))));
  }
  return [...earlier, last];
}

function entry(id: SleepSignalId, score: number, valueText: string, baselineText?: string) {
  const glossary: { fullName?: string; help: string } = GLOSSARY[id];
  return {
    id,
    label: sleepSignalLabel(id),
    weight: SLEEP_WEIGHTS[id],
    score,
    zone: zoneForScore(score),
    fullName: glossary.fullName,
    help: glossary.help,
    valueText,
    baselineText,
  };
}

const totals = totalsByStage(segments);
const asleep = asleepMinutes(segments);
const bedMin = asleep + totals.awake;

const share = (minutes: number) => t('sonno.readout.share', { percent: Math.round((minutes / asleep) * 100) });

/** I sette segnali d'esempio, scritti nella lingua di adesso. */
function signals() {
  return [
    entry('sleep-duration', 55, formatHoursMinutes(asleep), t('sonno.goal', { goal: formatHoursMinutes(480) })),
    entry('sleep-efficiency', 80, `${Math.round(efficiency(segments) * 100)}%`),
    entry('sleep-deep', 65, formatHoursMinutes(totals.deep), share(totals.deep)),
    entry('sleep-rem', 55, formatHoursMinutes(totals.rem), share(totals.rem)),
    entry('sleep-awakenings', 70, t('sonno.readout.awakenings', { count: awakeningCount(segments), awake: totals.awake })),
    entry('sleep-regularity', regularityResult.score, t('sonno.readout.outOf100', { score: regularityResult.score })),
    entry('sleep-min-hr', 70, '49 bpm', t('sonno.readout.average', { value: 51 })),
  ] as const;
}

const sampleAwakenings = awakeningCount(segments);

/** Minuti di sonno delle ultime 7 notti, dal mercoledì 28 ottobre al martedì 3 novembre (giorno del risveglio). */
const NIGHT_MINUTES: readonly (readonly [string, number])[] = [
  ['2026-10-28', 495],
  ['2026-10-29', 527],
  ['2026-10-30', 454],
  ['2026-10-31', 500],
  ['2026-11-01', 540],
  ['2026-11-02', 467],
  ['2026-11-03', asleep],
];

const REGULARITY_HISTORY = historySeries(90, regularityResult.score);

/**
 * Il dettaglio Sonno d'esempio. È una funzione, non una costante: i testi seguono la lingua scelta, anche quando cambia
 * con l'app aperta (docs/adr/0054).
 */
export function sonnoSample(): SonnoData {
  const list = signals();
  return {
    wakeDate: new Date('2026-11-03T08:00:00+01:00'),
    segments,
    bedTime: '23:40',
    wakeTime: '06:17',
    value: sleepScore(list),
    indexDeviation: -1.7,
    indexRange: { low: 68, high: 80 },
    stageRows: stageRows(segments, sampleAwakenings, { deep: -2.0, rem: -0.5, light: 0.7, awake: 1.0 }),
    bodyRows: bodyRows({ minHr: 49, hrv: 38, tempDeviation: 0.2, spo2: 96 }, { minHr: 0.6, hrv: -1.8, temp: 0.8, spo2: -0.4 }),
    // Giorno della settimana abbreviato, come dal server: «mer», «gio»…
    nights: NIGHT_MINUTES.map(([day, minutes]) => ({
      label: dateFormat({ weekday: 'short', timeZone: 'Europe/Rome' })
        .format(new Date(`${day}T12:00:00Z`))
        .replace('.', ''),
      minutes,
    })),
    signals: list,
    regularity: regularityResult,
    regularityHistory: REGULARITY_HISTORY,
    debtMin: 250,
    source: 'esempio',
  };
}

export const SONNO_BED_MINUTES = bedMin;
