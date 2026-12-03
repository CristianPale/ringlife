import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { setLanguage } from '../../i18n/language';
import { DEFAULT_SETTINGS } from '../../settings/settings.model';
import { SettingsRepository } from '../../settings/settings.repository';
import { SettingsService } from '../../settings/settings.service';
import { InMemorySettingsRepository } from '../../settings/testing';
import { BackgroundConfigService, minutesOfDay } from './background-config.service';
import { BackgroundBridge, FakeBackgroundBridge } from './ring-background';

describe('BackgroundConfigService', () => {
  let bridge: FakeBackgroundBridge;
  let settings: SettingsService;

  beforeEach(async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    bridge = new FakeBackgroundBridge();
    TestBed.configureTestingModule({
      providers: [
        { provide: BackgroundBridge, useValue: bridge },
        { provide: SettingsRepository, useValue: new InMemorySettingsRepository({ ...DEFAULT_SETTINGS }) },
      ],
    });
    settings = TestBed.inject(SettingsService);
    await settings.init();
    TestBed.inject(BackgroundConfigService);
    TestBed.tick();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setLanguage('it');
  });

  it('passes the app language to the native side', () => {
    expect(bridge.configured.at(-1)?.language).toBe('it');
  });

  it('reconfigures the native side when the language changes', async () => {
    await settings.update({ language: 'en' });
    TestBed.tick();
    expect(bridge.configured.at(-1)?.language).toBe('en');
  });

  it('resolves «Sistema» before passing it on', async () => {
    await settings.update({ language: 'system' });
    TestBed.tick();
    // The test phone is Italian (src/test-setup.ts).
    expect(bridge.configured.at(-1)?.language).toBe('it');
  });
});

describe('minutesOfDay', () => {
  it('reads a time of day and rejects anything else', () => {
    expect(minutesOfDay('07:30')).toBe(450);
    expect(minutesOfDay('7:30')).toBe(-1);
  });
});
