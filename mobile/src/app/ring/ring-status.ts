import { dateFormat, t } from '../i18n/i18n';
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' };
const DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' };
const DAY_KEY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' });

/** «alle 07:41», «ieri alle 22:10» o «il 3 novembre alle 22:10»: when, without «Sincronizzato». */
export function syncedWhen(at: number, now: Date): string {
  const when = new Date(at);
  const time = dateFormat(TIME).format(when);
  const key = DAY_KEY.format(when);
  if (key === DAY_KEY.format(now)) {
    return t('ring.when.today', { time });
  }
  if (key === DAY_KEY.format(new Date(now.getTime() - 24 * 60 * 60 * 1000))) {
    return t('ring.when.yesterday', { time });
  }
  return t('ring.when.date', { date: dateFormat(DAY).format(when), time });
}

/** «Sincronizzato alle 07:41», «ieri alle 22:10» o «il 3 novembre alle 22:10». */
export function syncedText(at: number, now: Date): string {
  return t('ring.synced', { when: syncedWhen(at, now) });
}

/**
 * Lo stato del server quando non risponde (docs/adr/0043): «Server di casa non raggiungibile: dati di ieri alle 22:10.»
 * Senza dati salvati lo dice.
 */
export function serverNoteText(fetchedAt: number | null, now: Date): string {
  if (fetchedAt === null) {
    return t('ring.serverNote.none');
  }
  return t('ring.serverNote.data', { when: syncedWhen(fetchedAt, now) });
}
