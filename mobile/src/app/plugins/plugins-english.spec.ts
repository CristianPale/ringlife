import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CredentialsRepository } from '../api/credentials.repository';
import { CredentialsService } from '../api/credentials.service';
import { InMemoryCredentialsRepository } from '../api/testing';
import { HeadacheService } from '../diary/headache.service';
import { FakeClock, InMemoryHeadacheRepository, InMemoryJournalRepository, provideDiaryTesting } from '../diary/testing';
import { setLanguage } from '../i18n/language';
import { DEFAULT_SETTINGS } from '../settings/settings.model';
import { SettingsRepository } from '../settings/settings.repository';
import { SettingsService } from '../settings/settings.service';
import { InMemorySettingsRepository } from '../settings/testing';
import { energyLine } from './energy-curve';
import { LINKED_PARAMS } from './linked-params';
import { PluginCardComponent } from './plugin-card.component';
import { PluginConfigComponent } from './plugin-config.component';
import { CurveCard, PluginCard, PluginView } from './plugin.model';
import { PluginPage } from './plugin.page';
import { PluginsService } from './plugins.service';

// The plugin pages in English (docs/adr/0054): only the app's own texts. Cards and labels come from the server.

const URL = 'https://ringlife.example.net';

const CURVE: CurveCard = {
  type: 'curve',
  title: 'Energia prevista di oggi',
  fromMin: 420,
  stepMin: 15,
  points: [40, 60, 50, 80, 70],
  marks: [
    { min: 465, label: 'Picco' },
    { min: 450, label: 'Calo' },
  ],
  caption: null,
};

function providers() {
  return [
    provideRouter([]),
    ...provideDiaryTesting(new InMemoryHeadacheRepository(), new FakeClock(new Date(2026, 10, 14, 9, 0)), new InMemoryJournalRepository()),
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: SettingsRepository, useValue: new InMemorySettingsRepository({ ...DEFAULT_SETTINGS, serverUrl: URL }) },
    { provide: CredentialsRepository, useValue: new InMemoryCredentialsRepository() },
  ];
}

