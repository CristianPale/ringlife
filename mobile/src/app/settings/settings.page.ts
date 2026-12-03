import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { tzOffsetMin } from '../api/api.model';
import { ApiError, describeApiError, toApiError } from '../api/api-error';
import { CredentialsService } from '../api/credentials.service';
import { buildDemoData } from '../api/demo-data';
import { RingLifeApi } from '../api/ringlife-api';
import { PluginConfigComponent } from '../plugins/plugin-config.component';
import { PluginsService } from '../plugins/plugins.service';
import { Route } from '../api/server-endpoint';
import { DiarySyncService } from '../diary/diary-sync.service';
import { RingSyncService } from '../ring/ring-sync.service';
import { syncedText, syncedWhen } from '../ring/ring-status';
import { describeAttempt } from '../ring/background/background-attempts';
import { BackgroundBridge } from '../ring/background/ring-background';
import { OggiDataService } from '../oggi/oggi-data.service';
import { OGGI_SAMPLE } from '../oggi/oggi.sample';
import { formatThousands } from '../shared/format';
import { LogoComponent } from '../brand/logo.component';
import { ChipGroupComponent, ChipOption } from '../shared/chip-group.component';
import { SwitchRowComponent } from '../shared/switch-row.component';
import { RingDeviceService } from '../ring/ring-device.service';
import { firmwareLabel, firmwareNote } from '../ring/ring-device.model';
import { RingCardComponent } from './ring-card.component';
import { formatHoursMinutes } from '../sonno/sonno.model';
import {
  BACKGROUND_INTERVALS,
  HR_INTERVALS,
  PLUGIN_IDS,
  PluginId,
  SLEEP_GOAL_MAX,
  SLEEP_GOAL_MIN,
  SLEEP_GOAL_STEP,
  BIRTH_YEAR_MAX,
  BIRTH_YEAR_MIN,
  HEIGHT_MAX_CM,
  HEIGHT_MIN_CM,
  PROFILE_LIMITS,
  ProfileNumberField,
  Sex,
  WearFinger,
  WearHand,
  STEPS_GOAL_MAX,
  STEPS_GOAL_MIN,
  ThemeChoice,
  WEIGHT_MAX_KG,
  WEIGHT_MIN_KG,
  isValidTime,
  normalizeHomeUrl,
  normalizeServerUrl,
} from './settings.model';
import { SettingsService } from './settings.service';
import { HabitualCaffeineService } from '../diary/habitual-caffeine.service';
import { HabitualCaffeine, MAX_HABITS } from '../diary/habits';
import { CaffeineDrink } from '../diary/journal.model';
import { CAFFEINE_OPTIONS, caffeineServing } from '../diary/journal-labels';
import { PLUGIN_GUIDE } from '../guida/guide';
import { AlertsSettingsComponent } from '../avvisi/alerts-settings.component';
import { AlertsService } from '../avvisi/alerts.service';
import { LanguageChoice } from '../i18n/language';
import { MessageKey, t, tp } from '../i18n/i18n';
import { dateFormat } from '../i18n/i18n';

export const APP_VERSION = '1.3.0';

const THEMES: readonly ThemeChoice[] = ['system', 'dark', 'light'];

function themeOptions(): ChipOption[] {
  return THEMES.map((code) => ({ code, label: t(`settings.theme.${code}`) }));
}

/** Language names stay in their own language, so anyone can find theirs. */
function languageOptions(): ChipOption[] {
  return [
    { code: 'system', label: t('settings.language.system') },
    { code: 'it', label: 'Italiano' },
    { code: 'en', label: 'English' },
  ];
}

const HANDS: readonly WearHand[] = ['left', 'right'];
const FINGERS: readonly WearFinger[] = ['index', 'middle', 'ring'];

function handOptions(): ChipOption[] {
  return HANDS.map((code) => ({ code, label: t(`settings.ring.hand.${code}`) }));
}

function fingerOptions(): ChipOption[] {
  return FINGERS.map((code) => ({ code, label: t(`settings.ring.finger.${code}`) }));
}

/** Per quanto, dopo un cambio di mano o dito, si ricorda che le misure possono scostarsi. */
const WEAR_NOTICE_MS = 14 * 86_400_000;
const WEAR_DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' };

const SEXES: readonly Sex[] = ['male', 'female', 'unspecified'];

function sexOptions(): ChipOption[] {
  return SEXES.map((code) => ({ code, label: t(`settings.profile.sex.${code}`) }));
}

/** Name and description of each plugin, under its switch. Read when shown, so they follow the language. */
function pluginInfo(): Record<PluginId, { name: string; description: string }> {
  return Object.fromEntries(
    PLUGIN_IDS.map((id) => [
      id,
      { name: t(`settings.plugin.${id}`), description: t(`settings.plugin.${id}.description`) },
    ]),
  ) as Record<PluginId, { name: string; description: string }>;
}

const SLEEP_GOALS: readonly number[] = Array.from(
  { length: (SLEEP_GOAL_MAX - SLEEP_GOAL_MIN) / SLEEP_GOAL_STEP + 1 },
  (_, i) => SLEEP_GOAL_MIN + i * SLEEP_GOAL_STEP,
);

export type SettingsSectionId = 'anello' | 'obiettivi' | 'abitudini' | 'profilo' | 'plugin' | 'notifiche' | 'server' | 'aspetto';

/** Le sezioni delle impostazioni, nell'ordine dell'elenco. Ognuna è una pagina: `/impostazioni/<id>`. */
export const SETTINGS_SECTIONS: readonly SettingsSectionId[] = [
  'anello',
  'obiettivi',
  'abitudini',
  'profilo',
  'plugin',
  'notifiche',
  'server',
  'aspetto',
];

function sectionTitle(id: SettingsSectionId): string {
  return t(`settings.section.${id}` as MessageKey);
}

