import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { ApiError, describeApiError, toApiError } from '../api/api-error';
import { CredentialsService } from '../api/credentials.service';
import { RingLifeApi } from '../api/ringlife-api';
import { LogoComponent } from '../brand/logo.component';
import { BluetoothAccess, BluetoothState } from '../ring/ble/bluetooth-access';
import { RingSyncService } from '../ring/ring-sync.service';
import { RingSourceProvider } from '../ring/ring-source.provider';
import { RingDeviceService } from '../ring/ring-device.service';
import { describeRingError } from '../ring/ring-source';
import { syncedText } from '../ring/ring-status';
import { ChipGroupComponent, ChipOption } from '../shared/chip-group.component';
import { SwitchRowComponent } from '../shared/switch-row.component';
import { formatThousands } from '../shared/format';
import {
  BIRTH_YEAR_MAX,
  BIRTH_YEAR_MIN,
  HEIGHT_MAX_CM,
  HEIGHT_MIN_CM,
  HR_INTERVALS,
  PROFILE_LIMITS,
  ProfileNumberField,
  Sex,
  SLEEP_GOAL_MAX,
  SLEEP_GOAL_MIN,
  SLEEP_GOAL_STEP,
  STEPS_GOAL_MAX,
  STEPS_GOAL_MIN,
  WEIGHT_MAX_KG,
  WEIGHT_MIN_KG,
  normalizeServerUrl,
} from '../settings/settings.model';
import { SettingsService } from '../settings/settings.service';
import { formatHoursMinutes } from '../sonno/sonno.model';
import { AlertsSettingsComponent } from '../avvisi/alerts-settings.component';
import { t, tp } from '../i18n/i18n';

