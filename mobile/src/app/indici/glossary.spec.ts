import { setLanguage } from '../i18n/language';
import { GLOSSARY } from './glossary';
import { RECOVERY_WEIGHTS } from './recupero.model';

describe('glossary', () => {
  it('explains every Recupero signal', () => {
    for (const id of Object.keys(RECOVERY_WEIGHTS)) {
      expect((GLOSSARY as Record<string, { help: string }>)[id]?.help.length).toBeGreaterThan(20);
    }
  });

  it('spells out the acronym when the label is one', () => {
    expect(GLOSSARY.hrv.fullName).toBe('Variabilità della frequenza cardiaca');
  });

  it('explains the units it uses', () => {
    expect(GLOSSARY.hrv.help).toContain('(ms)');
    expect(GLOSSARY['hr-riposo'].help).toContain('(bpm)');
  });

  describe('in English', () => {
    afterEach(() => setLanguage('it'));

    it('follows the language chosen, without reloading', () => {
      const entry = GLOSSARY.hrv;
      setLanguage('en');
      expect(entry.fullName).toBe('Heart rate variability');
      expect(entry.help).toContain('in milliseconds (ms)');
      expect(GLOSSARY['hr-riposo'].help).toContain('beats per minute (bpm)');
      expect(GLOSSARY.vo2max.help).toContain('millilitres');
      setLanguage('it');
      expect(entry.fullName).toBe('Variabilità della frequenza cardiaca');
    });

    it('explains every entry and spells out every acronym', () => {
      setLanguage('en');
      for (const entry of Object.values(GLOSSARY) as { fullName?: string; help: string }[]) {
        expect(entry.help).not.toMatch(/^indici\./);
        expect(entry.help.length).toBeGreaterThan(20);
        if ('fullName' in entry) {
          expect(entry.fullName).not.toMatch(/^indici\./);
        }
      }
    });
  });
});
