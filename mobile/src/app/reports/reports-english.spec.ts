import { TestBed } from '@angular/core/testing';
import { MigraineReportData } from '../api/api.model';
import { CredentialsService } from '../api/credentials.service';
import { RingLifeApi } from '../api/ringlife-api';
import { setLanguage } from '../i18n/language';
import { FileShare } from './file-share';
import { MigraineReportComponent } from './migraine-report.component';
import { previewLines } from './report-preview';

// The doctor report preview in English (docs/adr/0054). The Italian texts stay in the other specs.

const DATA: MigraineReportData = {
  from: '2026-08-07',
  to: '2026-11-04',
  days: 90,
  summary: { episodes: 6, headacheDays: 5, peakMax: 8, peakAverage: 6.5, medicationDays: 1, medicationIntakes: 1, averageDurationMin: 125 },
  episodes: Array.from({ length: 6 }, (_, i) => ({
    start: i, end: null, peak: 6, symptoms: [], location: null, medicationCount: 0, medicationHelp: null, causes: [],
  })),
  recurrences: [{ label: 'Short sleep', headacheTriggered: 4, headacheEvaluated: 5, otherTriggered: 3, otherEvaluated: 20 }],
};

describe('reports in English', () => {
  afterEach(() => setLanguage('it'));

  it('writes the preview lines in English, with plurals and the decimal point', () => {
    setLanguage('en');
    expect(previewLines(DATA)).toEqual([
      '6 headaches on 5 days.',
      'Peak intensity 8 out of 10, average peak 6.5 out of 10.',
      'Average duration of finished episodes: 2 h 05 min.',
      '1 medication dose on 1 day.',
      '6 episodes listed, one per line.',
      '1 recurring pattern found, with the caveat that these are coincidences.',
    ]);
    expect(previewLines({ ...DATA, summary: null })).toEqual(['No headaches logged in the last 90 days.']);
    expect(previewLines({ ...DATA, summary: { ...DATA.summary!, episodes: 2, averageDurationMin: null } })).toEqual(
      expect.arrayContaining(['Average duration not available: no finished episodes.', 'Recurring patterns not checked: at least 5 headaches are needed.']),
    );
  });

  it('shows the report card in English and switches live', async () => {
    await TestBed.configureTestingModule({
      imports: [MigraineReportComponent],
      providers: [
        { provide: RingLifeApi, useValue: { getMigraineReportData: vi.fn(async () => DATA), getMigraineReportPdf: vi.fn() } },
        { provide: FileShare, useValue: { save: vi.fn(), share: vi.fn(), remove: vi.fn(), cleanup: vi.fn() } },
        { provide: CredentialsService, useValue: { paired: () => ({ deviceId: 'd', token: 't' }) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(MigraineReportComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.title')?.textContent).toBe('Report per il medico');

    setLanguage('en');
    fixture.detectChanges();
    expect(root.querySelector('.title')?.textContent).toBe('Report for your doctor');
    expect(root.textContent).toContain('It contains no notes, name or other personal data.');
    expect(Array.from(root.querySelectorAll('.chip')).map((c) => c.textContent?.trim())).toEqual(['30 days', '90 days', '180 days']);

    Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.includes('Show preview'))!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('ul')?.getAttribute('aria-label')).toBe('Report contents');
    expect(root.textContent).toContain('RingLife is not a medical device: the report contains no diagnosis and no advice on medication.');
    expect(Array.from(root.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Share PDF')).toBe(true);
  });

  it('asks for a server in English when the phone is not paired', async () => {
    await TestBed.configureTestingModule({
      imports: [MigraineReportComponent],
      providers: [
        { provide: RingLifeApi, useValue: {} },
        { provide: FileShare, useValue: {} },
        { provide: CredentialsService, useValue: { paired: () => null } },
      ],
    }).compileComponents();
    setLanguage('en');
    const fixture = TestBed.createComponent(MigraineReportComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('A connected server is needed: the report is created on the server.');
  });
});
