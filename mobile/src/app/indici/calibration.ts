import { DayView } from '../api/api.model';

/** Notti che servono per la tua media (docs/scores.md). La media di un giorno usa i giorni prima, il giorno escluso. */
export const BASELINE_NIGHTS = 7;
/** La finestra della tua media. */
const WINDOW_DAYS = 28;

export interface NightsProgress {
  /** Notti con il dato negli ultimi 28 giorni, oggi compreso. */
  recorded: number;
  /** Notti che servono ancora prima che una notte abbia il confronto con la tua media. 0 = ci sono già. */
  toGo: number;
}

/**
 * A che punto è la tua media per un dato che arriva una volta a notte. `days` va dal più vecchio a oggi. La notte che
 * ha il primo confronto ne ha 7 prima di sé: con 6 notti registrate ne servono ancora 2, la settima per la media e
 * l'ottava da confrontare.
 */
export function nightsProgress(days: readonly DayView[], has: (day: DayView) => boolean): NightsProgress {
  const recorded = days.slice(-WINDOW_DAYS).filter(has).length;
  return { recorded, toGo: Math.max(0, BASELINE_NIGHTS + 1 - recorded) };
}

/** «manca 1 notte», «mancano 3 notti». */
export function nightsToGoText(toGo: number): string {
  return toGo === 1 ? 'manca 1 notte' : `mancano ${toGo} notti`;
}

/** Una notte conta per il Recupero quando ha il battito a riposo o l'HRV: i due segnali che pesano di più. */
function hasRecoveryNight(day: DayView): boolean {
  return typeof day.features?.['resting_hr'] === 'number' || typeof day.features?.['hrv_night'] === 'number';
}

/**
 * Che cosa dire quando il server non ha ancora nessun Recupero. Quasi sempre è la calibrazione: il Recupero confronta
 * battito a riposo e HRV della notte con la tua media, e la media chiede 7 notti prima.
 */
export function recoveryWaiting(days: readonly DayView[]): { lead: string; hint: string } {
  const { recorded, toGo } = nightsProgress(days, hasRecoveryNight);
  if (toGo === 0) {
    return {
      lead: 'Nessun dato ancora.',
      hint: 'Le notti per la tua media ci sono. Il Recupero compare dopo la prossima sincronizzazione dell\'anello, quando il server lo ha calcolato.',
    };
  }
  const sofar = recorded === 0 ? 'Finora non ce n\'è nessuna' : `Finora ne hai ${recorded}`;
  const when = toGo === 1 ? 'dopo la prossima notte' : recorded === 0 ? `dopo ${toGo} notti` : `dopo altre ${toGo} notti`;
  return {
    lead: 'In calibrazione.',
    hint: `Il Recupero confronta la notte con la tua media, e la media si forma con ${BASELINE_NIGHTS} notti. ${sofar}: il primo Recupero arriva ${when} con l'anello al dito.`,
  };
}

/** Giorni con l'indice che servono prima del confronto con il tuo solito (la stessa media di 7 giorni). */
export const INDEX_BASELINE_DAYS = 7;

/**
 * Quanti giorni mancano al confronto di un indice con il tuo solito. Il server confronta il valore del giorno con gli
 * indici dei 28 giorni prima e chiede almeno 7 valori: il primo Recupero arriva all'ottava notte, il suo confronto
 * circa una settimana dopo. `history` sono i valori dell'indice fino al giorno mostrato compreso.
 */
export function indexComparisonToGo(history: readonly number[]): number {
  const before = Math.min(history.length - 1, 28);
  return Math.max(0, INDEX_BASELINE_DAYS - Math.max(0, before));
}

/** «domani», «tra 3 giorni». */
export function daysToGoText(toGo: number): string {
  return toGo <= 1 ? 'domani' : `tra ${toGo} giorni`;
}

/** Il segnale dei Segnali di affaticamento, la sua misura della notte e il nome con l'articolo. */
const STRAIN_FEATURES = {
  rhr: { feature: 'resting_hr', the: 'il battito a riposo' },
  hrv: { feature: 'hrv_night', the: "l'HRV" },
  temp: { feature: 'temp_night', the: 'la temperatura della notte' },
} as const;

/**
 * Perché i Segnali di affaticamento non si possono ancora valutare: per ogni segnale senza scostamento, quante notti
 * mancano alla sua media, oppure che quella notte l'anello non l'ha misurato. `days` fino al giorno mostrato.
 */
export function strainWaiting(
  days: readonly DayView[],
  deviations: { rhr: number | null; hrv: number | null; temp: number | null },
): string {
  const last = days[days.length - 1];
  const parts: string[] = [];
  for (const id of ['rhr', 'hrv', 'temp'] as const) {
    if (deviations[id] !== null) {
      continue;
    }
    const { feature, the } = STRAIN_FEATURES[id];
    const has = (d: DayView) => typeof d.features?.[feature] === 'number';
    const { toGo } = nightsProgress(days, has);
    if (toGo > 0) {
      parts.push(`per ${the} ${nightsToGoText(toGo)}`);
    } else if (last && !has(last)) {
      parts.push(`quella notte l'anello non ha misurato ${the}`);
    } else {
      parts.push(`${the} non ha ancora la tua media`);
    }
  }
  return `Servono i tre segnali confrontati con la tua media: ${parts.join('; ')}.`;
}
