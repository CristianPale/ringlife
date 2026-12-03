import { MessageKey, t } from '../i18n/i18n';

/**
 * Spiegazioni delle sigle e dei segnali mostrati nell'app. Regola: nessuna sigla (HRV, bpm, ms…)
 * compare senza il suo significato. Le descrizioni sono in italiano semplice, senza gergo.
 *
 * I testi stanno in `i18n/messages/indici.ts` e si leggono a ogni accesso (getter): così seguono la lingua scelta
 * senza ricaricare l'app (docs/adr/0054).
 */
export interface GlossaryEntry {
  /** Nome esteso, mostrato accanto alla sigla. Assente se il nome è già chiaro. */
  fullName?: string;
  /** Una o due frasi: che cosa misura e che cosa vuol dire un valore alto o basso. */
  help: string;
}

/** Una voce con solo la spiegazione. */
function plain(id: string): { readonly help: string } {
  return {
    get help() {
      return t(`indici.glossary.${id}.help` as MessageKey);
    },
  };
}

/** Una voce con il nome esteso e la spiegazione. */
function named(id: string): { readonly fullName: string; readonly help: string } {
  return {
    get fullName() {
      return t(`indici.glossary.${id}.name` as MessageKey);
    },
    get help() {
      return t(`indici.glossary.${id}.help` as MessageKey);
    },
  };
}

export const GLOSSARY = {
  hrv: named('hrv'),
  'hr-riposo': plain('hr-riposo'),
  temperatura: plain('temperatura'),
  sonno: plain('sonno'),
  stress: plain('stress'),
  'stress-load': plain('stress-load'),
  'stress-evening': plain('stress-evening'),
  'sleep-duration': plain('sleep-duration'),
  'sleep-efficiency': plain('sleep-efficiency'),
  'sleep-deep': named('sleep-deep'),
  'sleep-rem': named('sleep-rem'),
  'sleep-awakenings': plain('sleep-awakenings'),
  'sleep-regularity': plain('sleep-regularity'),
  'sleep-min-hr': plain('sleep-min-hr'),
  spo2: named('spo2'),
  'move-steps': plain('move-steps'),
  'move-active-hours': plain('move-active-hours'),
  'move-hr-minutes': named('move-hr-minutes'),
  'move-sedentary': plain('move-sedentary'),
  'stage-awake': plain('stage-awake'),
  'stage-rem': named('stage-rem'),
  'stage-light': plain('stage-light'),
  'stage-deep': plain('stage-deep'),
  vo2max: named('vo2max'),
  'cardio-age': plain('cardio-age'),
} as const satisfies Record<string, GlossaryEntry>;

export type GlossaryId = keyof typeof GLOSSARY;