/** I passi dell'assistente, nell'ordine (docs/adr/0022). */
export const ONBOARDING_STEPS = ['benvenuto', 'server', 'bluetooth', 'anello', 'profilo', 'misure', 'avvisi', 'prova'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

const SEXES: readonly Sex[] = ['male', 'female', 'unspecified'];

/** Built when read, so the labels follow the language (docs/adr/0054). */
function sexOptions(): ChipOption[] {
  return SEXES.map((code) => ({ code, label: t(`onboarding.profile.sex.${code}`) }));
}

const SLEEP_GOALS: readonly number[] = Array.from(
  { length: (SLEEP_GOAL_MAX - SLEEP_GOAL_MIN) / SLEEP_GOAL_STEP + 1 },
  (_, i) => SLEEP_GOAL_MIN + i * SLEEP_GOAL_STEP,
);

type Check = 'idle' | 'working' | 'ok' | 'failed';

/**
 * Assistente di prima configurazione (docs/adr/0022): server, anello, profilo, misure e una prima lettura che arriva
 * al server. Senza averlo finito, sul telefono non si entra in Oggi.
 */
@Component({
  selector: 'app-onboarding',
  imports: [AlertsSettingsComponent, IonContent, LogoComponent, ChipGroupComponent, SwitchRowComponent],
  styleUrl: './onboarding.page.scss',
  template: `
    <ion-content [fullscreen]="true">
      <main class="page">
        <header class="top">
          <app-logo [size]="28" [wordmark]="true"></app-logo>
          <p class="progress" aria-live="polite">{{ t('onboarding.progress', { step: index() + 1, total: steps.length }) }}</p>
        </header>

        @switch (step()) {
          @case ('benvenuto') {
            <h1>{{ t('onboarding.welcome.title') }}</h1>
            <p>{{ t('onboarding.welcome.intro') }}</p>
            <p>{{ t('onboarding.welcome.time') }}</p>
            <p class="notice">{{ t('onboarding.welcome.notice') }}</p>
          }
          @case ('server') {
            <h1>{{ t('onboarding.server.title') }}</h1>
            <p>{{ t('onboarding.server.intro') }}</p>
            <label class="field">
              <span class="field-label">{{ t('onboarding.server.address') }}</span>
              <input
                #address
                type="url"
                inputmode="url"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
                [placeholder]="t('onboarding.server.placeholder')"
                [value]="settings().serverUrl"
                (change)="setServer(address)"
              />
            </label>
            @if (serverInvalid()) {
              <p class="error" role="alert">{{ t('onboarding.server.invalid') }}</p>
            }
            <button type="button" class="button" [disabled]="settings().serverUrl === '' || serverCheck() === 'working'" (click)="checkServer()">
              {{ t('onboarding.server.check') }}
            </button>
            @switch (serverCheck()) {
              @case ('ok') {
                <p class="ok" role="status">{{ t('onboarding.server.ok') }}</p>
              }
              @case ('failed') {
                <p class="error" role="alert">{{ t('onboarding.server.failed') }}</p>
              }
            }
            @if (paired()) {
              <p class="ok" role="status">{{ t('onboarding.server.paired') }}</p>
            } @else {
              <label class="field">
                <span class="field-label">{{ t('onboarding.server.secret') }}</span>
                <input #secret type="password" autocapitalize="none" autocorrect="off" spellcheck="false" />
              </label>
              <p class="hint">{{ t('onboarding.server.secretHint') }}</p>
              @if (pairError()) {
                <p class="error" role="alert">{{ pairError() }}</p>
              }
              <button type="button" class="button" [disabled]="pairing()" (click)="pair(secret)">{{ t('onboarding.server.pair') }}</button>
            }
          }
          @case ('bluetooth') {
            <h1>{{ t('onboarding.bluetooth.title') }}</h1>
            <p>{{ t('onboarding.bluetooth.intro') }}</p>
            <button type="button" class="button" [disabled]="bluetoothCheck() === 'working'" (click)="askBluetooth()">
              {{ bluetoothCheck() === 'working' ? t('onboarding.bluetooth.waiting') : bluetoothState() === null ? t('onboarding.bluetooth.allow') : t('onboarding.bluetooth.recheck') }}
            </button>
            @switch (bluetoothState()) {
              @case ('granted') {
                <p class="ok" role="status">{{ t('onboarding.bluetooth.granted') }}</p>
              }
              @case ('denied') {
                <p class="error" role="alert">{{ t('onboarding.bluetooth.denied') }}</p>
                <button type="button" class="button" (click)="openBluetoothSettings('denied')">{{ t('onboarding.bluetooth.openSettings') }}</button>
              }
              @case ('off') {
                <p class="error" role="alert">{{ t('onboarding.bluetooth.off') }}</p>
                <button type="button" class="button" (click)="openBluetoothSettings('off')">{{ t('onboarding.bluetooth.openSettings') }}</button>
              }
            }
          }
          @case ('anello') {
            <h1>{{ t('onboarding.ring.title') }}</h1>
            <p>{{ t('onboarding.ring.intro') }}</p>
            <button type="button" class="button" [disabled]="ringCheck() === 'working'" (click)="testRing()">
              {{ ringCheck() === 'working' ? t('onboarding.ring.searching') : t('onboarding.ring.search') }}
            </button>
            @switch (ringCheck()) {
              @case ('ok') {
                <p class="ok" role="status">{{ t('onboarding.ring.found', { percent: ringBattery() }) }}</p>
              }
              @case ('failed') {
                <p class="error" role="alert">{{ ringError() }}</p>
              }
            }
          }
          @case ('profilo') {
            <h1>{{ t('onboarding.profile.title') }}</h1>
            <p>{{ t('onboarding.profile.intro') }}</p>
            <h2>{{ t('onboarding.profile.heading') }}</h2>
            <app-chip-group
              variant="segment"
              [label]="t('onboarding.profile.sex')"
              [options]="sexOptions()"
              [selected]="[settings().profile.sex]"
              (changed)="setSex($event)"
            ></app-chip-group>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.birthYear') }}</span>
              <input #birth type="number" inputmode="numeric" [attr.min]="birthMin" [attr.max]="birthMax" [value]="settings().profile.birthYear ?? ''" (change)="setNumber('birthYear', birth)" />
            </label>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.height') }}</span>
              <input #height type="number" inputmode="numeric" [attr.min]="heightMin" [attr.max]="heightMax" [value]="settings().profile.heightCm ?? ''" (change)="setNumber('heightCm', height)" />
            </label>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.weight') }}</span>
              <input #weight type="number" inputmode="decimal" [attr.min]="weightMin" [attr.max]="weightMax" [value]="settings().profile.weightKg ?? ''" (change)="setNumber('weightKg', weight)" />
            </label>
            <h2>{{ t('onboarding.profile.goalsHeading') }}</h2>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.sleepGoal') }}</span>
              <select #goal (change)="setSleepGoal(goal.value)">
                @for (minutes of sleepGoals; track minutes) {
                  <option [value]="minutes" [selected]="minutes === settings().sleepGoalMin">{{ hours(minutes) }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.steps') }}</span>
              <input #steps type="number" inputmode="numeric" [attr.min]="stepsMin" [attr.max]="stepsMax" [value]="settings().stepsGoal" (change)="setSteps(steps)" />
            </label>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.bedtime') }}</span>
              <input #bed type="time" [value]="settings().bedtime" (change)="setTime('bedtime', bed)" />
            </label>
            <label class="field">
              <span class="field-label">{{ t('onboarding.profile.wakeTime') }}</span>
              <input #wake type="time" [value]="settings().wakeTime" (change)="setTime('wakeTime', wake)" />
            </label>
          }
          @case ('misure') {
            <h1>{{ t('onboarding.measures.title') }}</h1>
            <p>{{ t('onboarding.measures.intro') }}</p>
            <label class="field">
              <span class="field-label">{{ t('onboarding.measures.hr') }}</span>
              <select #interval (change)="setInterval(interval.value)">
                @for (minutes of hrIntervals; track minutes) {
                  <option [value]="minutes" [selected]="minutes === settings().ring.hrIntervalMin">{{ tp('onboarding.measures.minutes', minutes) }}</option>
                }
              </select>
            </label>
            <app-switch-row
              [label]="t('onboarding.measures.stress')"
              [description]="t('onboarding.measures.stressDescription')"
              [checked]="settings().ring.stress"
              (toggled)="setRing({ stress: $event })"
            ></app-switch-row>
            <app-switch-row
              [label]="t('onboarding.measures.spo2')"
              [description]="t('onboarding.measures.spo2Description')"
              [checked]="settings().ring.spo2"
              (toggled)="setRing({ spo2: $event })"
            ></app-switch-row>
            <app-switch-row
              [label]="t('onboarding.measures.hrv')"
              [description]="t('onboarding.measures.hrvDescription')"
              [checked]="settings().ring.hrv"
              (toggled)="setRing({ hrv: $event })"
            ></app-switch-row>
            <app-switch-row
              [label]="t('onboarding.measures.temperature')"
              [description]="t('onboarding.measures.temperatureDescription')"
              [checked]="settings().ring.temperature"
              (toggled)="setRing({ temperature: $event })"
            ></app-switch-row>
            <p class="hint">{{ t('onboarding.measures.hint') }}</p>
          }
          @case ('avvisi') {
            <!-- Avvisi (docs/adr/0045): i predefiniti, con ore silenziose e soglie proposte dagli Obiettivi. -->
            <h1>{{ t('onboarding.alerts.title') }}</h1>
            <p>{{ t('onboarding.alerts.intro') }}</p>
            <app-alerts-settings [wizard]="true"></app-alerts-settings>
          }
          @case ('prova') {
            <h1>{{ t('onboarding.test.title') }}</h1>
            <p>{{ t('onboarding.test.intro') }}</p>
            <button type="button" class="button" [disabled]="sync.syncing()" (click)="runSync()">
              {{ sync.syncing() ? t('onboarding.test.reading') : t('onboarding.test.syncNow') }}
            </button>
            @if (sync.ringError(); as message) {
              <p class="error" role="alert">{{ message }}</p>
            }
            @if (sync.uploadError(); as error) {
              <p class="error" role="alert">{{ uploadText(error) }}</p>
            }
            @if (syncOk()) {
              <p class="ok" role="status">{{ t('onboarding.test.ok', { summary: syncSummary() }) }}</p>
            }
          }
        }

        <nav class="actions" [attr.aria-label]="t('onboarding.nav')">
          @if (index() > 0) {
            <button type="button" class="button secondary" (click)="back()">{{ t('onboarding.back') }}</button>
          }
          @if (step() === 'prova') {
            <button type="button" class="button primary" [disabled]="!canContinue()" (click)="finish()">{{ t('onboarding.enter') }}</button>
          } @else {
            <button type="button" class="button primary" [disabled]="!canContinue()" (click)="next()">
              {{ step() === 'benvenuto' ? t('onboarding.start') : t('onboarding.continue') }}
            </button>
          }
        </nav>
        @if (!canContinue() && hint()) {
          <p class="hint center" role="status">{{ hint() }}</p>
        }
      </main>
    </ion-content>
  `,
})
export class OnboardingPage {
  private readonly router = inject(Router);
  private readonly api = inject(RingLifeApi);
  private readonly credentials = inject(CredentialsService);
  private readonly sources = inject(RingSourceProvider);
  private readonly devices = inject(RingDeviceService);
  private readonly bluetooth = inject(BluetoothAccess);
  private readonly service = inject(SettingsService);
  protected readonly sync = inject(RingSyncService);

  protected readonly t = t;
  protected readonly tp = tp;
  protected readonly steps = ONBOARDING_STEPS;
  protected readonly settings = this.service.settings;
  protected readonly paired = this.credentials.paired;

  protected readonly index = signal(0);
  protected readonly step = computed<OnboardingStep>(() => ONBOARDING_STEPS[this.index()]);

  protected readonly serverInvalid = signal(false);
  protected readonly serverCheck = signal<Check>('idle');
  protected readonly pairing = signal(false);
  protected readonly pairError = signal<string | null>(null);
  protected readonly bluetoothCheck = signal<Check>('idle');
  /** `null` finché non si è chiesto il permesso. */
  protected readonly bluetoothState = signal<BluetoothState | null>(null);
  protected readonly ringCheck = signal<Check>('idle');
  protected readonly ringBattery = signal(0);
  protected readonly ringError = signal<string | null>(null);
  /** La prova di sincronizzazione è stata lanciata da questo assistente. */
  private readonly syncTried = signal(false);

  protected readonly sexOptions = computed(sexOptions);
  protected readonly sleepGoals = SLEEP_GOALS;
  protected readonly hrIntervals = HR_INTERVALS;
  protected readonly birthMin = BIRTH_YEAR_MIN;
  protected readonly birthMax = BIRTH_YEAR_MAX;
  protected readonly heightMin = HEIGHT_MIN_CM;
  protected readonly heightMax = HEIGHT_MAX_CM;
  protected readonly weightMin = WEIGHT_MIN_KG;
  protected readonly weightMax = WEIGHT_MAX_KG;
  protected readonly stepsMin = STEPS_GOAL_MIN;
  protected readonly stepsMax = STEPS_GOAL_MAX;

  /** Una lettura riuscita fino al server: né l'anello né l'invio hanno dato errore e l'anello ha risposto. */
  protected readonly syncOk = computed(
    () => this.syncTried() && !this.sync.syncing() && this.sync.ringError() === null && this.sync.uploadError() === null && this.sync.last() !== null,
  );

  protected readonly canContinue = computed(() => {
    switch (this.step()) {
      case 'server':
        return this.paired() !== null;
      case 'bluetooth':
        return this.bluetoothState() === 'granted';
      case 'anello':
        return this.ringCheck() === 'ok';
      case 'prova':
        return this.syncOk();
      default:
        return true;
    }
  });

  /** Perché «Continua» è spento, in una frase. */
  protected readonly hint = computed(() => {
    switch (this.step()) {
      case 'server':
        return t('onboarding.hint.server');
      case 'bluetooth':
        return t('onboarding.hint.bluetooth');
      case 'anello':
        return t('onboarding.hint.ring');
      case 'prova':
        return t('onboarding.hint.test');
      default:
        return '';
    }
  });

  protected next(): void {
    if (this.canContinue() && this.index() < ONBOARDING_STEPS.length - 1) {
      this.index.update((i) => i + 1);
    }
  }

  protected back(): void {
    this.index.update((i) => Math.max(0, i - 1));
  }

  protected async finish(): Promise<void> {
    if (!this.canContinue()) {
      return;
    }
    await this.service.update({ onboarded: true });
    await this.router.navigateByUrl('/tabs/oggi', { replaceUrl: true });
  }

  // ---- Server ---------------------------------------------------------------------------------------------------

  protected setServer(input: HTMLInputElement): void {
    const typed = input.value.trim();
    const normalized = normalizeServerUrl(typed);
    if (typed !== '' && normalized === '') {
      this.serverInvalid.set(true);
      return;
    }
    this.serverInvalid.set(false);
    if (normalized !== this.settings().serverUrl) {
      // L'accesso appartiene al server per cui è stato rilasciato: un altro indirizzo parte da zero.
      void this.credentials.forget();
      this.serverCheck.set('idle');
      this.pairError.set(null);
    }
    void this.service.update({ serverUrl: normalized });
    input.value = normalized;
  }

  protected async checkServer(): Promise<void> {
    this.serverCheck.set('working');
    this.serverCheck.set((await this.api.healthRoute()) !== null ? 'ok' : 'failed');
  }

  protected async pair(secret: HTMLInputElement): Promise<void> {
    if (secret.value.trim() === '') {
      this.pairError.set(t('onboarding.server.secretMissing'));
      return;
    }
    this.pairing.set(true);
    this.pairError.set(null);
    try {
      await this.api.register(secret.value);
      secret.value = '';
      this.serverCheck.set('ok');
    } catch (error) {
      this.pairError.set(describeApiError(error instanceof ApiError ? error.kind : toApiError(error).kind));
    } finally {
      this.pairing.set(false);
    }
  }

  // ---- Bluetooth -------------------------------------------------------------------------------------------------

  /** Chiede il permesso e aspetta la risposta: il passo non va avanti finché il Bluetooth non è utilizzabile. */
  protected async askBluetooth(): Promise<void> {
    this.bluetoothCheck.set('working');
    this.bluetoothState.set(await this.bluetooth.request());
    this.bluetoothCheck.set(this.bluetoothState() === 'granted' ? 'ok' : 'failed');
  }

  protected openBluetoothSettings(state: 'denied' | 'off'): Promise<void> {
    return this.bluetooth.openSettings(state);
  }

  // ---- Anello ---------------------------------------------------------------------------------------------------

  /** Si collega, legge la batteria e si scollega: la prova che il Bluetooth, i permessi e l'anello ci sono. */
  protected async testRing(): Promise<void> {
    // L'assistente prova sempre l'anello vero, mai quello di prova.
    if (this.settings().demoRing) {
      await this.service.update({ demoRing: false });
    }
    // Cercarlo qui vuol dire volerlo usare: un anello scollegato da RingLife si ricollega (docs/adr/0030).
    await this.devices.relink();
    this.ringCheck.set('working');
    this.ringError.set(null);
    const source = this.sources.current();
    try {
      await source.connect();
      this.ringBattery.set((await source.battery()).percent);
      this.ringCheck.set('ok');
    } catch (error) {
      this.ringError.set(describeRingError(error));
      this.ringCheck.set('failed');
    } finally {
      try {
        await source.disconnect();
      } catch {
        // Già scollegato.
      }
    }
  }

  // ---- Profilo, obiettivi, misure --------------------------------------------------------------------------------

  protected hours(minutes: number): string {
    return formatHoursMinutes(minutes);
  }

  protected setSex(codes: string[]): void {
    if (codes.length > 0) {
      void this.service.updateProfile({ sex: codes[0] as Sex });
    }
  }

  protected setNumber(field: ProfileNumberField, input: HTMLInputElement): void {
    const text = input.value.trim();
    if (text === '') {
      void this.service.updateProfile({ [field]: null });
      return;
    }
    const value = Number(text);
    const [min, max] = PROFILE_LIMITS[field];
    if (!Number.isFinite(value) || value < min || value > max) {
      const current = this.settings().profile[field];
      input.value = current === null ? '' : String(current);
      return;
    }
    void this.service.updateProfile({ [field]: value });
  }

  protected setSleepGoal(value: string): void {
    void this.service.update({ sleepGoalMin: Number(value) });
  }

  protected setSteps(input: HTMLInputElement): void {
    const value = Number(input.value);
    if (input.value.trim() === '' || !Number.isFinite(value)) {
      input.value = String(this.settings().stepsGoal);
      return;
    }
    void this.service.update({ stepsGoal: value }).then(() => (input.value = String(this.settings().stepsGoal)));
  }

  protected setTime(field: 'bedtime' | 'wakeTime', input: HTMLInputElement): void {
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(input.value)) {
      void this.service.update({ [field]: input.value });
    } else {
      input.value = this.settings()[field];
    }
  }

  protected setInterval(value: string): void {
    void this.service.updateRing({ hrIntervalMin: Number(value) });
  }

  protected setRing(patch: { stress?: boolean; spo2?: boolean; hrv?: boolean; temperature?: boolean }): void {
    void this.service.updateRing(patch);
  }

  // ---- Prova -----------------------------------------------------------------------------------------------------

  protected async runSync(): Promise<void> {
    this.syncTried.set(true);
    await this.sync.sync();
  }

  protected uploadText(error: ApiError): string {
    return describeApiError(error.kind);
  }

  protected syncSummary(): string {
    const last = this.sync.last();
    if (!last) {
      return '';
    }
    const pendingCount = this.sync.pending();
    const pending =
      pendingCount === 0
        ? t('onboarding.test.nothingPending')
        : tp('onboarding.test.pending', pendingCount, { count: formatThousands(pendingCount) });
    // Only the first letter: an English month name («on 3 December») keeps its capital.
    const text = syncedText(last.at, new Date());
    const synced = text.charAt(0).toLowerCase() + text.slice(1);
    return last.battery === null
      ? t('onboarding.test.summary', { synced, pending })
      : t('onboarding.test.summaryBattery', { percent: last.battery, synced, pending });
  }
}
