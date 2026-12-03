import { Language } from './language';

/** The texts of one area of the app, in every language. */
export type Messages<K extends string> = Readonly<Record<Language, Readonly<Record<K, string>>>>;

/**
 * Declares the texts of one area. Italian sets the keys; English must have exactly the same keys, or the build fails.
 *
 * Placeholders are written `{name}` and filled by `t()`. Plurals use two keys, `<base>.one` and `<base>.other`,
 * picked by `tp()`.
 */
export function defineMessages<const K extends string>(it: Record<K, string>, en: NoInfer<Record<K, string>>): Messages<K> {
  return { it, en };
}