/** «1 caffè alle 08:00». */
export function habitText(habit: HabitualCaffeine): string {
  return t('settings.habit', { serving: caffeineServing(habit.drink), time: habit.time });
}

/**
 * Impostazioni: un elenco di sezioni (anello, obiettivi, abitudini, profilo, plugin, server di casa, aspetto) e una pagina per
 * ciascuna. Ogni modifica si salva subito. Anello, plugin e server memorizzano le scelte: le useranno la
 * sincronizzazione e il backend.
 */
@Component({
  selector: 'app-settings',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    RouterLink,
    LogoComponent,
    ChipGroupComponent,
    SwitchRowComponent,
    PluginConfigComponent,
    RingCardComponent,
    AlertsSettingsComponent,
  ],
  styleUrl: './settings.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            [defaultHref]="current() ? '/impostazioni' : '/tabs/oggi'"
            text=""
            [attr.aria-label]="current() ? t('settings.backToSettings') : t('settings.backToToday')"
          ></ion-back-button>
        </ion-buttons>
        <ion-title>{{ current()?.title ?? t('settings.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main class="page">
        @if (!current()) {
          <app-ring-card></app-ring-card>

          <nav [attr.aria-label]="t('settings.sectionsNav')">
            <ul class="menu">
              @for (item of menu(); track item.id) {
                <li>
                  <a class="menu-link" [routerLink]="'/impostazioni/' + item.id">
                    <span class="menu-text">
                      <span class="menu-title">{{ item.title }}</span>
                      <span class="menu-summary">{{ item.summary }}</span>
                    </span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
                  </a>
                </li>
              }
            </ul>
          </nav>

          <ul class="menu" [attr.aria-label]="t('settings.help')">
            <li>
              <a class="menu-link" routerLink="/guida">
                <span class="menu-text">
                  <span class="menu-title">{{ t('settings.guide') }}</span>
                  <span class="menu-summary">{{ t('settings.guideSummary') }}</span>
                </span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
              </a>
            </li>
          </ul>

          <section class="card language" aria-labelledby="lingua">
            <h2 id="lingua" class="field-label">{{ t('settings.language') }}</h2>
            <app-chip-group
              variant="segment"
              [label]="t('settings.language')"
              [options]="languageOptions()"
              [selected]="[s().language]"
              (changed)="setLanguage($event)"
            ></app-chip-group>
            <p class="hint">{{ t('settings.language.hint') }}</p>
          </section>
        }

        @if (current()?.id === 'anello') {
        <section aria-labelledby="anello">
          <h2 id="anello" class="section-title sr-only">{{ t('settings.section.anello') }}</h2>
          <div class="card">
            <p class="ring-status">{{ t(ringSync.charging() ? 'settings.ring.statusCharging' : 'settings.ring.status', { percent: battery(), sync: syncText() }) }}</p>
            @if (!devices.linked() && !s().demoRing) {
              <p class="hint">{{ t('settings.ring.unlinkedHint') }}</p>
            } @else if (!ringSync.hasRing()) {
              <p class="hint">{{ t('settings.ring.sampleData') }}</p>
            }
            <button type="button" class="button" [disabled]="!ringSync.active() || ringSync.syncing()" aria-describedby="sync-hint" (click)="syncNow()">
              {{ ringSync.syncing() ? t('settings.ring.syncing') : t('settings.ring.syncNow') }}
            </button>
            <p id="sync-hint" class="hint" role="status">{{ ringSyncText() }}</p>
            @for (warning of ringWarnings(); track warning) {
              <p class="hint" role="status">{{ warning }}</p>
            }
            <app-switch-row
              [label]="t('settings.ring.demo')"
              [description]="t('settings.ring.demoDescription')"
              [checked]="s().demoRing"
              (toggled)="setDemoRing($event)"
            ></app-switch-row>

            <label class="field">
              <span class="field-label">{{ t('settings.ring.hrInterval') }}</span>
              <select [value]="s().ring.hrIntervalMin" (change)="setInterval($any($event.target).value)">
                @for (minutes of hrIntervals; track minutes) {
                  <option [value]="minutes" [selected]="minutes === s().ring.hrIntervalMin">{{ t('settings.ring.everyMinutes', { minutes }) }}</option>
                }
              </select>
            </label>
            <app-switch-row
              [label]="t('settings.ring.stress')"
              [description]="t('settings.ring.stressDescription')"
              [checked]="s().ring.stress"
              (toggled)="setRing({ stress: $event })"
            ></app-switch-row>
            <app-switch-row
              [label]="t('settings.ring.spo2')"
              [description]="t('settings.ring.spo2Description')"
              [checked]="s().ring.spo2"
              (toggled)="setRing({ spo2: $event })"
            ></app-switch-row>
            <app-switch-row
              [label]="t('settings.ring.hrv')"
              [description]="t('settings.ring.hrvDescription')"
              [checked]="s().ring.hrv"
              (toggled)="setRing({ hrv: $event })"
            ></app-switch-row>
            <app-switch-row
              [label]="t('settings.ring.temperature')"
              [description]="t('settings.ring.temperatureDescription')"
              [checked]="s().ring.temperature"
              (toggled)="setRing({ temperature: $event })"
            ></app-switch-row>
            <p class="hint">
              {{ t('settings.ring.measuresHint') }}
              @if (measuresRestoredText(); as text) {
                {{ text }}
              }
            </p>
            <div class="field">
              <span class="field-label">{{ t('settings.ring.firmware') }}</span>
              <span class="value">{{ firmware() ?? t('settings.ring.notRead') }}</span>
            </div>
            <p class="hint">{{ firmwareText() }}</p>
            <p class="field-label">{{ t('settings.ring.hand') }}</p>
            <app-chip-group
              variant="segment"
              [label]="t('settings.ring.hand')"
              [options]="handOptions()"
              [selected]="[s().wear.hand]"
              (changed)="setWear('hand', $event)"
            ></app-chip-group>
            <p class="field-label">{{ t('settings.ring.finger') }}</p>
            <app-chip-group
              variant="segment"
              [label]="t('settings.ring.finger')"
              [options]="fingerOptions()"
              [selected]="[s().wear.finger]"
              (changed)="setWear('finger', $event)"
            ></app-chip-group>
            <p class="hint">
              {{ t('settings.ring.wearHint') }}
              @if (wearChangedText(); as text) {
                {{ text }}
              }
            </p>
            <label class="field">
              <span class="field-label">{{ t('settings.ring.background') }}</span>
              <select [value]="s().background.intervalMin" (change)="setBackground({ intervalMin: +$any($event.target).value })">
                @for (minutes of backgroundIntervals; track minutes) {
                  <option [value]="minutes" [selected]="minutes === s().background.intervalMin">{{ backgroundLabel(minutes) }}</option>
                }
              </select>
            </label>
            <p class="hint">
              {{ t('settings.ring.backgroundHint') }}
              @if (lastBackgroundText(); as text) {
                {{ text }}
              }
            </p>
            <a class="plugin-guide" routerLink="/guida/automazioni">{{ t('settings.ring.shortcutsGuide') }}</a>
            <button type="button" class="button" (click)="openShortcuts()">{{ t('settings.ring.openShortcuts') }}</button>
            @if (backgroundAttempts().length > 0) {
              <p class="field-label">{{ t('settings.ring.attempts') }}</p>
              <ul class="attempts">
                @for (line of backgroundAttempts(); track $index) {
                  <li>{{ line }}</li>
                }
              </ul>
              <p class="hint">{{ t('settings.ring.attemptsHint') }}</p>
            }
            <app-switch-row
              [label]="t('settings.ring.batteryAlerts')"
              [description]="t('settings.ring.batteryAlertsDescription')"
              [checked]="s().background.batteryAlerts"
              (toggled)="setBackground({ batteryAlerts: $event })"
            ></app-switch-row>
          </div>
        </section>
        }

        @if (current()?.id === 'obiettivi') {
        <section aria-labelledby="obiettivi">
          <h2 id="obiettivi" class="section-title sr-only">{{ t('settings.section.obiettivi') }}</h2>
          <div class="card">
            <label class="field">
              <span class="field-label">{{ t('settings.goals.sleep') }}</span>
              <select (change)="setSleepGoal($any($event.target).value)">
                @for (minutes of sleepGoals; track minutes) {
                  <option [value]="minutes" [selected]="minutes === s().sleepGoalMin">{{ formatGoal(minutes) }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span class="field-label">{{ t('settings.goals.bedtime') }}</span>
              <input type="time" [value]="s().bedtime" (change)="setTime('bedtime', $any($event.target))" />
            </label>
            <label class="field">
              <span class="field-label">{{ t('settings.goals.wakeTime') }}</span>
              <input type="time" [value]="s().wakeTime" (change)="setTime('wakeTime', $any($event.target))" />
            </label>
            <label class="field">
              <span class="field-label">{{ t('settings.goals.steps') }}</span>
              <input
                type="number"
                inputmode="numeric"
                [attr.min]="stepsMin"
                [attr.max]="stepsMax"
                step="500"
                [value]="s().stepsGoal"
                (change)="setSteps($any($event.target))"
              />
            </label>
            <p class="hint">{{ t('settings.goals.stepsRange', { min: formatSteps(stepsMin), max: formatSteps(stepsMax) }) }}</p>
          </div>
        </section>
        }

        @if (current()?.id === 'abitudini') {
        <section aria-labelledby="abitudini">
          <h2 id="abitudini" class="section-title sr-only">{{ t('settings.section.abitudini') }}</h2>
          <div class="card">
            <p class="field-label">{{ t('settings.habits.caffeine') }}</p>
            <p class="hint">{{ t('settings.habits.hint') }}</p>
            @for (habit of s().habitualCaffeine; track habit.id) {
              <div class="field habit">
                <span class="field-label">{{ habitText(habit) }}</span>
                <button type="button" class="button habit-remove" [attr.aria-label]="removeHabitLabel(habit)" (click)="removeHabit(habit.id)">
                  {{ t('settings.habits.remove') }}
                </button>
              </div>
            }
            @if (s().habitualCaffeine.length < maxHabits) {
              <p class="field-label">{{ t('settings.habits.add') }}</p>
              <app-chip-group
                variant="segment"
                [label]="t('settings.habits.drink')"
                [options]="caffeineOptions"
                [selected]="[habitDrink()]"
                (changed)="setHabitDrink($event)"
              ></app-chip-group>
              <label class="field">
                <span class="field-label">{{ t('settings.habits.everyDayAt') }}</span>
                <input type="time" [value]="habitTime()" (change)="setHabitTime($any($event.target))" />
              </label>
              <button type="button" class="button" (click)="addHabit()">{{ t('settings.habits.addButton') }}</button>
            }
          </div>
        </section>
        }

        @if (current()?.id === 'profilo') {
        <section aria-labelledby="profilo">
          <h2 id="profilo" class="section-title sr-only">{{ t('settings.section.profilo') }}</h2>
          <div class="card">
            <p class="hint">{{ t('settings.profile.hint') }}</p>
            <p class="field-label">{{ t('settings.profile.sex') }}</p>
            <app-chip-group
              variant="segment"
              [label]="t('settings.profile.sex')"
              [options]="sexOptions()"
              [selected]="[s().profile.sex]"
              (changed)="setSex($event)"
            ></app-chip-group>
            <p class="hint">{{ t('settings.profile.sexHint') }}</p>
            <label class="field">
              <span class="field-label">{{ t('settings.profile.birthYear') }}</span>
              <input
                type="number"
                inputmode="numeric"
                [attr.min]="birthMin"
                [attr.max]="birthMax"
                [value]="s().profile.birthYear ?? ''"
                (change)="setProfileNumber('birthYear', $any($event.target))"
              />
            </label>
            <label class="field">
              <span class="field-label">{{ t('settings.profile.height') }}</span>
              <input
                type="number"
                inputmode="numeric"
                [attr.min]="heightMin"
                [attr.max]="heightMax"
                [value]="s().profile.heightCm ?? ''"
                (change)="setProfileNumber('heightCm', $any($event.target))"
              />
            </label>
            <label class="field">
              <span class="field-label">{{ t('settings.profile.weight') }}</span>
              <input
                type="number"
                inputmode="decimal"
                step="0.5"
                [attr.min]="weightMin"
                [attr.max]="weightMax"
                [value]="s().profile.weightKg ?? ''"
                (change)="setProfileNumber('weightKg', $any($event.target))"
              />
            </label>
            <p class="hint">{{ t('settings.profile.fieldsHint') }}</p>
          </div>
        </section>
        }

        @if (current()?.id === 'plugin') {
        <section aria-labelledby="plugin">
          <h2 id="plugin" class="section-title sr-only">{{ t('settings.section.plugin') }}</h2>
          <div class="card">
            @let info = pluginInfo();
            @for (id of pluginIds; track id) {
              <app-switch-row
                [label]="info[id].name"
                [description]="info[id].description"
                [checked]="s().plugins[id]"
                (toggled)="setPlugin(id, $event)"
              ></app-switch-row>
              <a class="plugin-guide" [routerLink]="['/guida', pluginGuide[id]]">{{ t('settings.plugin.howItWorks', { name: info[id].name }) }}</a>
              @if (configurable(id); as view) {
                <app-plugin-config [plugin]="view"></app-plugin-config>
              }
            }
            <p class="hint">{{ t('settings.plugin.hint') }}</p>
          </div>
        </section>
        }

        @if (current()?.id === 'notifiche') {
        <section aria-labelledby="notifiche">
          <h2 id="notifiche" class="section-title sr-only">{{ t('settings.section.notifiche') }}</h2>
          <app-alerts-settings></app-alerts-settings>
        </section>
        }

        @if (current()?.id === 'server') {
        <section aria-labelledby="server">
          <h2 id="server" class="section-title sr-only">{{ t('settings.section.server') }}</h2>
          <div class="card">
            <label class="field">
              <span class="field-label">{{ t('settings.server.address') }}</span>
              <input
                type="url"
                inputmode="url"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
                placeholder="https://"
                [value]="s().serverUrl"
                [attr.aria-describedby]="serverError() ? 'server-error' : null"
                [attr.aria-invalid]="serverError() ? 'true' : null"
                (change)="setServer($any($event.target))"
              />
            </label>
            @if (serverError()) {
              <p id="server-error" class="error" role="alert">{{ t('settings.server.addressError') }}</p>
            }
            <label class="field">
              <span class="field-label">{{ t('settings.server.homeAddress') }}</span>
              <input
                type="url"
                inputmode="url"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
                placeholder="http://192.168.1.20:8080"
                [value]="s().homeUrl"
                [attr.aria-describedby]="homeError() ? 'home-error' : 'home-hint'"
                [attr.aria-invalid]="homeError() ? 'true' : null"
                (change)="setHome($any($event.target))"
              />
            </label>
            @if (homeError()) {
              <p id="home-error" class="error" role="alert">{{ t('settings.server.homeError') }}</p>
            }
            <p id="home-hint" class="hint">{{ t('settings.server.homeHint') }}</p>
            <p class="hint server-status" role="status">{{ serverStatusText() }}</p>
            <button
              type="button"
              class="button"
              [disabled]="s().serverUrl === '' || serverStatus() === 'checking'"
              (click)="checkServer()"
            >
              {{ t('settings.server.check') }}
            </button>
            @if (s().serverUrl !== '') {
              <p class="hint">{{ t('settings.server.phoneId') }} <code>{{ credentials.hardwareId() }}</code></p>
              @if (paired()) {
                <p class="paired">{{ t('settings.server.paired') }}</p>
                <button type="button" class="button" [disabled]="demoState() === 'sending'" (click)="uploadDemo()">
                  {{ t('settings.server.uploadDemo') }}
                </button>
                <p class="hint">{{ t('settings.server.demoHint') }}</p>
                @if (demoMessage(); as message) {
                  <p class="hint" role="status">{{ message }}</p>
                }
                <button type="button" class="button" [disabled]="diarySync.restoring()" (click)="restoreDiary()">
                  {{ t('settings.server.restoreDiary') }}
                </button>
                @if (restoreMessage(); as message) {
                  <p class="hint" role="status">{{ message }}</p>
                }
                <p class="hint">{{ t('settings.server.noteId') }}</p>
                <button type="button" class="button" (click)="unpair()">{{ t('settings.server.unpair') }}</button>
                <p class="hint">{{ t('settings.server.unpairHint') }}</p>
              } @else {
                <label class="field">
                  <span class="field-label">{{ t('settings.server.restorePhone') }}</span>
                  <input
                    #previous
                    type="text"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                    placeholder="phone-…"
                    [attr.aria-describedby]="idError() ? 'id-error' : null"
                    [attr.aria-invalid]="idError() ? 'true' : null"
                  />
                </label>
                @if (idError()) {
                  <p id="id-error" class="error" role="alert">{{ t('settings.server.idError') }}</p>
                }
                <button type="button" class="button" (click)="useId(previous)">{{ t('settings.server.useId') }}</button>
                <label class="field">
                  <span class="field-label">{{ t('settings.server.secret') }}</span>
                  <input
                    #secret
                    type="password"
                    autocomplete="off"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                    [attr.aria-describedby]="pairError() ? 'pair-error' : null"
                    [attr.aria-invalid]="pairError() ? 'true' : null"
                  />
                </label>
                <p class="hint">{{ t('settings.server.secretHint') }}</p>
                @if (pairError()) {
                  <p id="pair-error" class="error" role="alert">{{ pairError() }}</p>
                }
                <button type="button" class="button" [disabled]="pairing()" (click)="pair(secret)">
                  {{ t('settings.server.pair') }}
                </button>
              }
            }
            <p class="hint" role="status">{{ diarySyncText() }}</p>
            @if (paired()) {
              <button type="button" class="button" [disabled]="diarySync.syncing() || diarySync.pending() === 0" (click)="sendDiary()">
                {{ t('settings.server.sendDiary') }}
              </button>
            }
          </div>
                  <a class="menu-link" routerLink="/benvenuto" aria-describedby="rifai-hint">
            <span class="menu-title">{{ t('settings.server.redoSetup') }}</span>
          </a>
          <p id="rifai-hint" class="hint">{{ t('settings.server.redoSetupHint') }}</p>
        </section>
        }

        @if (current()?.id === 'aspetto') {
        <section aria-labelledby="aspetto">
          <h2 id="aspetto" class="section-title sr-only">{{ t('settings.section.aspetto') }}</h2>
          <div class="card">
            <p class="field-label">{{ t('settings.appearance.theme') }}</p>
            <app-chip-group
              variant="segment"
              [label]="t('settings.appearance.theme')"
              [options]="themeOptions()"
              [selected]="[s().theme]"
              (changed)="setTheme($event)"
            ></app-chip-group>
            <app-switch-row
              [label]="t('settings.appearance.penombra')"
              [description]="t('settings.appearance.penombraDescription')"
              [checked]="s().penombra"
              (toggled)="setPenombra($event)"
            ></app-switch-row>
          </div>
        </section>
        }

        @if (!current()) {
          <div class="brand-header">
            <app-logo [size]="40" [wordmark]="true"></app-logo>
            <p class="hint">{{ t('settings.tagline') }}</p>
          </div>
          <p class="footer">{{ t('settings.footer', { version }) }}</p>
        }
      </main>
    </ion-content>
  `,
})
export class SettingsPage {
  private readonly service = inject(SettingsService);
  private readonly api = inject(RingLifeApi);
  private readonly plugins = inject(PluginsService);
  private readonly oggiData = inject(OggiDataService);
  protected readonly diarySync = inject(DiarySyncService);
  protected readonly credentials = inject(CredentialsService);

  /** La sezione aperta, dall'indirizzo `/impostazioni/<sezione>`. Senza, si vede l'elenco. */
  readonly section = input<string | undefined>(undefined);
  private readonly alerts = inject(AlertsService);
  private readonly backgroundBridge = inject(BackgroundBridge);
  /** Il riepilogo di Notifiche nell'elenco: quanti avvisi accesi e le ore silenziose (docs/adr/0045). */
  private alertsSummary(): string {
    const config = this.alerts.config();
    if (!config) {
      return t('settings.summary.alertsNone');
    }
    const on = config.rules.filter((r) => r.enabled).length;
    return tp('settings.summary.alerts', on, { start: config.settings.quietStart, end: config.settings.quietEnd });
  }

  /** La pagina della Guida di ogni plugin, sotto il suo interruttore. */
  protected readonly pluginGuide = PLUGIN_GUIDE;
  protected readonly t = t;
  protected readonly current = computed(() => {
    const id = SETTINGS_SECTIONS.find((item) => item === this.section());
    return id ? { id, title: sectionTitle(id) } : null;
  });

  protected readonly s = this.service.settings;
  protected readonly serverError = signal(false);
  protected readonly homeError = signal(false);
  protected readonly serverRoute = signal<Route | null>(null);
  protected readonly serverStatus = signal<'unknown' | 'checking' | 'up' | 'down'>('unknown');
  protected readonly pairing = signal(false);
  protected readonly pairError = signal<string | null>(null);
  protected readonly paired = this.credentials.paired;
  protected readonly idError = signal(false);
  protected readonly restoreMessage = signal<string | null>(null);
  protected readonly demoState = signal<'idle' | 'sending'>('idle');
  protected readonly demoMessage = signal<string | null>(null);

  /** Una riga di riepilogo per sezione, nell'elenco: si vede lo stato senza aprirla. */
  protected readonly menu = computed(() => {
    const settings = this.s();
    const profile = settings.profile;
    const enabled = PLUGIN_IDS.filter((id) => settings.plugins[id]).length;
    const theme = t(`settings.theme.${settings.theme}`);
    const summaries: Record<SettingsSectionId, string> = {
      anello:
        this.devices.linked() || settings.demoRing
          ? [
              t('settings.summary.battery', { percent: this.battery() }) +
                (this.ringSync.charging() ? `, ${t('settings.summary.charging')}` : ''),
              this.syncText(),
            ].join(' · ')
          : t('settings.summary.ringUnlinked'),
      obiettivi: t('settings.summary.goals', {
        sleep: formatHoursMinutes(settings.sleepGoalMin),
        steps: formatThousands(settings.stepsGoal),
      }),
      abitudini:
        settings.habitualCaffeine.length === 0
          ? t('settings.summary.noHabits')
          : settings.habitualCaffeine.map((h) => habitText(h)).join(' · '),
      profilo:
        profile.birthYear !== null && profile.heightCm !== null && profile.weightKg !== null
          ? t('settings.summary.profileDone')
          : t('settings.summary.profileTodo'),
      plugin: t('settings.summary.plugins', { enabled, total: PLUGIN_IDS.length }),
      notifiche: this.alertsSummary(),
      server: this.paired()
        ? t('settings.summary.serverPaired')
        : settings.serverUrl === ''
          ? t('settings.summary.serverNone')
          : t('settings.summary.serverSaved'),
      aspetto: t('settings.summary.appearance', { theme }),
    };
    return SETTINGS_SECTIONS.map((id) => ({ id, title: sectionTitle(id), summary: summaries[id] }));
  });

  protected readonly serverStatusText = computed(() => {
    if (this.s().serverUrl === '') {
      return t('settings.server.status.none');
    }
    switch (this.serverStatus()) {
      case 'checking':
        return t('settings.server.status.checking');
      case 'up':
        return this.serverRoute() === 'home' ? t('settings.server.status.upHome') : t('settings.server.status.up');
      case 'down':
        return describeApiError('offline');
      default:
        return t('settings.server.status.saved');
    }
  });

  protected readonly diarySyncText = computed(() => {
    if (!this.paired()) {
      return t('settings.diary.local');
    }
    const error = this.diarySync.error();
    if (error) {
      return t('settings.diary.failed', { reason: describeApiError(error.kind) });
    }
    const pending = this.diarySync.pending();
    if (this.diarySync.syncing()) {
      return t('settings.diary.sending');
    }
    return pending === 0 ? t('settings.diary.allSent') : tp('settings.diary.pending', pending);
  });

  protected readonly ringSync = inject(RingSyncService);
  protected readonly devices = inject(RingDeviceService);
  /** La versione del firmware: dalla scheda dell'anello, o dall'ultima lettura se la scheda non c'è ancora. */
  protected readonly firmware = computed(() => firmwareLabel(this.devices.device()?.firmware ?? this.ringSync.last()?.firmware ?? null));
  /** Il controllo del firmware, a ogni lettura, rispetto alla versione su cui RingLife è stato provato (docs/adr/0030). */
  protected readonly firmwareText = computed(() => {
    const device = this.devices.device();
    const note = device ? firmwareNote(device, Date.now()) : null;
    const base = device?.firmware ? t('settings.ring.firmwareChecked') : t('settings.ring.firmwareNext');
    return `${note ? `${note} ` : ''}${base} ${t('settings.ring.firmwareNoUpdate')}`;
  });
  protected readonly wearChangedText = computed(() => {
    const at = this.s().wear.changedAt;
    return at !== null && Date.now() - at < WEAR_NOTICE_MS ? t('settings.ring.wearChanged', { date: dateFormat(WEAR_DAY).format(new Date(at)) }) : null;
  });
  protected readonly battery = computed(() => this.ringSync.last()?.battery ?? OGGI_SAMPLE.batteryPercent);
  protected readonly syncText = computed(() => {
    const last = this.ringSync.last();
    return last ? syncedText(last.at, new Date()) : OGGI_SAMPLE.syncText;
  });
  /** Cosa sta succedendo o cosa è andato storto nel sync, in una frase. */
  protected readonly ringSyncText = computed(() => {
    if (this.ringSync.syncing()) {
      return this.ringSync.step() === 'ring' ? t('settings.ring.reading') : t('settings.ring.sending');
    }
    const ringError = this.ringSync.ringError();
    if (ringError) {
      return ringError;
    }
    const uploadError = this.ringSync.uploadError();
    if (uploadError) {
      return t('settings.ring.uploadFailed', { reason: describeApiError(uploadError.kind) });
    }
    const pending = this.ringSync.pending();
    if (pending > 0) {
      return this.ringSync.serverConnected()
        ? tp('settings.ring.pending', pending)
        : tp('settings.ring.pendingNoServer', pending);
    }
    if (this.ringSync.hasRing()) {
      return t('settings.ring.upToDate');
    }
    return this.devices.linked() ? t('settings.ring.waitingForRing') : t('settings.ring.unlinked');
  });

  /** Avvisi che non fermano il sync ma vanno detti: misure non scritte sull'anello, valori impossibili scartati. */
  protected readonly ringWarnings = computed(() => {
    const warnings: string[] = [];
    const settingsError = this.ringSync.settingsError();
    if (settingsError) {
      warnings.push(t('settings.ring.settingsNotWritten', { reason: settingsError }));
    }
    const discarded = this.ringSync.discarded();
    if (discarded > 0) {
      warnings.push(tp('settings.ring.discarded', discarded));
    }
    return warnings;
  });
  protected readonly version = APP_VERSION;
  protected readonly hrIntervals = HR_INTERVALS;
  protected readonly backgroundIntervals = BACKGROUND_INTERVALS;
  /** Gli ultimi 5 tentativi in background, riusciti o no, in parole. */
  protected readonly backgroundAttempts = computed(() =>
    this.ringSync.backgroundAttempts().slice(0, 5).map((attempt) => describeAttempt(attempt, new Date())),
  );
  protected readonly lastBackgroundText = computed(() => {
    const at = this.ringSync.lastBackground();
    return at === null ? null : t('settings.ring.lastBackground', { when: lowerFirst(syncedText(at, new Date())) });
  });
  protected readonly sleepGoals = SLEEP_GOALS;
  protected readonly stepsMin = STEPS_GOAL_MIN;
  protected readonly stepsMax = STEPS_GOAL_MAX;
  protected readonly themeOptions = computed(themeOptions);
  protected readonly languageOptions = computed(languageOptions);
  protected readonly sexOptions = computed(sexOptions);
  private readonly habits = inject(HabitualCaffeineService);
  protected readonly caffeineOptions = CAFFEINE_OPTIONS;
  protected readonly maxHabits = MAX_HABITS;
  protected readonly habitText = habitText;
  /** La bevanda e l'ora della prossima abitudine, prima di «Aggiungi». */
  protected readonly habitDrink = signal<CaffeineDrink>('coffee');
  protected readonly habitTime = signal('08:00');
  protected readonly handOptions = computed(handOptions);
  protected readonly fingerOptions = computed(fingerOptions);
  protected readonly birthMin = BIRTH_YEAR_MIN;
  protected readonly birthMax = BIRTH_YEAR_MAX;
  protected readonly heightMin = HEIGHT_MIN_CM;
  protected readonly heightMax = HEIGHT_MAX_CM;
  protected readonly weightMin = WEIGHT_MIN_KG;
  protected readonly weightMax = WEIGHT_MAX_KG;
  protected readonly pluginIds = PLUGIN_IDS;
  protected readonly pluginInfo = computed(pluginInfo);

  constructor() {
    // I parametri dei plugin vengono dal server: si leggono aprendo le Impostazioni, non solo da Oggi.
    void this.plugins.refresh();
    // Il registro delle letture in background cambia anche ad app aperta (un'automazione di Comandi).
    void this.ringSync.loadBackgroundAttempts();
  }


  protected formatGoal(minutes: number): string {
    return formatHoursMinutes(minutes);
  }

  protected formatSteps(value: number): string {
    return formatThousands(value);
  }

  protected syncNow(): void {
    void this.ringSync.sync();
  }

  protected setDemoRing(on: boolean): void {
    void this.service.update({ demoRing: on });
  }

  protected backgroundLabel(minutes: number): string {
    if (minutes === 0) {
      return t('settings.ring.backgroundOff');
    }
    return minutes < 60
      ? t('settings.ring.backgroundMinutes', { minutes })
      : tp('settings.ring.backgroundHours', minutes / 60);
  }

  /** Misure che l'anello aveva perso e che l'ultima lettura ha riacceso (docs/adr/0049). */
  protected readonly measuresRestoredText = computed(() => {
    const restored = this.ringSync.measuresRestored();
    if (!restored) {
      return null;
    }
    // «alle 07:41», «ieri alle 22:10»: the time phrase without «Sincronizzato».
    const when = syncedWhen(restored.at, new Date());
    return t('settings.ring.measuresRestored', { names: restored.names.join(', '), when });
  });

  /** Apre Comandi per creare le automazioni (docs/adr/0048). */
  protected openShortcuts(): void {
    void this.backgroundBridge.openShortcuts();
  }

  protected setBackground(patch: Partial<{ intervalMin: number; batteryAlerts: boolean }>): void {
    void this.service.update({ background: { ...this.s().background, ...patch } });
  }

  protected setInterval(value: string): void {
    void this.service.updateRing({ hrIntervalMin: Number(value) });
  }

  protected setRing(patch: { stress?: boolean; spo2?: boolean; hrv?: boolean; temperature?: boolean }): void {
    void this.service.updateRing(patch);
  }

  protected setSleepGoal(value: string): void {
    void this.service.update({ sleepGoalMin: Number(value) });
  }

  protected setTime(field: 'bedtime' | 'wakeTime', input: HTMLInputElement): void {
    if (isValidTime(input.value)) {
      void this.service.update({ [field]: input.value });
    } else {
      // Campo svuotato: torna all'ultimo orario valido.
      input.value = this.s()[field];
    }
  }

  protected setSteps(input: HTMLInputElement): void {
    const value = Number(input.value);
    if (input.value.trim() === '' || !Number.isFinite(value)) {
      input.value = String(this.s().stepsGoal);
      return;
    }
    void this.service.update({ stepsGoal: value }).then(() => (input.value = String(this.s().stepsGoal)));
  }

  protected setWear(field: 'hand' | 'finger', codes: string[]): void {
    // Scelta singola: un secondo tocco sulla voce attiva non cambia niente.
    if (codes.length > 0) {
      const patch = field === 'hand' ? { hand: codes[0] as WearHand } : { finger: codes[0] as WearFinger };
      void this.service.updateWear(patch, Date.now());
    }
  }

  protected setHabitDrink(codes: string[]): void {
    const code = codes[0];
    if (code === 'coffee' || code === 'tea' || code === 'energy' || code === 'other') {
      this.habitDrink.set(code);
    }
  }

  protected setHabitTime(input: HTMLInputElement): void {
    if (isValidTime(input.value)) {
      this.habitTime.set(input.value);
    } else {
      input.value = this.habitTime();
    }
  }

  /** Nuova caffeina abituale (docs/adr/0036): da oggi il Diario la segna da solo. */
  protected addHabit(): Promise<void> {
    return this.habits.add(this.habitDrink(), this.habitTime());
  }

  protected removeHabitLabel(habit: HabitualCaffeine): string {
    return t('settings.habits.removeLabel', { habit: habitText(habit) });
  }

  protected removeHabit(id: string): Promise<void> {
    return this.habits.remove(id);
  }

  protected setSex(codes: string[]): void {
    // Gruppo a scelta singola: un secondo tocco sulla voce attiva non cambia nulla.
    if (codes.length > 0) {
      void this.service.updateProfile({ sex: codes[0] as Sex });
    }
  }

  /** Campo del profilo: vuoto cancella il valore; fuori scala non cambia niente e la scheda torna all'ultimo valore. */
  protected setProfileNumber(field: ProfileNumberField, input: HTMLInputElement): void {
    const text = input.value.trim();
    const current = this.s().profile[field];
    if (text === '') {
      void this.service.updateProfile({ [field]: null });
      return;
    }
    const value = Number(text);
    const [min, max] = PROFILE_LIMITS[field];
    if (!Number.isFinite(value) || value < min || value > max) {
      input.value = current === null ? '' : String(current);
      return;
    }
    void this.service.updateProfile({ [field]: value }).then(() => {
      const saved = this.s().profile[field];
      input.value = saved === null ? '' : String(saved);
    });
  }

  /** Il plugin con parametri da mostrare: acceso su questo telefono e sul server, e con almeno un parametro. */
  protected configurable(id: PluginId) {
    return this.s().plugins[id]
      ? this.plugins.views().find((v) => v.manifest.id === id && v.enabled && v.manifest.config.length > 0)
      : undefined;
  }

  protected setPlugin(id: PluginId, enabled: boolean): void {
    void this.service.setPlugin(id, enabled).then(() => this.plugins.pushEnabled(id, enabled));
  }

  protected setServer(input: HTMLInputElement): void {
    const typed = input.value.trim();
    const normalized = normalizeServerUrl(typed);
    // Un indirizzo non valido non si salva e non cancella quello buono: resta l'avviso.
    if (typed !== '' && normalized === '') {
      this.serverError.set(true);
      return;
    }
    this.serverError.set(false);
    if (normalized !== this.s().serverUrl) {
      // L'accesso appartiene al server per cui e' stato rilasciato: un altro indirizzo parte da zero.
      void this.credentials.forget();
      this.serverStatus.set('unknown');
      this.pairError.set(null);
    }
    void this.service.update({ serverUrl: normalized });
    input.value = normalized;
  }

  protected setHome(input: HTMLInputElement): void {
    const typed = input.value.trim();
    // Chi scrive solo «192.168.1.20:8080» intende l'indirizzo di casa: il prefisso si aggiunge da sé.
    const withScheme = typed !== '' && !/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? `http://${typed}` : typed;
    const normalized = normalizeHomeUrl(withScheme);
    // Un indirizzo non valido non si salva e non cancella quello buono: resta l'avviso.
    if (typed !== '' && normalized === '') {
      this.homeError.set(true);
      return;
    }
    this.homeError.set(false);
    this.serverStatus.set('unknown');
    void this.service.update({ homeUrl: normalized });
    input.value = normalized;
  }

  protected async checkServer(): Promise<void> {
    this.serverStatus.set('checking');
    const route = await this.api.healthRoute();
    this.serverRoute.set(route);
    this.serverStatus.set(route !== null ? 'up' : 'down');
  }

  protected async pair(secret: HTMLInputElement): Promise<void> {
    const value = secret.value;
    if (value.trim() === '') {
      this.pairError.set(t('settings.server.secretMissing'));
      return;
    }
    this.pairing.set(true);
    this.pairError.set(null);
    try {
      await this.api.register(value);
      secret.value = '';
      this.serverStatus.set('up');
      // Un telefono senza diario che si collega a un dispositivo già noto al server ritrova il suo diario.
      if (this.diarySync.isBlank()) {
        const added = await this.diarySync.restore();
        if (added > 0) {
          this.restoreMessage.set(this.restoredText(added));
        }
      }
    } catch (error) {
      const kind = error instanceof ApiError ? error.kind : toApiError(error).kind;
      this.pairError.set(describeApiError(kind));
    } finally {
      this.pairing.set(false);
    }
  }

  /** Carica i dati inventati e poi rilegge Oggi: prova il percorso intero senza l'anello. */
  protected async uploadDemo(): Promise<void> {
    this.demoState.set('sending');
    this.demoMessage.set(null);
    try {
      const now = new Date();
      const offset = tzOffsetMin(now);
      const { samples, sessions } = buildDemoData(now, offset);
      const sleep = await this.api.uploadSleep(sessions, offset);
      const data = await this.api.uploadSamples(samples, offset);
      await this.oggiData.refresh(now);
      this.demoMessage.set(
        t('settings.server.demoUploaded', {
          samples: data.inserted,
          nights: sleep.inserted,
          duplicates: data.duplicates + sleep.duplicates,
        }),
      );
    } catch (error) {
      const kind = error instanceof ApiError ? error.kind : toApiError(error).kind;
      this.demoMessage.set(describeApiError(kind));
    } finally {
      this.demoState.set('idle');
    }
  }

  protected async useId(input: HTMLInputElement): Promise<void> {
    const ok = await this.credentials.useHardwareId(input.value);
    this.idError.set(!ok && input.value.trim() !== '');
    if (ok) {
      input.value = '';
    }
  }

  protected async restoreDiary(): Promise<void> {
    this.restoreMessage.set(null);
    const added = await this.diarySync.restore();
    const error = this.diarySync.error();
    this.restoreMessage.set(
      error
        ? t('settings.server.restoreFailed', { reason: describeApiError(error.kind) })
        : added === 0
          ? t('settings.server.restoreNothing')
          : this.restoredText(added),
    );
  }

  private restoredText(added: number): string {
    return tp('settings.server.restored', added);
  }

  protected sendDiary(): void {
    void this.diarySync.sync();
  }

  protected unpair(): void {
    void this.credentials.forget();
  }

  protected setTheme(codes: string[]): void {
    // Gruppo a scelta singola: un secondo tocco sulla voce attiva non deve lasciare l'app senza tema.
    if (codes.length > 0) {
      void this.service.update({ theme: codes[0] as ThemeChoice });
    }
  }

  protected setLanguage(codes: string[]): void {
    // Same as the theme: a second tap on the active choice keeps it.
    if (codes.length > 0) {
      void this.service.update({ language: codes[0] as LanguageChoice }).then(() => this.reloadServerTexts());
    }
  }

  /**
   * Plugin cards, alert names and the alert catalogue come written by the server in the language of the last request
   * (docs/adr/0054): after a change they are fetched again, so they follow the new language.
   */
  private reloadServerTexts(): void {
    if (this.paired() === null) {
      return;
    }
    void this.plugins.refresh();
    void this.alerts.refresh();
    void this.alerts.loadConfig();
  }

  protected setPenombra(enabled: boolean): void {
    void this.service.update({ penombra: enabled });
  }
}

/**
 * Lowers only the first letter: «Sincronizzato alle…» becomes «sincronizzato alle…» while an English month name
 * («on 3 December») keeps its capital.
 */
function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
