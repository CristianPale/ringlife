import { language } from '../i18n/language';

/**
 * Separatore delle migliaia anche a 4 cifre (1.240), come nel design: punto in italiano, virgola in inglese
 * (docs/adr/0054).
 */
export function formatThousands(value: number): string {
  const separator = language() === 'it' ? '.' : ',';
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}
