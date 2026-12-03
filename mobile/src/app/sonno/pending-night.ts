import { DayView } from '../api/api.model';
import { formatHours } from '../oggi/oggi.from-server';
import { QueuedNight } from '../ring/ring-queue.model';
import { dayName, shiftDay } from '../shared/day-history';
import { romeDay } from '../temperatura/temperatura.model';
import { t } from '../i18n/i18n';

/**
 * L'avviso di Sonno per una notte che l'anello ha dato e il server non ha ancora calcolato (docs/adr/0043): fuori casa,
 * o prima che il server risponda. `null` se il server ha già quella notte, o se i suoi risultati sono più recenti
 * dell'ultima lettura dell'anello.
 */
export function pendingNightText(
  night: QueuedNight | null,
  days: readonly DayView[],
  fetchedAt: number | null,
  lastReadAt: number | null,
  now: Date,
): string | null {
  if (!night) {
    return null;
  }
  const behind = fetchedAt === null || (lastReadAt !== null && lastReadAt > fetchedAt);
  const day = romeDay(night.end);
  if (!behind || days.some((d) => d.day === day && d.scores['sleep'])) {
    return null;
  }
  // Oggi e ieri si confrontano sulle date, non sul testo di `dayName`, che cambia con la lingua.
  const today = romeDay(now.getTime());
  const which =
    day === today
      ? t('sonno.pending.tonight')
      : day === shiftDay(today, -1)
        ? t('sonno.pending.yesterday')
        : t('sonno.pending.on', { day: dayName(day, now) });
  const amount =
    night.asleepMs !== null
      ? t('sonno.pending.asleep', { time: formatHours(night.asleepMs / 3_600_000) })
      : t('sonno.pending.inBed', { time: formatHours((night.end - night.start) / 3_600_000) });
  return t('sonno.pending.text', { which, amount });
}
