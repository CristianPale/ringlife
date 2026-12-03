import { afterEach, describe, expect, it } from 'vitest';
import { ALL_KEYS, dateFormat, formatDecimal, language, resolveLanguage, setLanguage, t } from './i18n';

describe('i18n', () => {
  afterEach(() => setLanguage('it'));

  it('starts in Italian and switches to English', () => {
    expect(language()).toBe('it');
    expect(t('tabs.oggi')).toBe('Oggi');
    setLanguage('en');
    expect(t('tabs.oggi')).toBe('Today');
    expect(document.documentElement.lang).toBe('en');
  });

  it('fills placeholders and leaves unknown ones alone', () => {
    expect(t('settings.summary.plugins', { enabled: 3, total: 8 })).toBe('3 accesi su 8');
    expect(t('settings.summary.plugins', { enabled: 3 })).toBe('3 accesi su {total}');
  });

  it('declares every key in one area only', () => {
    expect(new Set(ALL_KEYS).size).toBe(ALL_KEYS.length);
  });

  it('formats dates in the current language', () => {
    const options = { day: 'numeric', month: 'long', timeZone: 'UTC' } as const;
    const date = Date.UTC(2026, 11, 2);
    expect(dateFormat(options).format(date)).toBe('2 dicembre');
    setLanguage('en');
    expect(dateFormat(options).format(date)).toBe('2 December');
  });

  it('writes decimals with the language separator', () => {
    expect(formatDecimal(36.54)).toBe('36,5');
    expect(formatDecimal(-0.25, 2)).toBe('-0,25');
    setLanguage('en');
    expect(formatDecimal(36.54)).toBe('36.5');
  });

  describe('resolveLanguage', () => {
    it('keeps an explicit choice', () => {
      expect(resolveLanguage('en', ['it-IT'])).toBe('en');
      expect(resolveLanguage('it', ['en-US'])).toBe('it');
    });

    it('follows the first Italian or English entry of the phone', () => {
      expect(resolveLanguage('system', ['it-IT', 'en-US'])).toBe('it');
      expect(resolveLanguage('system', ['de-DE', 'en-GB', 'it-IT'])).toBe('en');
      expect(resolveLanguage('system', ['fr-FR', 'it_CH'])).toBe('it');
    });

    it('falls back to English for other languages', () => {
      expect(resolveLanguage('system', ['de-DE'])).toBe('en');
      expect(resolveLanguage('system', [])).toBe('en');
    });
  });
});
