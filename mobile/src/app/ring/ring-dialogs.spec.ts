import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { setLanguage } from '../i18n/language';
import { StartupSyncService } from '../startup/startup-sync.service';
import { RingSyncService } from './ring-sync.service';
import { RingError, describeRingError } from './ring-source';
import { measureName } from './ring-queue.model';
import { SyncAlertComponent } from './sync-alert.component';
import { SyncAlertService } from './sync-alert.service';
import { SyncIndicatorComponent } from './sync-indicator.component';

describe('ring dialogs', () => {
  afterEach(() => setLanguage('it'));

  it('writes the sync window in Italian and in English', () => {
    const problems = signal<readonly string[] | null>(['x']);
    TestBed.configureTestingModule({
      providers: [{ provide: SyncAlertService, useValue: { problems, dismiss: vi.fn(), retry: vi.fn() } }],
    });
    const fixture = TestBed.createComponent(SyncAlertComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.textContent).toBe('Sincronizzazione non riuscita');
    setLanguage('en');
    fixture.detectChanges();
    expect(root.querySelector('h2')?.textContent).toBe('Sync failed');
    expect(Array.from(root.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Close', 'Try again']);
  });

  it('says what the sync is doing in English', () => {
    const step = signal<'ring' | 'upload'>('ring');
    TestBed.configureTestingModule({
      providers: [
        { provide: RingSyncService, useValue: { syncing: signal(true), step } },
        { provide: StartupSyncService, useValue: { visible: signal(false) } },
      ],
    });
    setLanguage('en');
    const fixture = TestBed.createComponent(SyncIndicatorComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.pill span')?.textContent).toBe('Reading the ring…');
    step.set('upload');
    fixture.detectChanges();
    expect(root.querySelector('.pill span')?.textContent).toBe('Sending data…');
  });

  it('explains ring errors and names the measurements in English', () => {
    setLanguage('en');
    expect(describeRingError(new RingError('bluetooth_off'))).toBe('Bluetooth is off. Turn it on and try again.');
    expect(describeRingError(new Error('boom'))).toBe('Reading the ring failed.');
    expect(measureName('spo2')).toBe('blood oxygen (SpO2)');
  });
});
