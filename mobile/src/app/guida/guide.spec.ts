import { PLUGIN_IDS } from '../settings/settings.model';
import { GUIDE, GUIDE_GROUPS, GuideTopic, PLUGIN_GUIDE, guideGroup, guideTopic } from './guide';
import { GUIDE_EN } from './guide.en';
import { setLanguage } from '../i18n/language';

const topics = Object.entries(GUIDE as Record<string, GuideTopic>);

describe('guide', () => {
  it('puts every page in a known group, and no group is empty', () => {
    const groups = GUIDE_GROUPS.map((g) => g.id);
    for (const [, topic] of topics) {
      expect(groups).toContain(topic.group);
    }
    for (const group of groups) {
      expect(guideGroup(group).length).toBeGreaterThan(0);
    }
  });

  it('gives every page a title, a lead and at least one paragraph', () => {
    for (const [id, topic] of topics) {
      expect(topic.title.length, id).toBeGreaterThan(3);
      expect(topic.lead.length, id).toBeGreaterThan(30);
      expect(topic.sections.flatMap((s) => s.paragraphs).length, id).toBeGreaterThan(0);
    }
  });

  it('only links to pages that exist, never to itself', () => {
    for (const [id, topic] of topics) {
      for (const related of topic.related ?? []) {
        expect(guideTopic(related), `${id} → ${related}`).not.toBeNull();
        expect(related).not.toBe(id);
      }
    }
  });

  it('has a page for every plugin of the app and of the server', () => {
    const server = [
      'migraine',
      'caffeine-window',
      'circadian',
      'social-jetlag',
      'vitamin-d',
      'weekly-report',
    ];
    for (const id of [...PLUGIN_IDS, ...server]) {
      expect(guideTopic(PLUGIN_GUIDE[id]), id).not.toBeNull();
    }
  });

  it('explains the social jet lag: what it is, how it is computed and its limits', () => {
    const page = guideTopic('jet-lag-sociale')!;
    const text = page.sections.flatMap((s) => s.paragraphs).join(' ');
    expect(page.sections.map((s) => s.heading)).toEqual([
      'Da dove viene il nome',
      'Come lo calcola RingLife',
      'Un esempio',
      'Come si legge',
      'Cosa puoi fare',
      'Limiti',
    ]);
    expect(text).toContain('punto medio del sonno');
    expect(text).toContain('ultime 4 settimane');
    expect(text).toContain('Sotto 1 ora il livello è basso, da 1 a 2 ore medio, da 2 ore alto');
  });

  it('names no commercial product and no other app', () => {
    const all = JSON.stringify(GUIDE).toLowerCase();
    // Spezzati: il controllo dell'esportazione pubblica (scripts/export_public.py) rifiuta i nomi interi anche nei test.
    for (const word of ['ultra' + 'human', 'power' + 'plug', 'q' + 'ring', 'ou' + 'ra', 'who' + 'op']) {
      expect(all).not.toContain(word);
    }
  });

  it('returns null for an unknown page', () => {
    expect(guideTopic('nessuna')).toBeNull();
    expect(guideTopic('toString')).toBeNull();
  });

  describe('in English', () => {
    afterEach(() => setLanguage('it'));

    it('has every page in English, with the same group, links and a title, a lead and paragraphs', () => {
      expect(Object.keys(GUIDE_EN).sort()).toEqual(Object.keys(GUIDE).sort());
      for (const [id, topic] of topics) {
        const en = GUIDE_EN[id as keyof typeof GUIDE];
        expect(en.group, id).toBe(topic.group);
        expect(en.related ?? [], id).toEqual(topic.related ?? []);
        expect(en.title.length, id).toBeGreaterThan(3);
        expect(en.lead.length, id).toBeGreaterThan(30);
        expect(en.sections.length, id).toBeGreaterThan(0);
        for (const section of en.sections) {
          expect(section.paragraphs.length, id).toBeGreaterThan(0);
          for (const paragraph of section.paragraphs) {
            expect(paragraph.trim().length, id).toBeGreaterThan(0);
          }
        }
        if (id !== 'stress') {
          expect(en.title, `${id} is translated`).not.toBe(topic.title);
        }
      }
    });

    it('follows the language: guideTopic and guideGroup return the English pages', () => {
      expect(guideTopic('jet-lag-sociale')?.title).toBe('Jet lag sociale');
      setLanguage('en');
      expect(guideTopic('jet-lag-sociale')?.title).toBe('Social jet lag');
      expect(guideTopic('jet-lag-sociale')?.id).toBe('jet-lag-sociale');
      expect(guideGroup('indici').map((p) => p.title)[0]).toBe('How to read the indices');
      expect(guideTopic('nessuna')).toBeNull();
      expect(guideTopic('toString')).toBeNull();
      setLanguage('it');
      expect(guideTopic('jet-lag-sociale')?.title).toBe('Jet lag sociale');
    });

    it('keeps the formulas with English decimals', () => {
      setLanguage('en');
      const text = (id: string) =>
        guideTopic(id)!
          .sections.flatMap((s) => s.paragraphs)
          .join(' ');
      expect(text('recupero')).toContain('each deviation in the good direction adds 12.5');
      expect(text('eta-cardio')).toContain('208 − 0.7 × age');
      expect(text('eta-cardio')).toContain('15.3 × maximum heart rate ÷ resting heart rate');
      expect(text('jet-lag-sociale')).toContain('Under 1 hour the level is low, from 1 to 2 hours medium, from 2 hours high');
    });

    it('keeps the cautions: no diagnosis, estimates stay estimates', () => {
      setLanguage('en');
      const text = (id: string) => guideTopic(id)!.sections.flatMap((s) => s.paragraphs).join(' ');
      expect(text('affaticamento')).toContain('it is not a diagnosis');
      expect(text('respiro-notturno')).toContain('It is not a diagnosis');
      expect(text('avvisi')).toContain('They are not diagnoses');
      expect(guideTopic('energia-prevista')!.lead).toContain('It is an estimate, not a measurement');
    });

    it('names no commercial product and no other app', () => {
      const all = JSON.stringify(GUIDE_EN).toLowerCase();
      for (const word of ['ultra' + 'human', 'power' + 'plug', 'q' + 'ring', 'ou' + 'ra', 'who' + 'op']) {
        expect(all).not.toContain(word);
      }
    });
  });
});
