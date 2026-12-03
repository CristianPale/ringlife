import { dateFormat, t } from '../../i18n/i18n';
/**
 * Il registro dei tentativi di lettura in background del raccoglitore nativo, riusciti o no (docs/adr/0026). Serve a
 * capire perché una lettura decisa da iOS o da un'automazione di Comandi non è arrivata.
 */
export interface BackgroundAttempt {
  /** Inizio e fine, ms. */
  at: number;
  end: number;
  /** `background` (iOS) o `shortcut` (Comandi). */
  source: string;
  /** `saved` se riuscita, altrimenti il motivo (`time_limit`, `ring_not_found`…). */
  outcome: string;
  /** Dove si è fermata: `bluetooth`, `connecting`, `services` o la richiesta (`hr:0`…). Vuoto se riuscita. */
  stage: string;
  /** Richieste completate e richieste in tutto. */
  done: number;
  total: number;
  /**
   * Fin dove è arrivata la catena dopo la lettura (docs/adr/0048): `no_page`, `decoded`, `uploaded`, `alerts`,
   * `failed`, `skipped`, `timeout`. Vuoto se non è partita (lettura non riuscita, o registro di prima).
   */
  chain: string;
}

/** Il JSON del nativo, dal più recente. Le righe illeggibili si scartano. */
export function parseBackgroundAttempts(json: string): BackgroundAttempt[] {
  let list: unknown;
  try {
    list = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) {
    return [];
  }
  const out: BackgroundAttempt[] = [];
  for (const item of list) {
    const v = item as Record<string, unknown>;
    if (typeof v !== 'object' || v === null || typeof v['at'] !== 'number' || typeof v['outcome'] !== 'string') {
      continue;
    }
    out.push({
      at: v['at'],
      end: typeof v['end'] === 'number' ? v['end'] : v['at'],
      source: typeof v['source'] === 'string' ? v['source'] : 'background',
      outcome: v['outcome'],
      stage: typeof v['stage'] === 'string' ? v['stage'] : '',
      done: typeof v['done'] === 'number' ? v['done'] : 0,
      total: typeof v['total'] === 'number' ? v['total'] : 0,
      chain: typeof v['chain'] === 'string' ? v['chain'] : '',
    });
  }
  return out.sort((a, b) => b.at - a.at);
}

/** Esiti noti del nativo, con il loro testo (`ring.attempt.outcome.*`). */
const OUTCOMES = [
  'saved',
  'time_limit',
  'ring_not_found',
  'connect_failed',
  'bluetooth_off',
  'bluetooth_unauthorized',
  'bluetooth_unsupported',
  'busy',
  'stale',
  'expired',
  'app_reading',
  'app_active',
  'unlinked',
] as const;
type Outcome = (typeof OUTCOMES)[number];

function outcomeText(outcome: string): string {
  return (OUTCOMES as readonly string[]).includes(outcome)
    ? t(`ring.attempt.outcome.${outcome as Outcome}`)
    : t('ring.attempt.outcome.other', { outcome });
}

const STAGES = ['bluetooth', 'connecting', 'services', 'time', 'battery', 'sleep', 'spo2', 'temp', 'tempMeasure'] as const;
type Stage = (typeof STAGES)[number];
const DAY_STAGES = ['steps', 'hr', 'stress', 'hrv'] as const;
type DayStage = (typeof DAY_STAGES)[number];

/** «oggi», «ieri» o «3 giorni fa». */
function dayText(day: string): string {
  if (day === '0' || day === '1') {
    return t(`ring.attempt.day.${day}`);
  }
  return t('ring.attempt.daysAgo', { days: day });
}

/** «al battito di oggi», «durante il collegamento». Vuoto se non si sa. */
export function stageText(stage: string): string {
  const [kind, day] = stage.split(':');
  if (day !== undefined && (DAY_STAGES as readonly string[]).includes(kind)) {
    return t(`ring.attempt.dayStage.${kind as DayStage}`, { day: dayText(day) });
  }
  return (STAGES as readonly string[]).includes(stage) ? t(`ring.attempt.stage.${stage as Stage}`) : '';
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' };
const DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' };
const DAY_KEY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' });

/** «oggi alle 14:05», «ieri alle 00:00», «il 16 novembre alle 18:30». */
export function attemptWhen(at: number, now: Date): string {
  const when = new Date(at);
  const time = dateFormat(TIME).format(when);
  const key = DAY_KEY.format(when);
  if (key === DAY_KEY.format(now)) {
    return t('ring.attempt.when.today', { time });
  }
  if (key === DAY_KEY.format(new Date(now.getTime() - 86_400_000))) {
    return t('ring.attempt.when.yesterday', { time });
  }
  return t('ring.attempt.when.date', { date: dateFormat(DAY).format(when), time });
}

/** Fin dove è arrivata la catena dopo una lettura riuscita (docs/adr/0048). */
const CHAINS = ['no_page', 'decoded', 'uploaded', 'alerts', 'failed', 'skipped', 'timeout'] as const;
type Chain = (typeof CHAINS)[number];

export function chainText(chain: string): string {
  return (CHAINS as readonly string[]).includes(chain) ? t(`ring.attempt.chain.${chain as Chain}`) : '';
}

const SOURCES = ['shortcut', 'night', 'nighttemp'] as const;
type Source = (typeof SOURCES)[number];

function sourceText(source: string): string {
  return (SOURCES as readonly string[]).includes(source) ? t(`ring.attempt.source.${source as Source}`) : t('ring.attempt.source.ios');
}

/** Una riga del registro: quando, chi l'ha chiesta, com'è andata e, se non è riuscita, dove si è fermata. */
export function describeAttempt(attempt: BackgroundAttempt, now: Date): string {
  const who = sourceText(attempt.source);
  const seconds = Math.max(0, Math.round((attempt.end - attempt.at) / 1000));
  let result = outcomeText(attempt.outcome);
  const chain = chainText(attempt.chain);
  const chainPart = chain ? `, ${chain}` : '';
  if (attempt.outcome === 'saved') {
    result = t('ring.attempt.saved', { seconds, chain: chainPart });
  } else if (attempt.outcome === 'partial') {
    // Tempo scaduto, ma le richieste già complete sono state tenute (docs/adr/0048, aggiornamento del 26 novembre).
    const where = stageText(attempt.stage);
    result = t('ring.attempt.partial', { where: where ? ` ${where}` : '', done: attempt.done, total: attempt.total, chain: chainPart });
  } else if (attempt.total > 0) {
    const where = stageText(attempt.stage);
    result +=
      (where ? t('ring.attempt.stopped', { where }) : '') + t('ring.attempt.requests', { done: attempt.done, total: attempt.total });
  }
  return `${attemptWhen(attempt.at, now)} · ${who} · ${result}`;
}
