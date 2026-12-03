import { MeasureKind } from '../ring/measure.model';
import { formatDecimal, t } from '../i18n/i18n';

// I testi della pagina «Misura ora» (docs/adr/0039): fuori da `measure.model.ts`, che usa anche la sincronizzazione,
// così restano nel pezzo dell'app caricato con la pagina.

export interface MeasureInfo {
  /** Nome esteso, con la sigla tra parentesi dove c'è. */
  name: string;
  /** Che cosa misura, in una frase. */
  help: string;
  /** Quanto dura, detto a parole. */
  duration: string;
}

/** How long each measurement takes: about a minute for HRV, about 30 seconds for the others. */
const DURATIONS: Record<MeasureKind, 'halfMinute' | 'minute'> = {
  heartRate: 'halfMinute',
  spo2: 'halfMinute',
  hrv: 'minute',
  stress: 'halfMinute',
  temperature: 'halfMinute',
};

/** The texts of one measurement, in the current language (docs/adr/0054). */
export function measureInfo(kind: MeasureKind): MeasureInfo {
  return {
    name: t(`misura.kind.${kind}.name`),
    help: t(`misura.kind.${kind}.help`),
    duration: t(`misura.duration.${DURATIONS[kind]}`),
  };
}

/** Il valore con la sua unità: «72 battiti al minuto», «97 %», «46 ms», «37 su 100», «36,6 °C». */
export function measureText(kind: MeasureKind, value: number): string {
  const text = kind === 'temperature' ? formatDecimal(value, 1) : String(Math.round(value));
  return t(`misura.value.${kind}`, { value: text });
}
