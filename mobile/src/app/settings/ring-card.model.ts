import { RingDevice, firmwareLabel, firmwareNote } from '../ring/ring-device.model';
import { LastReading } from '../ring/ring-queue.model';
import { syncedText } from '../ring/ring-status';
import { Wear } from './settings.model';
import { t } from '../i18n/i18n';

/**
 * Gli stati della scheda dell'anello (docs/adr/0030). L'app non tiene l'anello collegato: «collegato» vuol dire che
 * RingLife lo legge, e l'ultima lettura è riuscita.
 */
export type RingCardState = 'connected' | 'unreachable' | 'unlinked' | 'none' | 'demo' | 'web';
export type RingCardAction = 'disconnect' | 'reconnect' | 'connect';

export interface RingCardInput {
  /** Sul telefono (il browser non ha Bluetooth). */
  native: boolean;
  demo: boolean;
  linked: boolean;
  device: RingDevice | null;
  last: LastReading | null;
  /** Messaggio dell'ultimo errore dell'anello, `null` se l'ultima lettura è andata bene. */
  ringError: string | null;
  wear: Wear;
  now: Date;
}

/** Una riga della scheda. `mono`: è un valore letto (voce dei numeri), non una frase. */
export interface RingCardRow {
  label: string;
  value: string;
  mono: boolean;
}

export interface RingCardView {
  state: RingCardState;
  title: string;
  status: string;
  rows: RingCardRow[];
  /** Firmware, errore o cosa succede adesso. */
  note: string | null;
  action: { kind: RingCardAction; label: string } | null;
  /** Cosa fa il pulsante, sotto il pulsante. */
  hint: string | null;
  /** «Usa un altro anello»: solo da scollegato. */
  canForget: boolean;
}

/** «indice sinistro», «anulare destro»; «left index finger» in English. */
export function wearLabel(wear: Pick<Wear, 'hand' | 'finger'>): string {
  return t('settings.card.wear', {
    finger: t(`settings.card.finger.${wear.finger}`),
    hand: t(`settings.card.hand.${wear.hand}`),
  });
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function deviceRows(device: RingDevice, input: RingCardInput, withBattery: boolean): RingCardRow[] {
  const firmware = firmwareLabel(device.firmware);
  const rows: RingCardRow[] = [
    { label: t('settings.card.firmware'), value: firmware ?? t('settings.card.notRead'), mono: firmware !== null },
    // iOS non dà l'indirizzo delle periferiche alle app: c'è solo su Android.
    {
      label: t('settings.card.address'),
      value: device.address ?? t('settings.card.addressHidden'),
      mono: device.address !== null,
    },
  ];
  if (withBattery && input.last?.battery != null) {
    rows.push({ label: t('settings.card.battery'), value: `${input.last.battery}%`, mono: true });
  }
  rows.push({ label: t('settings.card.worn'), value: wearLabel(input.wear), mono: false });
  return rows;
}

export function describeRingCard(input: RingCardInput): RingCardView {
  const empty = { rows: [], note: null, action: null, hint: null, canForget: false };
  if (input.demo) {
    return {
      ...empty,
      state: 'demo',
      title: t('settings.card.demo'),
      status: t('settings.card.demoStatus'),
      note: t('settings.card.demoNote'),
    };
  }
  if (!input.native) {
    return {
      ...empty,
      state: 'web',
      title: t('settings.card.ring'),
      status: t('settings.card.webStatus'),
      note: t('settings.card.webNote'),
    };
  }
  const device = input.device;
  if (device && !input.linked) {
    return {
      ...empty,
      state: 'unlinked',
      title: device.name ?? t('settings.card.ring'),
      status: t('settings.card.unlinkedStatus'),
      rows: deviceRows(device, input, false),
      note: t('settings.card.unlinkedNote'),
      action: { kind: 'reconnect', label: t('settings.card.reconnect') },
      canForget: true,
    };
  }
  if (device && input.ringError) {
    return {
      ...empty,
      state: 'unreachable',
      title: device.name ?? t('settings.card.ring'),
      status: t('settings.card.unreachableStatus'),
      rows: deviceRows(device, input, false),
      note: input.ringError,
      action: { kind: 'reconnect', label: t('settings.card.reconnect') },
    };
  }
  if (device) {
    const status = input.last
      ? t('settings.card.connectedSynced', { synced: lowerFirst(syncedText(input.last.at, input.now)) })
      : t('settings.card.connected');
    return {
      ...empty,
      state: 'connected',
      title: device.name ?? t('settings.card.ring'),
      status,
      rows: deviceRows(device, input, true),
      note: firmwareNote(device, input.now.getTime()),
      action: { kind: 'disconnect', label: t('settings.card.disconnect') },
      hint: t('settings.card.disconnectHint'),
    };
  }
  return {
    ...empty,
    state: 'none',
    title: t('settings.card.none'),
    status: input.ringError ? t('settings.card.connectFailed') : t('settings.card.connectPrompt'),
    note: input.ringError ?? t('settings.card.noneNote'),
    action: { kind: 'connect', label: t('settings.card.connect') },
  };
}
