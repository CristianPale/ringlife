import { defineMessages } from '../define';

/** Texts of `app/startup/` (docs/adr/0054). Keys start with `startup.`. */
export const STARTUP = defineMessages(
  {
    'startup.readingRing': "Leggo l'anello…",
    'startup.uploading': 'Invio i dati al server di casa…',
    'startup.syncRingAndServer': "Sincronizzo l'anello e il server di casa…",
    'startup.syncServer': 'Sincronizzo con il server di casa…',
    'startup.skip': 'Salta',
  },
  {
    'startup.readingRing': 'Reading the ring…',
    'startup.uploading': 'Sending the data to your home server…',
    'startup.syncRingAndServer': 'Syncing the ring and your home server…',
    'startup.syncServer': 'Syncing with your home server…',
    'startup.skip': 'Skip',
  },
);
