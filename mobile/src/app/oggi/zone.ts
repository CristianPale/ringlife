import { t } from '../i18n/i18n';

/** Zone di un indice (docs/design/analisi.md, sezione 5.1). «alto» è solo del rischio emicrania. */
export type Zone = 'ottimo' | 'buono' | 'attenzione' | 'alto';

/** Il nome di una zona nella lingua di adesso (docs/adr/0054). */
export function zoneLabel(zone: Zone): string {
  return t(`oggi.zone.${zone}`);
}

/** Gli stessi nomi come tabella; ogni voce si legge al momento, quindi segue il cambio di lingua. */
export const ZONE_LABELS: Readonly<Record<Zone, string>> = {
  get ottimo() {
    return zoneLabel('ottimo');
  },
  get buono() {
    return zoneLabel('buono');
  },
  get attenzione() {
    return zoneLabel('attenzione');
  },
  get alto() {
    return zoneLabel('alto');
  },
};

/** Soglie iniziali: 85-100 ottimo, 70-84 buono, sotto 70 attenzione. Da tarare. */
export function zoneForScore(score: number): Zone {
  if (score >= 85) {
    return 'ottimo';
  }
  if (score >= 70) {
    return 'buono';
  }
  return 'attenzione';
}