describe('plugins in English', () => {
  afterEach(() => setLanguage('it'));

  it('writes the energy line in English, with server labels in either language', () => {
    setLanguage('en');
    expect(energyLine(CURVE, 435)).toBe('Energy now 60 out of 100 · dip around 07:30');
    expect(energyLine(CURVE, 460)).toBe('Energy now 80 out of 100 · picco at 07:45');
    expect(energyLine(CURVE, 475)).toBe('Energy now 70 out of 100 · falling towards evening');
    const english: CurveCard = { ...CURVE, marks: [{ min: 465, label: 'Peak' }, { min: 450, label: 'Dip' }] };
    expect(energyLine(english, 300)).toBe('Today: dip around 07:30, peak at 07:45');
    expect(energyLine(english, 600)).toBe("Today's energy: peak at 07:45");
    expect(energyLine({ ...CURVE, marks: [] }, 300)).toBe('Predicted energy from waking');
    expect(energyLine({ ...CURVE, marks: [] }, 600)).toBe("Today's energy");
  });

  it('gives the text alternatives of the generic cards in English', () => {
    setLanguage('en');
    const render = (card: PluginCard) => {
      const fixture = TestBed.createComponent(PluginCardComponent);
      fixture.componentRef.setInput('card', card);
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector('svg')?.getAttribute('aria-label');
    };
    expect(render({ type: 'trend', title: 'Steps', points: [1000, null, 3000], unit: 'steps', caption: null })).toBe('From 1000 to 3000 steps');
    expect(render({ type: 'trend', title: 'Steps', points: [1000, 3000], unit: null, caption: null })).toBe('From 1000 to 3000');
    expect(render({ type: 'trend', title: 'Steps', points: [null], unit: null, caption: null })).toBe('No data');
    expect(render({ ...CURVE, points: [30, 60, 70], marks: [{ min: 435, label: 'Peak' }] })).toBe('From 30 to 70 out of 100, peak at 07:15.');
    expect(render({ ...CURVE, points: [30, 60, 70], marks: [] })).toBe('From 30 to 70 out of 100.');
  });

  it('shows the migraine page chrome in English and switches live', async () => {
    await TestBed.configureTestingModule({ imports: [PluginPage], providers: providers() }).compileComponents();
    await TestBed.inject(SettingsService).init();
    await TestBed.inject(CredentialsService).init();
    await TestBed.inject(HeadacheService).init();
    const fixture = TestBed.createComponent(PluginPage);
    fixture.componentRef.setInput('id', 'migraine');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1.title')?.textContent?.trim()).toBe('Emicrania');

    setLanguage('en');
    fixture.detectChanges();
    expect(root.querySelector('h1.title')?.textContent?.trim()).toBe('Migraine');
    expect(root.querySelector('.empty')?.textContent).toContain('No results yet.');
    expect(Array.from(root.querySelectorAll('th')).map((th) => th.textContent?.trim())).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(root.querySelector('#mese')?.textContent).toBe('November 2026');
    expect(root.querySelector('caption')?.textContent).toBe('Days with a headache in November 2026');
    expect(Array.from(root.querySelectorAll('dt')).map((dt) => dt.textContent)).toEqual(['Headaches', 'Days with medication', 'Average duration']);
    expect(root.querySelector('#modello')?.textContent).toBe('Estimation model');
    expect(root.querySelector('.note')?.textContent).toBe('0 of 20 headaches logged.');
    expect(root.querySelector('.settings-link')?.textContent).toBe('Plugin settings');
    expect(root.querySelector('.disclaimer')?.textContent).toBe('RingLife is not a medical device. Estimates and suggestions are not diagnoses.');
  });

  it('names an unknown plugin without a manifest in English', async () => {
    await TestBed.configureTestingModule({ imports: [PluginPage], providers: providers() }).compileComponents();
    await TestBed.inject(SettingsService).init();
    setLanguage('en');
    const fixture = TestBed.createComponent(PluginPage);
    fixture.componentRef.setInput('id', 'vitamin-d');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1.title')?.textContent?.trim()).toBe('Vitamin D');
    fixture.componentRef.setInput('id', 'unknown');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1.title')?.textContent?.trim()).toBe('Plugin');
  });

  it('draws the settings form chrome in English, with linked parameters and errors that follow the language', async () => {
    TestBed.configureTestingModule({ providers: providers() });
    const http = TestBed.inject(HttpTestingController);
    await TestBed.inject(SettingsService).init();
    const view: PluginView = {
      manifest: {
        id: 'migraine',
        name: 'Migraine',
        description: '',
        version: '1',
        requires: [],
        config: [
          { key: 'sleepHours', label: 'Short sleep below', type: 'INT', defaultValue: 6, min: 3, max: 9 },
          { key: 'sleepGoalHours', label: 'Sleep goal', type: 'INT', defaultValue: 8, min: 5, max: 10 },
        ],
      },
      enabled: true,
      config: { sleepHours: 6 },
      result: null,
    };
    TestBed.inject(PluginsService).views.set([view]);
    const fixture = TestBed.createComponent(PluginConfigComponent);
    fixture.componentRef.setInput('plugin', view);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(LINKED_PARAMS['wakeTime'].source).toBe('Obiettivi › Risveglio');

    setLanguage('en');
    fixture.detectChanges();
    expect(LINKED_PARAMS['wakeTime'].source).toBe('Goals › Wake-up');
    expect(root.querySelector('summary')?.textContent).toBe('Thresholds and settings');
    expect(root.querySelector('.value')?.textContent).toBe('8 hours');
    expect(root.querySelector('.source span')?.textContent).toBe('From Goals › Sleep');
    expect(root.querySelector('.source .link')?.textContent).toBe('Change only here');
    expect(root.querySelector('.hint')?.textContent).toContain('starting thresholds, not evidence');
    expect(root.querySelector('.reset')?.textContent).toBe('Restore defaults');

    const input = root.querySelector<HTMLInputElement>('input[type="number"]')!;
    input.value = '20';
    input.dispatchEvent(new Event('change'));
    await new Promise<void>((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    expect(root.querySelector('.error')?.textContent).toBe('The value must be a whole number between 3 and 9.');
    setLanguage('it');
    fixture.detectChanges();
    expect(root.querySelector('.error')?.textContent).toBe('Il valore deve essere un numero intero tra 3 e 9.');
    http.verify();
  });
});
