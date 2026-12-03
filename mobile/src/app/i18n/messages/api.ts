import { defineMessages } from '../define';

/** Texts of `app/api/` (docs/adr/0054). Keys start with `api.`. */
export const API = defineMessages(
  {
    'api.error.not-configured': "Inserisci prima l'indirizzo del server.",
    'api.error.not-paired': 'Collega questo telefono al server.',
    'api.error.offline': "Il server non risponde. Controlla l'indirizzo e che il telefono sia sulla rete di casa o su Tailscale.",
    'api.error.unauthorized': 'Accesso rifiutato. Controlla il segreto di registrazione, o collega di nuovo il telefono.',
    'api.error.rejected': 'Il server ha rifiutato la richiesta.',
    'api.error.disabled': "Sul server la registrazione dei telefoni è disattivata: imposta il segreto nelle opzioni dell'app.",
    'api.error.server': 'Il server ha avuto un problema. Riprova tra poco.',
  },
  {
    'api.error.not-configured': 'Enter the server address first.',
    'api.error.not-paired': 'Connect this phone to the server.',
    'api.error.offline': 'The server is not responding. Check the address and that the phone is on your home network or on Tailscale.',
    'api.error.unauthorized': 'Access refused. Check the registration secret, or connect the phone again.',
    'api.error.rejected': 'The server refused the request.',
    'api.error.disabled': "Phone registration is turned off on the server: set the secret in the app's options.",
    'api.error.server': 'The server had a problem. Try again shortly.',
  },
);
