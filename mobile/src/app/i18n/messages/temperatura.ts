import { defineMessages } from '../define';

/** Texts of `app/temperatura/` (docs/adr/0054). Keys start with `temperatura.`. */
export const TEMPERATURA = defineMessages(
  {
    'temperatura.title': 'Temperatura',
    'temperatura.backToToday': 'Indietro a Oggi',
    'temperatura.lastLabel': 'Ultima misura',
    'temperatura.lastEyebrow': "Ultima misura dell'anello",
    'temperatura.noneEyebrow': 'Nessuna misura ancora',
    'temperatura.noneAutoOn':
      "L'anello la misura da solo ogni 30 minuti mentre lo porti e compare qui dopo la prossima lettura. Per averla adesso tocca «Misura ora».",
    'temperatura.noneAutoOff':
      'La misura automatica della temperatura è spenta. Accendila in Impostazioni › Anello, oppure tocca «Misura ora».',
    'temperatura.measuringHint': "Tieni l'anello al dito e la mano ferma: la misura dura circa 30 secondi.",
    'temperatura.idleHint':
      "L'anello misura adesso la temperatura del dito, in circa 30 secondi. Da solo non la registra: RingLife la fa misurare dopo le letture con l'app aperta, al massimo ogni 30 minuti, e di notte in background.",
    'temperatura.today': 'Oggi',
    'temperatura.todayCount': 'Misure di oggi',
    'temperatura.lowest': 'La più bassa',
    'temperatura.highest': 'La più alta',
    'temperatura.reading': '{value} °C alle {time}',
    'temperatura.night': 'Stanotte',
    'temperatura.nightText':
      'rispetto alla tua media notturna. Per gli indici conta questo scostamento: un aumento può indicare fatica o malessere in arrivo.',
    'temperatura.nightLink': 'Andamento della temperatura notturna',
    'temperatura.disclaimer':
      "È la temperatura che l'anello stima dalla pelle del dito: segue bene i cambiamenti, ma non è la misura di un termometro. Per la febbre usa un termometro. RingLife non è un dispositivo medico.",
    'temperatura.when': '{day} alle {time}',
    'temperatura.whenManual': '{when}, misura a comando',
    'temperatura.chart.one': 'Temperatura di oggi, {count} misure: da {min} a {max} gradi',
    'temperatura.chart.other': 'Temperatura di oggi, {count} misure: da {min} a {max} gradi',
  },
  {
    'temperatura.title': 'Temperature',
    'temperatura.backToToday': 'Back to Today',
    'temperatura.lastLabel': 'Last reading',
    'temperatura.lastEyebrow': "The ring's last reading",
    'temperatura.noneEyebrow': 'No reading yet',
    'temperatura.noneAutoOn':
      'The ring measures it by itself every 30 minutes while you wear it, and it shows up here after the next read. To get it now, tap «Measure now».',
    'temperatura.noneAutoOff':
      'The automatic temperature measurement is off. Turn it on in Settings › Ring, or tap «Measure now».',
    'temperatura.measuringHint': 'Keep the ring on your finger and your hand still: the measurement takes about 30 seconds.',
    'temperatura.idleHint':
      'The ring now measures the temperature of your finger, in about 30 seconds. It does not record it by itself: RingLife has it measured after reads with the app open, at most every 30 minutes, and at night in the background.',
    'temperatura.today': 'Today',
    'temperatura.todayCount': "Today's readings",
    'temperatura.lowest': 'The lowest',
    'temperatura.highest': 'The highest',
    'temperatura.reading': '{value} °C at {time}',
    'temperatura.night': 'Last night',
    'temperatura.nightText':
      'compared with your night-time average. This deviation is what counts for the indices: a rise can point to tiredness or illness on the way.',
    'temperatura.nightLink': 'Night temperature trend',
    'temperatura.disclaimer':
      'This is the temperature the ring estimates from the skin of your finger: it follows changes well, but it is not a thermometer reading. For a fever, use a thermometer. RingLife is not a medical device.',
    'temperatura.when': '{day} at {time}',
    'temperatura.whenManual': '{when}, measured on demand',
    'temperatura.chart.one': "Today's temperature, {count} reading: {min} degrees",
    'temperatura.chart.other': "Today's temperature, {count} readings: from {min} to {max} degrees",
  },
);
