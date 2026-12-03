import { Direction } from '../livella/livella';
import { durationReading, measureWords, signedDegrees } from '../livella/measure';
import { MeasureRowData } from '../shared/measure-row.component';
import { SleepSegment, stageName, totalsByStage } from './sonno.model';
import { formatDecimal, t, tp } from '../i18n/i18n';

/** Scostamento dalla tua media di ogni misura, da −3 a 3. `null` o assente: senza media. */
export type Deviations = Partial<Record<'deep' | 'rem' | 'light' | 'awake' | 'restingHr' | 'minHr' | 'hrv' | 'temp' | 'spo2', number | null>>;

// Funzioni, non costanti: la lingua può cambiare mentre l'app è aperta (docs/adr/0054).
const lessOrMore = () => ({ below: t('sonno.row.less'), above: t('sonno.row.more') });
const lowerOrHigher = () => ({ below: t('sonno.row.lowerF'), above: t('sonno.row.higherF') });
const lowerOrHigherM = () => ({ below: t('sonno.row.lowerM'), above: t('sonno.row.higherM') });

function row(
  id: string,
  label: string,
  deviation: number | null | undefined,
  direction: Direction,
  descriptor: string,
  wording: { below: string; above: string },
  reading: { value: string; unit: string },
): MeasureRowData {
  const dev = deviation ?? null;
  return { id, label, deviation: dev, direction, ...measureWords(dev, direction, descriptor, wording), ...reading };
}

/** Le quattro fasi della notte contro il tuo solito. Più profondo e più REM sono meglio, più veglia è peggio. */
export function stageRows(segments: readonly SleepSegment[], awakenings: number, deviations: Deviations): MeasureRowData[] {
  const totals = totalsByStage(segments);
  const usual = t('sonno.row.usual');
  return [
    row('deep', stageName('deep'), deviations.deep, 'up', usual, lessOrMore(), durationReading(totals.deep)),
    row('rem', stageName('rem'), deviations.rem, 'up', usual, lessOrMore(), durationReading(totals.rem)),
    row('light', stageName('light'), deviations.light, 'neutral', usual, lessOrMore(), durationReading(totals.light)),
    row(
      'awake',
      stageName('awake'),
      deviations.awake,
      'down',
      tp('sonno.row.awakenings', awakenings),
      lessOrMore(),
      durationReading(totals.awake),
    ),
  ];
}

export interface BodyReadings {
  /** Battito a riposo della notte (mediana). Si mostra in Oggi; Sonno usa il minimo. */
  restingHr?: number;
  minHr?: number;
  hrv?: number;
  /** Scostamento notturno dalla tua media, in gradi. */
  tempDeviation?: number;
  /** Temperatura notturna del dito, in gradi: si mostra solo finché lo scostamento non c'è (calibrazione). */
  tempNight?: number;
  spo2?: number;
}

/** Le misure del corpo di stanotte. Una misura che l'anello non ha dato non compare. */
export function bodyRows(readings: BodyReadings, deviations: Deviations): MeasureRowData[] {
  const rows: MeasureRowData[] = [];
  if (readings.restingHr !== undefined) {
    rows.push(
      row('resting-hr', t('sonno.row.restingHr'), deviations.restingHr, 'down', t('sonno.row.restingHrSub'), lowerOrHigherM(), {
        value: String(Math.round(readings.restingHr)),
        unit: t('sonno.unit.bpm'),
      }),
    );
  }
  if (readings.minHr !== undefined) {
    rows.push(
      row('min-hr', t('sonno.row.minHr'), deviations.minHr, 'down', t('sonno.row.minHrSub'), lowerOrHigherM(), {
        value: String(Math.round(readings.minHr)),
        unit: t('sonno.unit.bpm'),
      }),
    );
  }
  if (readings.hrv !== undefined) {
    rows.push(
      row('hrv', t('sonno.row.hrv'), deviations.hrv, 'up', t('sonno.row.usual'), lowerOrHigher(), {
        value: String(Math.round(readings.hrv)),
        unit: t('sonno.unit.ms'),
      }),
    );
  }
  if (readings.tempDeviation !== undefined) {
    rows.push(
      row('temp', t('sonno.row.temp'), deviations.temp, 'neutral', t('sonno.row.tempSub'), lowerOrHigher(), {
        value: signedDegrees(readings.tempDeviation),
        unit: t('sonno.unit.degrees'),
      }),
    );
  }
  if (readings.tempDeviation === undefined && readings.tempNight !== undefined) {
    rows.push({
      id: 'temp',
      label: t('sonno.row.temp'),
      sub: t('sonno.row.tempNightSub'),
      tone: null,
      deviation: null,
      direction: 'neutral',
      value: formatDecimal(readings.tempNight, 1),
      unit: t('sonno.unit.degrees'),
    });
  }
  if (readings.spo2 !== undefined) {
    rows.push(
      row('spo2', t('sonno.row.spo2'), deviations.spo2, 'up', t('sonno.row.spo2Sub'), lowerOrHigher(), {
        value: String(Math.round(readings.spo2)),
        unit: t('sonno.unit.percent'),
      }),
    );
  }
  return rows;
}

/** La frase d'apertura: quanto, da quando a quando, e la fase che si scosta di più dal tuo solito. */
export function nightSentence(
  asleepText: string,
  bedTime: string,
  wakeTime: string,
  stages: readonly MeasureRowData[],
): { text: string; tone?: 'peggio' | 'meglio' }[] {
  const lead = { text: t('sonno.sentence.lead', { asleep: asleepText, bed: bedTime, wake: wakeTime }) };
  if (stages.every((s) => s.deviation === null)) {
    return [{ text: lead.text.trimEnd() }];
  }
  // Solo profondo e REM: sono le fasi che dicono qualcosa sul recupero.
  const candidates = stages.filter((s) => (s.id === 'deep' || s.id === 'rem') && s.deviation !== null && Math.abs(s.deviation) > 1.5);
  if (candidates.length === 0) {
    return [lead, { text: t('sonno.sentence.usual') }];
  }
  const worst = candidates.reduce((a, b) => (Math.abs(b.deviation!) > Math.abs(a.deviation!) ? b : a));
  return [
    lead,
    { text: worst.id === 'deep' ? t('sonno.sentence.deepIs') : t('sonno.sentence.remIs') },
    { text: worst.deviation! < 0 ? t('sonno.sentence.below') : t('sonno.sentence.above'), tone: worst.tone ?? undefined },
    { text: '.' },
  ];
}
