import { defineMessages } from '../define';

/** Texts of `app/onboarding/`, the first-run wizard (docs/adr/0022, docs/adr/0054). Keys start with `onboarding.`. */
export const ONBOARDING = defineMessages(
  {
    'onboarding.progress': 'Passo {step} di {total}',
    'onboarding.nav': 'Passi',
    'onboarding.back': 'Indietro',
    'onboarding.enter': 'Entra in RingLife',
    'onboarding.start': 'Inizia',
    'onboarding.continue': 'Continua',

    'onboarding.welcome.title': 'Benvenuto',
    'onboarding.welcome.intro':
      'RingLife legge i dati del tuo anello e li trasforma in indici giornalieri: sonno, movimento e recupero, confrontati con la tua media. I dati restano tra il tuo telefono e il tuo server di casa.',
    'onboarding.welcome.time':
      "Ci vogliono pochi minuti: collegheremo il server e l'anello, e faremo una prima lettura di prova.",
    'onboarding.welcome.notice':
      'RingLife non è un dispositivo medico. Gli indici e i suggerimenti non sono diagnosi e non sostituiscono il parere di un medico.',

    'onboarding.server.title': 'Il tuo server',
    'onboarding.server.intro': 'Il server di casa conserva lo storico e calcola gli indici.',
    'onboarding.server.address': 'Indirizzo del server',
    'onboarding.server.placeholder': 'https://ringlife.tuo-nome.ts.net',
    'onboarding.server.invalid': "L'indirizzo non è valido: deve cominciare con https:// o http://.",
    'onboarding.server.check': 'Controlla il server',
    'onboarding.server.ok': 'Il server risponde.',
    'onboarding.server.failed':
      "Il server non risponde. Controlla l'indirizzo e che il telefono sia sulla rete di casa o collegato a Tailscale.",
    'onboarding.server.paired': 'Questo telefono è collegato al server.',
    'onboarding.server.secret': 'Segreto di registrazione',
    'onboarding.server.secretHint': "È la password che hai scelto nelle impostazioni dell'app RingLife sul server.",
    'onboarding.server.pair': 'Collega questo telefono',
    'onboarding.server.secretMissing': 'Inserisci il segreto di registrazione.',

    'onboarding.bluetooth.title': 'Bluetooth',
    'onboarding.bluetooth.intro':
      "L'app parla con l'anello via Bluetooth. Il telefono ti chiederà il permesso: tocca «Consenti» nella finestra che compare.",
    'onboarding.bluetooth.waiting': 'Aspetto la tua risposta…',
    'onboarding.bluetooth.allow': 'Consenti il Bluetooth',
    'onboarding.bluetooth.recheck': 'Controlla di nuovo',
    'onboarding.bluetooth.granted': 'Permesso dato e Bluetooth acceso.',
    'onboarding.bluetooth.denied':
      "Il permesso è negato. Apri le impostazioni dell'app, consenti il Bluetooth, poi torna qui e tocca «Controlla di nuovo».",
    'onboarding.bluetooth.off':
      'Il Bluetooth è spento. Accendilo dal Centro di controllo o dalle impostazioni, poi tocca «Controlla di nuovo».',
    'onboarding.bluetooth.openSettings': 'Apri le impostazioni',

    'onboarding.ring.title': 'Il tuo anello',
    'onboarding.ring.intro':
      "Tieni l'anello carico e vicino al telefono. Se l'hai usato con un'altra app (per esempio l'app del produttore), rimuovilo da lì e chiudila: l'anello parla con un solo telefono alla volta.",
    'onboarding.ring.searching': "Cerco l'anello…",
    'onboarding.ring.search': "Cerca l'anello",
    'onboarding.ring.found': 'Anello trovato. Batteria {percent}%.',

    'onboarding.profile.title': 'Di te e dei tuoi obiettivi',
    'onboarding.profile.intro':
      'Servono a stimare le calorie e a confrontare il tuo sonno con un obiettivo. I campi del profilo sono facoltativi.',
    'onboarding.profile.heading': 'Profilo',
    'onboarding.profile.sex': 'Sesso',
    'onboarding.profile.sex.male': 'Uomo',
    'onboarding.profile.sex.female': 'Donna',
    'onboarding.profile.sex.unspecified': 'Non indicato',
    'onboarding.profile.birthYear': 'Anno di nascita',
    'onboarding.profile.height': 'Altezza (cm)',
    'onboarding.profile.weight': 'Peso (kg)',
    'onboarding.profile.goalsHeading': 'Obiettivi e orari',
    'onboarding.profile.sleepGoal': 'Sonno che vuoi fare',
    'onboarding.profile.steps': 'Passi al giorno',
    'onboarding.profile.bedtime': 'Di solito vai a letto alle',
    'onboarding.profile.wakeTime': 'Di solito ti svegli alle',

    'onboarding.measures.title': "Le misure dell'anello",
    'onboarding.measures.intro':
      "L'anello misura da solo durante il giorno e la notte. Più misure danno indici migliori e consumano più batteria.",
    'onboarding.measures.hr': 'Battito: una misura ogni',
    'onboarding.measures.minutes.one': '{count} minuto',
    'onboarding.measures.minutes.other': '{count} minuti',
    'onboarding.measures.stress': 'Stress',
    'onboarding.measures.stressDescription': 'Una stima di quanto è stata tesa la giornata.',
    'onboarding.measures.spo2': 'Ossigeno nel sangue (SpO2)',
    'onboarding.measures.spo2Description': 'Misurato soprattutto di notte, per il respiro notturno.',
    'onboarding.measures.hrv': 'Variabilità del battito (HRV)',
    'onboarding.measures.hrvDescription':
      "Quanto varia il tempo tra un battito e l'altro: misura il recupero. Soprattutto di notte.",
    'onboarding.measures.temperature': 'Temperatura',
    'onboarding.measures.temperatureDescription':
      'Temperatura della pelle del dito. Conta solo quanto si scosta dalla tua media.',
    'onboarding.measures.hint': "Le scelte si scrivono sull'anello durante la prima lettura.",

    'onboarding.alerts.title': 'Avvisi',
    'onboarding.alerts.intro':
      "RingLife ti avvisa quando un valore è lontano dal tuo solito, o se l'anello non viene letto. Questi sono i predefiniti, con le ore silenziose e le soglie calcolate dai tuoi obiettivi: cambiali qui o più tardi in Impostazioni › Notifiche.",

    'onboarding.test.title': 'Prima lettura',
    'onboarding.test.intro':
      "Leggiamo l'anello e inviamo i dati al server, per controllare che tutto il percorso funzioni.",
    'onboarding.test.reading': 'Sto leggendo…',
    'onboarding.test.syncNow': 'Sincronizza ora',
    'onboarding.test.ok': 'Tutto a posto: {summary}',
    'onboarding.test.summary': '{synced}. {pending}',
    'onboarding.test.summaryBattery': 'batteria {percent}%, {synced}. {pending}',
    'onboarding.test.nothingPending': 'Nessun dato in attesa.',
    'onboarding.test.pending.one': '{count} dati in attesa di invio.',
    'onboarding.test.pending.other': '{count} dati in attesa di invio.',

    'onboarding.hint.server': 'Collega il telefono al server per continuare.',
    'onboarding.hint.bluetooth': 'Consenti il Bluetooth per continuare.',
    'onboarding.hint.ring': "Trova l'anello per continuare.",
    'onboarding.hint.test': 'Per entrare serve una lettura riuscita.',
  },
  {
    'onboarding.progress': 'Step {step} of {total}',
    'onboarding.nav': 'Steps',
    'onboarding.back': 'Back',
    'onboarding.enter': 'Enter RingLife',
    'onboarding.start': 'Start',
    'onboarding.continue': 'Continue',

    'onboarding.welcome.title': 'Welcome',
    'onboarding.welcome.intro':
      "RingLife reads your ring's data and turns it into daily scores: sleep, movement and recovery, compared with your average. The data stays between your phone and your home server.",
    'onboarding.welcome.time':
      "It takes a few minutes: we'll connect the server and the ring, and do a first test reading.",
    'onboarding.welcome.notice':
      "RingLife is not a medical device. The scores and suggestions are not diagnoses and do not replace a doctor's advice.",

    'onboarding.server.title': 'Your server',
    'onboarding.server.intro': 'Your home server keeps the history and calculates the scores.',
    'onboarding.server.address': 'Server address',
    'onboarding.server.placeholder': 'https://ringlife.<your-name>.ts.net',
    'onboarding.server.invalid': 'The address is not valid: it must start with https:// or http://.',
    'onboarding.server.check': 'Check the server',
    'onboarding.server.ok': 'The server responds.',
    'onboarding.server.failed':
      'The server does not respond. Check the address, and that the phone is on the home network or connected to Tailscale.',
    'onboarding.server.paired': 'This phone is connected to the server.',
    'onboarding.server.secret': 'Pairing secret',
    'onboarding.server.secretHint': "It's the password you chose in the settings of the RingLife app on the server.",
    'onboarding.server.pair': 'Connect this phone',
    'onboarding.server.secretMissing': 'Enter the pairing secret.',

    'onboarding.bluetooth.title': 'Bluetooth',
    'onboarding.bluetooth.intro':
      'The app talks to the ring over Bluetooth. The phone will ask for permission: tap “Allow” in the window that appears.',
    'onboarding.bluetooth.waiting': 'Waiting for your answer…',
    'onboarding.bluetooth.allow': 'Allow Bluetooth',
    'onboarding.bluetooth.recheck': 'Check again',
    'onboarding.bluetooth.granted': 'Permission given and Bluetooth on.',
    'onboarding.bluetooth.denied':
      "Permission is denied. Open the app's settings, allow Bluetooth, then come back here and tap “Check again”.",
    'onboarding.bluetooth.off':
      'Bluetooth is off. Turn it on from Control Centre or from Settings, then tap “Check again”.',
    'onboarding.bluetooth.openSettings': 'Open settings',

    'onboarding.ring.title': 'Your ring',
    'onboarding.ring.intro':
      "Keep the ring charged and close to the phone. If you've used it with another app (for example the manufacturer's app), remove it there and close that app: the ring talks to only one phone at a time.",
    'onboarding.ring.searching': 'Looking for the ring…',
    'onboarding.ring.search': 'Find the ring',
    'onboarding.ring.found': 'Ring found. Battery {percent}%.',

    'onboarding.profile.title': 'About you and your goals',
    'onboarding.profile.intro':
      'They are used to estimate calories and to compare your sleep with a goal. The profile fields are optional.',
    'onboarding.profile.heading': 'Profile',
    'onboarding.profile.sex': 'Sex',
    'onboarding.profile.sex.male': 'Man',
    'onboarding.profile.sex.female': 'Woman',
    'onboarding.profile.sex.unspecified': 'Not specified',
    'onboarding.profile.birthYear': 'Year of birth',
    'onboarding.profile.height': 'Height (cm)',
    'onboarding.profile.weight': 'Weight (kg)',
    'onboarding.profile.goalsHeading': 'Goals and times',
    'onboarding.profile.sleepGoal': 'Sleep you want to get',
    'onboarding.profile.steps': 'Steps per day',
    'onboarding.profile.bedtime': 'You usually go to bed at',
    'onboarding.profile.wakeTime': 'You usually wake up at',

    'onboarding.measures.title': "The ring's measurements",
    'onboarding.measures.intro':
      'The ring measures by itself during the day and night. More measurements give better scores and use more battery.',
    'onboarding.measures.hr': 'Heart rate: one measurement every',
    'onboarding.measures.minutes.one': '{count} minute',
    'onboarding.measures.minutes.other': '{count} minutes',
    'onboarding.measures.stress': 'Stress',
    'onboarding.measures.stressDescription': 'An estimate of how tense the day was.',
    'onboarding.measures.spo2': 'Blood oxygen (SpO2)',
    'onboarding.measures.spo2Description': 'Measured mostly at night, for night-time breathing.',
    'onboarding.measures.hrv': 'Heart rate variability (HRV)',
    'onboarding.measures.hrvDescription':
      'How much the time between one heartbeat and the next varies: it measures recovery. Mostly at night.',
    'onboarding.measures.temperature': 'Temperature',
    'onboarding.measures.temperatureDescription':
      'Skin temperature of your finger. Only how far it is from your average counts.',
    'onboarding.measures.hint': 'Your choices are written to the ring during the first reading.',

    'onboarding.alerts.title': 'Alerts',
    'onboarding.alerts.intro':
      "RingLife alerts you when a value is far from your usual, or if the ring isn't read. These are the defaults, with quiet hours and thresholds worked out from your goals: change them here or later in Settings › Notifications.",

    'onboarding.test.title': 'First reading',
    'onboarding.test.intro': "We'll read the ring and send the data to the server, to check that the whole path works.",
    'onboarding.test.reading': 'Reading…',
    'onboarding.test.syncNow': 'Sync now',
    'onboarding.test.ok': 'All good: {summary}',
    'onboarding.test.summary': '{synced}. {pending}',
    'onboarding.test.summaryBattery': 'battery {percent}%, {synced}. {pending}',
    'onboarding.test.nothingPending': 'No data waiting.',
    'onboarding.test.pending.one': '{count} data point waiting to be sent.',
    'onboarding.test.pending.other': '{count} data points waiting to be sent.',

    'onboarding.hint.server': 'Connect the phone to the server to continue.',
    'onboarding.hint.bluetooth': 'Allow Bluetooth to continue.',
    'onboarding.hint.ring': 'Find the ring to continue.',
    'onboarding.hint.test': 'You need a successful reading to enter.',
  },
);
