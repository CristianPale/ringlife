import { TestBed } from '@angular/core/testing';
import { setLanguage } from '../i18n/language';
import { buildTimeline, dayLabel, kindLabel } from './diary-timeline';
import { DiarioPage } from './diario.page';
import { EntrySheetComponent } from './entry-sheet.component';
import { EpisodeCompletionComponent } from './episode-completion.component';
import { EpisodeViewComponent } from './episode-view.component';
import { HeadacheSheetComponent } from './headache-sheet.component';
import { HeadacheService } from './headache.service';
import { EMPTY_DETAILS, HeadacheEpisode } from './headache.model';
import { SYMPTOM_OPTIONS, episodeSummary, timelineText } from './headache-labels';
import { JournalEntry } from './journal.model';
import { CAFFEINE_OPTIONS, ENERGY_OPTIONS, caffeineServing, confirmationText, energyText, journalText } from './journal-labels';
import { JournalService } from './journal.service';
import { NoteSheetComponent } from './note-sheet.component';
import { FakeClock, InMemoryHeadacheRepository, provideDiaryTesting } from './testing';

// The diary in English (docs/adr/0054). The Italian texts stay in the other specs.

function episode(start: Date, end: Date | null, intensity = 6): HeadacheEpisode {
  return {
    id: 'e',
    startedAt: start.toISOString(),
    endedAt: end?.toISOString() ?? null,
    intensity,
    intensityLog: [{ at: start.toISOString(), value: intensity }],
    medicationAt: [],
    details: { ...EMPTY_DETAILS },
    completedAt: null,
  };
}

function configure(now: Date): FakeClock {
  const clock = new FakeClock(now);
  TestBed.configureTestingModule({ providers: provideDiaryTesting(new InMemoryHeadacheRepository(), clock) });
  return clock;
}

const text = (root: HTMLElement, selector: string) => root.querySelector(selector)?.textContent?.trim();

