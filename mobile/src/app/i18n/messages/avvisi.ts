import { defineMessages } from '../define';

/**
 * Texts of `app/avvisi/` (docs/adr/0054). Keys start with `avvisi.`. Alert titles and bodies, rule names and the
 * metrics catalogue come written by the server: only the texts the app writes itself are here.
 */
export const AVVISI = defineMessages(
  {
    // Elenco degli avvisi
    'avvisi.back': 'Indietro',
    'avvisi.title': 'Avvisi',
    'avvisi.intro': "Quando un valore è lontano dal tuo solito, o qualcosa non va con l'anello o il server.",
    'avvisi.serviceList': 'Anello e server',
    'avvisi.empty': 'Nessun avviso negli ultimi 30 giorni.',
    'avvisi.settingsLink': 'Impostazioni degli avvisi',
    'avvisi.disclaimer':
      'RingLife non è un dispositivo medico. Gli avvisi confrontano i tuoi valori con il tuo solito: non sono diagnosi.',

    // Etichette delle scelte
    'avvisi.sensitivity.sensibile': 'Sensibile',
    'avvisi.sensitivity.normale': 'Normale',
    'avvisi.sensitivity.grandi': 'Solo grandi scostamenti',
    'avvisi.delivery.notifica': 'Notifica',
    'avvisi.delivery.importante': 'Notifica importante',
    'avvisi.delivery.elenco': "Solo nell'elenco",
    'avvisi.comparison.above_average': 'Sopra la tua media',
    'avvisi.comparison.below_average': 'Sotto la tua media',
    'avvisi.comparison.above': 'Sopra un valore',
    'avvisi.comparison.below': 'Sotto un valore',
    'avvisi.level.attenzione': 'Attenzione',
    'avvisi.level.alto': 'Alto',
    'avvisi.lock.breve': 'Il problema in breve',
    'avvisi.lock.generico': 'Generico',

    // Nome di un avviso tuo, come lo scrive il server (docs/adr/0046)
    'avvisi.rule.name': '{metric} {what}{streak}',
    'avvisi.rule.aboveAverage': 'sopra la tua media di {amount} {deviations}',
    'avvisi.rule.belowAverage': 'sotto la tua media di {amount} {deviations}',
    'avvisi.rule.deviations.one': 'scostamento',
    'avvisi.rule.deviations.other': 'scostamenti',
    'avvisi.rule.above': 'sopra {value}',
    'avvisi.rule.below': 'sotto {value}',
    'avvisi.rule.unit.resting_hr': '{value} battiti al minuto',
    'avvisi.rule.unit.hrv': '{value} ms',
    'avvisi.rule.unit.sleep_debt': '{value} ore',
    'avvisi.rule.streakDays': ' per {days} giorni di fila',
    'avvisi.rule.streakNights': ' per {days} notti di fila',

    // Impostazioni degli avvisi
    'avvisi.settings.general': 'Per tutti gli avvisi',
    'avvisi.settings.quietFrom': 'Ore silenziose dalle',
    'avvisi.settings.quietTo': 'alle',
    'avvisi.settings.quietHint': 'Nelle ore silenziose le notifiche aspettano: arrivano alla fine.',
    'avvisi.settings.lockScreen': 'Testo sulla schermata bloccata',
    'avvisi.settings.homeAssistant': 'Anche in Home Assistant',
    'avvisi.settings.homeAssistantDescription':
      "Un'entità con quanti avvisi non hai visto e l'ultimo. Le notifiche di Home Assistant passano da servizi esterni.",
    'avvisi.settings.rules': 'Gli avvisi',
    'avvisi.settings.usesAverage': "Confronta con la tua media: parte dall'ottava notte.",
    'avvisi.settings.optionsOf': 'Opzioni di {name}',
    'avvisi.settings.sensitivity': 'Sensibilità',
    'avvisi.settings.sensitivityOf': 'Sensibilità di {name}',
    'avvisi.settings.daysInRow': 'Giorni di fila',
    'avvisi.settings.nightsInRow': 'Notti di fila',
    'avvisi.settings.threshold': 'Soglia, {unit}',
    'avvisi.settings.thresholdRange': 'La soglia va da {min} a {max} {unit}.',
    'avvisi.settings.delivery': 'Come arriva',
    'avvisi.settings.deliveryOf': 'Come arriva {name}',
    'avvisi.settings.deliveryNew': 'Come arriva il nuovo avviso',
    'avvisi.settings.importantHint': 'Passa la modalità Full immersion.',
    'avvisi.settings.yours': 'I tuoi avvisi',
    'avvisi.settings.remove': 'Togli',
    'avvisi.settings.removeLabel': "Togli l'avviso: {name}",
    'avvisi.settings.customEmpty':
      'Costruisci un avviso da una misura: per esempio «Passi sotto 3.000 per 3 giorni di fila».',
    'avvisi.settings.newAlert': 'Nuovo avviso',
    'avvisi.settings.metric': 'Misura',
    'avvisi.settings.comparison': 'Confronto',
    'avvisi.settings.level': 'Livello',
    'avvisi.settings.deviations': 'Scostamenti dalla tua media',
    'avvisi.settings.value': 'Valore',
    'avvisi.settings.valueUnit': 'Valore, {unit}',
    'avvisi.settings.valueRange': 'Il valore va da {min} a {max}, a passi di {step}.',
    'avvisi.settings.create': "Crea l'avviso",
    'avvisi.settings.cancel': 'Annulla',
    'avvisi.settings.add': 'Aggiungi un avviso',
    'avvisi.settings.maxCustom': 'Al massimo {max} avvisi tuoi: togline uno per aggiungerne un altro.',
    'avvisi.settings.customLevelHigh': 'Livello alto',
    'avvisi.settings.customLevelCaution': 'Livello attenzione',
    'avvisi.settings.customSummary': '{level}. {delivery}.',
    'avvisi.settings.loading': 'Carico gli avvisi dal server…',
    'avvisi.settings.connect': 'Collega il telefono al server di casa per scegliere gli avvisi.',
    'avvisi.settings.notSaved': 'Non salvato: il server di casa non risponde o ha rifiutato il valore.',
    'avvisi.settings.push': 'Notifiche dal server di casa',
    'avvisi.settings.pushOff': 'Disattiva',
    'avvisi.settings.pushOn': 'Attiva',
    'avvisi.settings.phone': 'Dal telefono',
    'avvisi.settings.ringWatch': 'Anello non letto da 24 ore',
    'avvisi.settings.ringWatchDescription':
      "Una notifica se per un giorno nessuno legge l'anello, anche con l'app chiusa.",
    'avvisi.settings.batteryHint': "Gli avvisi della batteria dell'anello sono in Impostazioni › Anello.",

    // Stato delle push (docs/adr/0047)
    'avvisi.push.notConfigured':
      "Su questo iPhone non sono ancora disponibili: manca la configurazione di Apple nell'app. Finché manca, gli avvisi arrivano quando l'app legge l'anello.",
    'avvisi.push.denied': "Le notifiche di RingLife sono spente nelle Impostazioni dell'iPhone.",
    'avvisi.push.unsupported': "Disponibili solo nell'app sull'iPhone.",
    'avvisi.push.offline': 'Non salvato: il server di casa non risponde.',
    'avvisi.push.failed': 'Non riuscito: riprova più tardi.',
    'avvisi.push.off': "Spente: gli avvisi arrivano quando l'app legge l'anello, all'apertura o in background.",
    'avvisi.push.noServerKey':
      "Il server di casa non ha ancora la chiave di Apple: finché manca, gli avvisi arrivano quando l'app legge l'anello.",
    'avvisi.push.on':
      "Attive: ogni avviso arriva appena il server lo calcola, anche con l'app chiusa. Apple vede solo «Avviso di RingLife»: il testo vero è cifrato e lo legge solo il telefono.{error}",
    'avvisi.push.lastError': ' Ultimo invio non riuscito: {error}.',

    // Avvisi di servizio del telefono
    'avvisi.service.days.one': '{count} giorno',
    'avvisi.service.days.other': '{count} giorni',
    'avvisi.service.queueStuck': "Dati dell'anello non inviati da {days}",
    'avvisi.service.queueStuckBody':
      'Restano sul telefono e partono appena il server di casa risponde. Controlla Tailscale e il server.',
    'avvisi.service.unreachable': 'Server di casa non raggiungibile',
    'avvisi.service.unreachableFor': 'Server di casa non raggiungibile da {days}',
    'avvisi.service.unreachableBody':
      "Gli indici restano quelli dell'ultimo scaricamento. Controlla Tailscale e il server di casa.",

    // Notifiche locali degli avvisi
    'avvisi.notify.generic': 'Un nuovo avviso.',
    'avvisi.notify.many': '{count} avvisi',
    'avvisi.notify.manyOffline': 'Mentre il server non rispondeva: {count} avvisi',
    'avvisi.notify.manyGeneric': '{count} nuovi avvisi.',
    'avvisi.notify.day': 'il {day}',
    'avvisi.notify.daysOne': '{first}',
    'avvisi.notify.daysMany': '{list} e {last}',
  },
  {
    // Alerts list
    'avvisi.back': 'Back',
    'avvisi.title': 'Alerts',
    'avvisi.intro': 'When a value is far from your usual, or something is wrong with the ring or the server.',
    'avvisi.serviceList': 'Ring and server',
    'avvisi.empty': 'No alerts in the last 30 days.',
    'avvisi.settingsLink': 'Alert settings',
    'avvisi.disclaimer':
      'RingLife is not a medical device. Alerts compare your values with your usual: they are not diagnoses.',

    // Choice labels
    'avvisi.sensitivity.sensibile': 'Sensitive',
    'avvisi.sensitivity.normale': 'Normal',
    'avvisi.sensitivity.grandi': 'Only large deviations',
    'avvisi.delivery.notifica': 'Notification',
    'avvisi.delivery.importante': 'Important notification',
    'avvisi.delivery.elenco': 'Only in the list',
    'avvisi.comparison.above_average': 'Above your average',
    'avvisi.comparison.below_average': 'Below your average',
    'avvisi.comparison.above': 'Above a value',
    'avvisi.comparison.below': 'Below a value',
    'avvisi.level.attenzione': 'Caution',
    'avvisi.level.alto': 'High',
    'avvisi.lock.breve': 'The problem in brief',
    'avvisi.lock.generico': 'Generic',

    // Name of one of your alerts, as the server writes it (docs/adr/0046)
    'avvisi.rule.name': '{metric} {what}{streak}',
    'avvisi.rule.aboveAverage': 'above your average by {amount} {deviations}',
    'avvisi.rule.belowAverage': 'below your average by {amount} {deviations}',
    'avvisi.rule.deviations.one': 'deviation',
    'avvisi.rule.deviations.other': 'deviations',
    'avvisi.rule.above': 'above {value}',
    'avvisi.rule.below': 'below {value}',
    'avvisi.rule.unit.resting_hr': '{value} beats per minute',
    'avvisi.rule.unit.hrv': '{value} ms',
    'avvisi.rule.unit.sleep_debt': '{value} hours',
    'avvisi.rule.streakDays': ' for {days} days in a row',
    'avvisi.rule.streakNights': ' for {days} nights in a row',

    // Alert settings
    'avvisi.settings.general': 'For all alerts',
    'avvisi.settings.quietFrom': 'Quiet hours from',
    'avvisi.settings.quietTo': 'to',
    'avvisi.settings.quietHint': 'During quiet hours notifications wait: they arrive when the quiet hours end.',
    'avvisi.settings.lockScreen': 'Text on the lock screen',
    'avvisi.settings.homeAssistant': 'Also in Home Assistant',
    'avvisi.settings.homeAssistantDescription':
      "An entity with how many alerts you haven't seen and the latest one. Home Assistant notifications go through external services.",
    'avvisi.settings.rules': 'The alerts',
    'avvisi.settings.usesAverage': 'Compares with your average: starts from the eighth night.',
    'avvisi.settings.optionsOf': 'Options for {name}',
    'avvisi.settings.sensitivity': 'Sensitivity',
    'avvisi.settings.sensitivityOf': 'Sensitivity for {name}',
    'avvisi.settings.daysInRow': 'Days in a row',
    'avvisi.settings.nightsInRow': 'Nights in a row',
    'avvisi.settings.threshold': 'Threshold, {unit}',
    'avvisi.settings.thresholdRange': 'The threshold goes from {min} to {max} {unit}.',
    'avvisi.settings.delivery': 'How it arrives',
    'avvisi.settings.deliveryOf': 'How {name} arrives',
    'avvisi.settings.deliveryNew': 'How the new alert arrives',
    'avvisi.settings.importantHint': 'It breaks through Focus.',
    'avvisi.settings.yours': 'Your alerts',
    'avvisi.settings.remove': 'Remove',
    'avvisi.settings.removeLabel': 'Remove the alert: {name}',
    'avvisi.settings.customEmpty':
      'Build an alert from a measurement: for example “Steps below 3,000 for 3 days in a row”.',
    'avvisi.settings.newAlert': 'New alert',
    'avvisi.settings.metric': 'Measurement',
    'avvisi.settings.comparison': 'Comparison',
    'avvisi.settings.level': 'Level',
    'avvisi.settings.deviations': 'Deviations from your average',
    'avvisi.settings.value': 'Value',
    'avvisi.settings.valueUnit': 'Value, {unit}',
    'avvisi.settings.valueRange': 'The value goes from {min} to {max}, in steps of {step}.',
    'avvisi.settings.create': 'Create the alert',
    'avvisi.settings.cancel': 'Cancel',
    'avvisi.settings.add': 'Add an alert',
    'avvisi.settings.maxCustom': 'At most {max} alerts of your own: remove one to add another.',
    'avvisi.settings.customLevelHigh': 'High level',
    'avvisi.settings.customLevelCaution': 'Caution level',
    'avvisi.settings.customSummary': '{level}. {delivery}.',
    'avvisi.settings.loading': 'Loading alerts from the server…',
    'avvisi.settings.connect': 'Connect the phone to your home server to choose alerts.',
    'avvisi.settings.notSaved': 'Not saved: the home server is not responding or refused the value.',
    'avvisi.settings.push': 'Notifications from your home server',
    'avvisi.settings.pushOff': 'Turn off',
    'avvisi.settings.pushOn': 'Turn on',
    'avvisi.settings.phone': 'From the phone',
    'avvisi.settings.ringWatch': 'Ring not read for 24 hours',
    'avvisi.settings.ringWatchDescription':
      'A notification if nothing reads the ring for a day, even with the app closed.',
    'avvisi.settings.batteryHint': 'Ring battery alerts are in Settings › Ring.',

    // Push status (docs/adr/0047)
    'avvisi.push.notConfigured':
      "Not available on this iPhone yet: the app is missing Apple's configuration. Until then, alerts arrive when the app reads the ring.",
    'avvisi.push.denied': "RingLife notifications are turned off in the iPhone's Settings.",
    'avvisi.push.unsupported': 'Only available in the app on the iPhone.',
    'avvisi.push.offline': 'Not saved: the home server is not responding.',
    'avvisi.push.failed': "Didn't work: try again later.",
    'avvisi.push.off': 'Off: alerts arrive when the app reads the ring, when it opens or in the background.',
    'avvisi.push.noServerKey':
      "The home server doesn't have Apple's key yet: until it does, alerts arrive when the app reads the ring.",
    'avvisi.push.on':
      'On: each alert arrives as soon as the server calculates it, even with the app closed. Apple only sees “RingLife alert”: the real text is encrypted and only the phone reads it.{error}',
    'avvisi.push.lastError': ' Last send failed: {error}.',

    // Phone service alerts
    'avvisi.service.days.one': '{count} day',
    'avvisi.service.days.other': '{count} days',
    'avvisi.service.queueStuck': 'Ring data not sent for {days}',
    'avvisi.service.queueStuckBody':
      'It stays on the phone and is sent as soon as the home server responds. Check Tailscale and the server.',
    'avvisi.service.unreachable': 'Home server unreachable',
    'avvisi.service.unreachableFor': 'Home server unreachable for {days}',
    'avvisi.service.unreachableBody':
      'The scores stay as they were at the last download. Check Tailscale and your home server.',

    // Local alert notifications
    'avvisi.notify.generic': 'A new alert.',
    'avvisi.notify.many': '{count} alerts',
    'avvisi.notify.manyOffline': 'While the server was not responding: {count} alerts',
    'avvisi.notify.manyGeneric': '{count} new alerts.',
    'avvisi.notify.day': '{day}',
    'avvisi.notify.daysOne': 'on the {first}',
    'avvisi.notify.daysMany': 'on the {list} and {last}',
  },
);
