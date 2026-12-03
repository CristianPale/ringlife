import { Messages } from './define';
import { Language, language, locale } from './language';
import { OGGI } from './messages/oggi';
import { LIVELLA } from './messages/livella';
import { CORPO } from './messages/corpo';
import { BRAND } from './messages/brand';
import { STARTUP } from './messages/startup';
import { PAGES } from './messages/pages';
import { SONNO } from './messages/sonno';
import { INDICI } from './messages/indici';
import { ANDAMENTO } from './messages/andamento';
import { DIARY } from './messages/diary';
import { REPORTS } from './messages/reports';
import { PLUGINS } from './messages/plugins';
import { ONBOARDING } from './messages/onboarding';
import { AVVISI } from './messages/avvisi';
import { SESSION } from './messages/session';
import { MISURA } from './messages/misura';
import { TEMPERATURA } from './messages/temperatura';
import { RING } from './messages/ring';
import { API } from './messages/api';
import { SHARED } from './messages/shared';
import { GUIDA } from './messages/guida';
import { SETTINGS } from './messages/settings';
import { TABS } from './messages/tabs';

export { language, locale, resolveLanguage, setLanguage } from './language';
export type { Language, LanguageChoice } from './language';

/** Every area of the app with its texts. A new area is one file in `messages/` and one entry here. */
const AREAS = [
  TABS,
  SETTINGS,
  OGGI,
  LIVELLA,
  CORPO,
  BRAND,
  STARTUP,
  PAGES,
  SONNO,
  INDICI,
  ANDAMENTO,
  DIARY,
  REPORTS,
  PLUGINS,
  ONBOARDING,
  AVVISI,
  SESSION,
  MISURA,
  TEMPERATURA,
  RING,
  API,
  SHARED,
  GUIDA,
] as const;

type KeysOf<M> = M extends Messages<infer K> ? K : never;
export type MessageKey = KeysOf<(typeof AREAS)[number]>;

/** Keys with a plural form: `<base>.one` and `<base>.other`. */
export type PluralKey = MessageKey extends infer K ? (K extends `${infer B}.one` ? B : never) : never;

export type Params = Readonly<Record<string, string | number>>;

function table(lang: Language): Readonly<Record<string, string>> {
  return Object.assign({}, ...AREAS.map((area) => area[lang]));
}

const TABLES: Readonly<Record<Language, Readonly<Record<string, string>>>> = { it: table('it'), en: table('en') };

/** Every key, once per area: the test checks that no two areas declare the same key. */
export const ALL_KEYS: readonly string[] = AREAS.flatMap((area) => Object.keys(area.it));

/**
 * The text for `key` in the current language, with `{name}` placeholders filled from `params`. It reads the language
 * signal, so a template or `computed` that calls it updates when the language changes.
 */
export function t(key: MessageKey, params?: Params): string {
  const text = TABLES[language()][key] ?? TABLES.it[key] ?? key;
  return params ? fill(text, params) : text;
}

/** Plural text: `<base>.one` or `<base>.other` by the language's rules, with `{count}` filled in. */
export function tp(base: PluralKey, count: number, params?: Params): string {
  const form = new Intl.PluralRules(locale()).select(count) === 'one' ? 'one' : 'other';
  return t(`${base}.${form}` as MessageKey, { count, ...params });
}

function fill(text: string, params: Params): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * A date formatter in the current language. Formatters are cached per locale and options, so callers can keep the
 * options in a module constant and call this at format time.
 */
export function dateFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const loc = locale();
  const key = loc + JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(loc, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * A number with a fixed count of decimals and the language's decimal separator: «36,5» in Italian, «36.5» in
 * English. Use it instead of `toFixed(n).replace('.', ',')`.
 */
export function formatDecimal(value: number, digits = 1): string {
  const text = value.toFixed(digits);
  return language() === 'it' ? text.replace('.', ',') : text;
}