describe('diary in English', () => {
  afterEach(() => setLanguage('it'));

  describe('labels', () => {
    it('writes journal lines, confirmations and choices in English, following the language', () => {
      const coffee: JournalEntry = { id: 'c', at: '2026-11-03T08:00:00.000Z', kind: 'caffeine', drink: 'coffee' };
      const wine: JournalEntry = { id: 'w', at: '2026-11-03T20:00:00.000Z', kind: 'alcohol', drink: 'wine' };
      const energy: JournalEntry = { id: 'n', at: '2026-11-03T10:00:00.000Z', kind: 'energy', level: 4 };
      expect(CAFFEINE_OPTIONS[0].label).toBe('Caffè');

      setLanguage('en');
      expect(journalText(coffee)).toBe('Caffeine · 1 coffee');
      expect(journalText(wine)).toBe('Alcohol · 1 glass of wine');
      expect(journalText(energy)).toBe('Energy · 4 out of 5, high');
      expect(journalText({ id: 'x', at: coffee.at, kind: 'note', text: 'Long day' })).toBe('Note · Long day');
      expect(confirmationText(coffee)).toBe('Caffeine logged: 1 coffee');
      expect(confirmationText(energy)).toBe('Energy logged: 4 out of 5');
      expect(caffeineServing('other')).toBe('1 caffeinated drink');
      expect(energyText(1)).toBe('very low');
      expect(CAFFEINE_OPTIONS.map((o) => o.label)).toEqual(['Coffee', 'Tea', 'Energy drink', 'Other']);
      expect(ENERGY_OPTIONS[4].label).toBe('5 · Very high');
    });

    it('writes the headache summary and the timeline in English', () => {
      setLanguage('en');
      const start = new Date(2026, 10, 3, 7, 44);
      const finished = { ...episode(start, new Date(2026, 10, 3, 8, 56)), medicationAt: [new Date(2026, 10, 3, 7, 58).toISOString()] };
      expect(episodeSummary(finished)).toBe('07:44–08:56 · peak intensity 6 · medication at 07:58');
      expect(episodeSummary({ ...finished, medicationAt: [start.toISOString(), start.toISOString()] })).toContain('2 medications');
      expect(episodeSummary(episode(start, null))).toBe('from 07:44 · peak intensity 6');
      expect(timelineText(episode(start, null, 4))).toBe('Headache · ongoing, intensity 4');
      expect(SYMPTOM_OPTIONS.map((o) => o.label)).toEqual(['Light sensitivity', 'Nausea', 'Sound sensitivity', 'Aura', 'Other']);

      const now = new Date(2026, 10, 3, 20, 30);
      expect(dayLabel(new Date(2026, 10, 3, 1, 0), now)).toBe('Today');
      expect(dayLabel(new Date(2026, 10, 2, 23, 0), now)).toBe('Yesterday');
      expect(dayLabel(new Date(2026, 9, 30, 12, 0), now)).toBe('Friday 30 October');
      expect(kindLabel('note')).toBe('Notes');
      const [day] = buildTimeline([episode(start, new Date(2026, 10, 3, 8, 56))], [], now);
      expect(day.entries[0].text).toBe('Headache · peak intensity 6 · 1 h 12');
    });
  });

  it('shows the Diary tab in English and switches live', async () => {
    configure(new Date(2026, 10, 3, 7, 44));
    await TestBed.inject(HeadacheService).init();
    const journal = TestBed.inject(JournalService);
    await journal.init();
    const fixture = TestBed.createComponent(DiarioPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(text(root, 'h1')).toBe('Diario');

    setLanguage('en');
    fixture.detectChanges();
    expect(text(root, 'h1')).toBe('Diary');
    expect(text(root, '#cronologia')).toBe('History');
    expect(text(root, '.empty')).toBe('Nothing here yet. The headaches, caffeine, alcohol and notes you log appear in this list.');

    await journal.addCaffeine('tea', new Date(2026, 10, 3, 7, 0));
    await journal.addAlcohol('beer', new Date(2026, 10, 3, 7, 10));
    fixture.detectChanges();
    expect(text(root, '.day')).toBe('Today');
    expect(Array.from(root.querySelectorAll('.chip')).map((c) => c.textContent?.trim())).toEqual(['All', 'Caffeine', 'Alcohol']);
  });

  it('shows the entry and note sheets in English', () => {
    configure(new Date(2026, 10, 3, 15, 10));
    setLanguage('en');
    const fixture = TestBed.createComponent(EntrySheetComponent);
    fixture.componentRef.setInput('title', 'Caffeine');
    fixture.componentRef.setInput('question', 'What did you have?');
    fixture.componentRef.setInput('options', CAFFEINE_OPTIONS);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(text(root, '.when')).toBe('Now, at 15:10');
    expect(text(root, '.hint')).toBe('One tap logs one serving. If you had two, log them one after the other.');
    expect(text(root, '.cancel')).toBe('Cancel');
    expect(text(root, '.link')).toBe('Change time');
    root.querySelector<HTMLButtonElement>('.link')!.click();
    fixture.detectChanges();
    expect(text(root, 'label[for="start-time"]')).toBe('What time?');

    const note = TestBed.createComponent(NoteSheetComponent);
    note.detectChanges();
    const noteRoot = note.nativeElement as HTMLElement;
    expect(text(noteRoot, 'h2')).toBe('Note');
    expect(text(noteRoot, 'h3')).toBe('What would you like to note?');
    expect(text(noteRoot, '.save')).toBe('Save');
  });

  it('shows the Log sheet in English, with the start time and the intensity names', () => {
    const clock = configure(new Date(2026, 10, 3, 7, 44));
    setLanguage('en');
    const fixture = TestBed.createComponent(HeadacheSheetComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(text(root, 'h2')).toBe('Headache');
    expect(text(root, '.when')).toBe('Started now, at 07:44');
    expect(text(root, '.question')).toBe('How strong is it? One tap logs it, details later.');
    const levels = Array.from(root.querySelectorAll<HTMLButtonElement>('.level')).map((b) => b.getAttribute('aria-label'));
    expect([levels[0], levels[2], levels[4], levels[9]]).toEqual([
      'Intensity 1, mild',
      'Intensity 3',
      'Intensity 5, moderate',
      'Intensity 10, the worst',
    ]);
    expect(text(root, '.others-title')).toBe('Or log something else');

    // A time chosen after midnight for the evening before.
    clock.advanceMinutes(-7 * 60 - 40);
    root.querySelector<HTMLButtonElement>('.link')!.click();
    fixture.detectChanges();
    expect(text(root, 'label[for="start-time"]')).toBe('What time did it start?');
    const input = root.querySelector<HTMLInputElement>('#start-time')!;
    input.value = '23:30';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(text(root, '.when')).toBe('Started yesterday at 23:30');
  });

  it('shows the completion card and the episode in progress in English', async () => {
    const clock = configure(new Date(2026, 10, 3, 7, 44));
    const service = TestBed.inject(HeadacheService);
    await service.init();
    await service.start(6, clock.now());
    clock.advanceMinutes(42);
    setLanguage('en');

    const view = TestBed.createComponent(EpisodeViewComponent);
    view.detectChanges();
    const viewRoot = view.nativeElement as HTMLElement;
    expect(text(viewRoot, '.label')).toBe('Episode in progress');
    expect(text(viewRoot, 'h1.since')).toBe('Headache started at 07:44.');
    expect(text(viewRoot, '.duration-unit')).toBe('minutes');
    expect(text(viewRoot, '.disclaimer')).toBe(
      'If the pain is different from usual or very strong, contact a doctor. RingLife is not a medical device.',
    );
    await service.addMedication();
    view.detectChanges();
    expect(text(viewRoot, '.note')).toBe('Logged: medication at 08:26');

    clock.advanceMinutes(30);
    await service.finish();
    const card = TestBed.createComponent(EpisodeCompletionComponent);
    card.componentRef.setInput('episode', service.pendingCompletion());
    card.detectChanges();
    const cardRoot = card.nativeElement as HTMLElement;
    expect(text(cardRoot, 'h2')).toBe("Complete this morning's headache");
    expect(Array.from(cardRoot.querySelectorAll('legend')).map((l) => l.textContent?.trim())).toEqual([
      'Symptoms',
      'Where',
      'Did the medication help?',
      'Possible causes (more than one is fine)',
    ]);
    expect(cardRoot.querySelector<HTMLInputElement>('#note')?.placeholder).toBe('Optional');
    expect(text(cardRoot, '.skip')).toBe('Skip');
  });
});
