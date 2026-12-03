import { signal } from '@angular/core';

/** Languages the app is written in (docs/adr/0054). Italian is the source language. */
export const LANGUAGES = ['it', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

/** What the user picks in Settings: a language, or the phone's language. */
export type LanguageChoice = 'system' | Language;

/** BCP 47 locale for dates and numbers. English uses British conventions: day before month, 24-hour clock. */
const LOCALES: Record<Language, string> = { it: 'it-IT', en: 'en-GB' };

const current = signal<Language>('it');

/** The language shown now. A signal read: templates and `computed` follow the changes. */
export function language(): Language {
  return current();
}

/** The locale for `Intl` formatters, from the current language. */
export function locale(): string {
  return LOCALES[current()];
}

export function setLanguage(next: Language): void {
  current.set(next);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
}

/**
 * The language for a choice. `system` follows the phone: Italian if the first Italian or English entry in its list is
 * Italian, English for any other language.
 */
export function resolveLanguage(choice: LanguageChoice, systemLanguages: readonly string[] = browserLanguages()): Language {
  if (choice !== 'system') {
    return choice;
  }
  for (const tag of systemLanguages) {
    const primary = tag.toLowerCase().split(/[-_]/)[0];
    if (primary === 'it' || primary === 'en') {
      return primary;
    }
  }
  return 'en';
}

export function isLanguageChoice(value: unknown): value is LanguageChoice {
  return value === 'system' || (LANGUAGES as readonly unknown[]).includes(value);
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') {
    return [];
  }
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}
