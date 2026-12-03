import { defineMessages } from '../define';

/**
 * Texts of `app/guida/` (docs/adr/0054): the chrome of the Guide pages. The pages themselves (`guida/guide.ts`) follow
 * in a later step. Keys start with `guida.`.
 */
export const GUIDA = defineMessages(
  {
    'guida.title': 'Guida',
    'guida.back': 'Indietro',
    'guida.backToToday': 'Indietro a Oggi',
    'guida.seeAlso': 'Vedi anche',
    'guida.all': 'Tutta la guida',
    'guida.notFound.title': 'Pagina non trovata',
    'guida.notFound.text': "Questa pagina della guida non c'è.",
    'guida.intro': "Che cosa vuol dire ogni numero dell'app, come si calcola e da dove vengono i dati.",
    'guida.disclaimer': 'RingLife non è un dispositivo medico. Stime e suggerimenti non sono diagnosi.',
    'guida.infoLabel': 'Guida: {title}',
    'guida.group.indici': 'Gli indici',
    'guida.group.misure': "Le misure dell'anello",
    'guida.group.sonno': 'Il sonno',
    'guida.group.plugin': 'I plugin',
    'guida.group.app': "Usare l'app",
  },
  {
    'guida.title': 'Guide',
    'guida.back': 'Back',
    'guida.backToToday': 'Back to Today',
    'guida.seeAlso': 'See also',
    'guida.all': 'The whole guide',
    'guida.notFound.title': 'Page not found',
    'guida.notFound.text': 'This guide page does not exist.',
    'guida.intro': 'What each number in the app means, how it is calculated and where the data comes from.',
    'guida.disclaimer': 'RingLife is not a medical device. Estimates and suggestions are not diagnoses.',
    'guida.infoLabel': 'Guide: {title}',
    'guida.group.indici': 'The indices',
    'guida.group.misure': "The ring's measurements",
    'guida.group.sonno': 'Sleep',
    'guida.group.plugin': 'Plugins',
    'guida.group.app': 'Using the app',
  },
);
