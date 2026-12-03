import { serverNoteText, syncedText } from './ring-status';
import { setLanguage } from '../i18n/language';

describe('syncedText', () => {
  const now = new Date('2026-11-05T12:00:00Z');

  it('says the time on the same day', () => {
    expect(syncedText(new Date('2026-11-05T06:41:00Z').getTime(), now)).toBe('Sincronizzato alle 07:41');
  });

  it('says yesterday', () => {
    expect(syncedText(new Date('2026-11-04T21:10:00Z').getTime(), now)).toBe('Sincronizzato ieri alle 22:10');
  });

  it('says the date for older readings', () => {
    expect(syncedText(new Date('2026-11-01T21:10:00Z').getTime(), now)).toBe('Sincronizzato il 1 novembre alle 22:10');
  });

  describe('in English', () => {
    afterEach(() => setLanguage('it'));

    it('says when it synced, and what the server note says, in English', () => {
      setLanguage('en');
      expect(syncedText(new Date('2026-11-05T06:41:00Z').getTime(), now)).toBe('Synced at 07:41');
      expect(syncedText(new Date('2026-11-04T21:10:00Z').getTime(), now)).toBe('Synced yesterday at 22:10');
      expect(syncedText(new Date('2026-11-01T21:10:00Z').getTime(), now)).toBe('Synced on 1 November at 22:10');
      expect(serverNoteText(new Date('2026-11-04T21:10:00Z').getTime(), now)).toBe(
        'Home server unreachable: data downloaded yesterday at 22:10.',
      );
      expect(serverNoteText(null, now)).toBe('Home server unreachable: no data saved on the phone.');
    });
  });
});
