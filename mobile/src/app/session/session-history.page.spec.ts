import { ComponentRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { setLanguage } from '../i18n/language';
import { SessionDetailPage } from './session-detail.page';
import { SessionHistoryPage } from './session-history.page';
import { SessionHistoryService } from './session-history.service';

describe('session history pages', () => {
  afterEach(() => setLanguage('it'));

  async function setup(): Promise<string> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const saved = await TestBed.inject(SessionHistoryService).add(
      'allenamento',
      Date.now() - 3_600_000,
      120_000,
      [
        { t: 0, bpm: 110 },
        { t: 60_000, bpm: 130 },
      ],
      { activity: 'bici', recovery: { end: 130, after: 110 } },
    );
    return saved!.id;
  }

  it('lists the sessions in Italian', async () => {
    await setup();
    const fixture = TestBed.createComponent(SessionHistoryPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toBe('Le tue sessioni');
    expect(root.querySelector('.name')?.textContent).toBe('Allenamento');
  });

  it('lists the sessions and the weeks in English', async () => {
    await setup();
    setLanguage('en');
    const fixture = TestBed.createComponent(SessionHistoryPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toBe('Your sessions');
    expect(root.querySelector('.name')?.textContent).toBe('Workout');
    expect(root.querySelector('.summary')?.textContent).toMatch(/^Cycling, 2 min · average \d+, max 130$/);
    expect(root.querySelector('app-week-minutes li:last-child')?.getAttribute('aria-label')).toBe('This week: 2 minutes');
  });

  it('shows one session in English', async () => {
    const id = await setup();
    setLanguage('en');
    const fixture = TestBed.createComponent(SessionDetailPage);
    (fixture.componentRef as ComponentRef<SessionDetailPage>).setInput('id', id);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toBe('Workout');
    expect(Array.from(root.querySelectorAll('dt')).map((d) => d.textContent)).toContain('Duration');
    expect(root.querySelector('.recovery')?.textContent).toBe('Heart rate recovery. Down 20 beats in a minute, from 130 to 110.');
    expect(root.querySelector('.remove')?.textContent).toBe('Delete this session');
    expect(root.textContent).toContain('RingLife is not a medical device.');
  });
});
