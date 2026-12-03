import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { RouterLink } from '@angular/router';
import { InfoLinkComponent } from '../guida/info-link.component';
import { LogoComponent } from '../brand/logo.component';
import { HrChartComponent } from '../shared/hr-chart.component';
import { ChipGroupComponent } from '../shared/chip-group.component';
import { estimatedMaxHr } from '../indici/cardio';
import { SettingsService } from '../settings/settings.service';
import { HR_ZONES, zoneLabel, zoneOf } from './hr-zones';
import { t } from '../i18n/i18n';
import { LiveSessionService } from './live-session.service';
import { SessionHistoryService } from './session-history.service';
import { ZoneTimesComponent } from './zone-times.component';
import {
  SessionMode,
  breathPhase,
  formatElapsed,
  normalizeSessionMode,
  sessionStats,
} from './session.model';
import {
  Activity,
  RECOVERY_MS,
  activityLabel,
  activityOptions,
  isActivity,
  recoveryText,
  targetStanding,
  targetText,
} from './training';

/** Le scelte della zona obiettivo: nessuna o una delle cinque. */
function targetOptions(): { code: string; label: string }[] {
  return [{ code: 'none', label: t('session.targetNone') }, ...HR_ZONES.map((z) => ({ code: String(z.zone), label: String(z.zone) }))];
}

/**
 * Sessione a schermo intero (docs/adr/0024, docs/adr/0042): la respirazione guidata con il battito dal vivo, o
 * l'allenamento con attività, zona obiettivo, pausa, recupero del battito e calorie. Uscendo dalla pagina la sessione si
 * ferma e l'anello si scollega.
 */
@Component({
  selector: 'app-session',
  imports: [
    InfoLinkComponent,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    LogoComponent,
    HrChartComponent,
    RouterLink,
    ZoneTimesComponent,
    ChipGroupComponent,
  ],
  styleUrl: './session.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            defaultHref="/tabs/corpo"
            text=""
            [attr.aria-label]="t('session.back')"
          ></ion-back-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="page">
        <h1>
          {{ breathing() ? t('session.name.respirazione') : t('session.name.allenamento') }}
          <app-info [topic]="breathing() ? 'respirazione' : 'allenamento'"></app-info>
        </h1>

        @switch (live.status()) {
          @case ('idle') {
            @if (breathing()) {
              <p>{{ t('session.breathingIntro') }}</p>
            } @else {
              <p>{{ t('session.trainingIntro') }}</p>
              <div class="choice">
                <p class="choice-label" id="attivita">{{ t('session.activity') }}</p>
                <app-chip-group
                  [label]="t('session.activity')"
                  [options]="activities()"
                  [selected]="[activity()]"
                  (changed)="chooseActivity($event)"
                ></app-chip-group>
              </div>
              @if (maxHr()) {
                <div class="choice">
                  <p class="choice-label">{{ t('session.targetZone') }}</p>
                  <app-chip-group
                    [label]="t('session.targetZone')"
                    [options]="targetOptions()"
                    [selected]="[target() === null ? 'none' : '' + target()]"
                    (changed)="chooseTarget($event)"
                  ></app-chip-group>
                  @if (target(); as zone) {
                    <p class="hint">
                      {{
                        t('session.targetRange', {
                          zone: zoneText(zone),
                          from: bounds()[zone - 1].from,
                          to: bounds()[zone - 1].to,
                        })
                      }}
                    </p>
                  }
                </div>
              } @else {
                <p class="hint">{{ t('session.needBirthYear') }}</p>
              }
            }
            <p class="hint">{{ t('session.wearHint') }}</p>
            <button type="button" class="button primary" (click)="start()">{{ t('session.start') }}</button>
          }
          @case ('connecting') {
            <div class="wait" role="status">
              <app-logo [size]="48" [animated]="true"></app-logo>
              <p>{{ t('session.connecting') }}</p>
            </div>
          }
          @case ('error') {
            <p class="error" role="alert">{{ live.error() }}</p>
            <button type="button" class="button primary" (click)="start()">{{ t('session.retry') }}</button>
          }
          @case ('recovering') {
            <h2>{{ t('session.recoveryTitle') }}</h2>
            <p>{{ t('session.recoveryIntro') }}</p>
            <div class="reading" role="status">
              @if (live.bpm(); as bpm) {
                <span class="bpm">{{ bpm }}</span>
                <span class="unit">{{ t('session.bpm') }}</span>
              }
            </div>
            <p class="elapsed" aria-live="off">{{ recoveryLeft() }} s</p>
            <button type="button" class="button" (click)="skip()">{{ t('session.skip') }}</button>
          }
          @case ('ended') {
            <h2>{{ t('session.summaryTitle') }}</h2>
            <dl class="stats">
              @if (!breathing()) {
                <div>
                  <dt>{{ t('session.activity') }}</dt>
                  <dd class="word">{{ activityName() }}</dd>
                </div>
              }
              <div>
                <dt>{{ t('session.duration') }}</dt>
                <dd>{{ elapsedText() }}</dd>
              </div>
              @if (stats(); as s) {
                @if (breathing()) {
                  <div>
                    <dt>{{ t('session.hrStart') }}</dt>
                    <dd>{{ s.start }} <small>{{ t('session.bpm') }}</small></dd>
                  </div>
                  <div>
                    <dt>{{ t('session.hrEnd') }}</dt>
                    <dd>{{ s.end }} <small>{{ t('session.bpm') }}</small></dd>
                  </div>
                } @else {
                  <div>
                    <dt>{{ t('session.hrAvg') }}</dt>
                    <dd>{{ s.avg }} <small>{{ t('session.bpm') }}</small></dd>
                  </div>
                  <div>
                    <dt>{{ t('session.hrMax') }}</dt>
                    <dd>{{ s.max }} <small>{{ t('session.bpm') }}</small></dd>
                  </div>
                  @if (live.kcal() !== null) {
                    <div>
                      <dt>{{ t('session.calories') }}</dt>
                      <dd>{{ live.kcal() }} <small>kcal</small></dd>
                    </div>
                  }
                }
              } @else {
                <div>
                  <dt>{{ t('session.hr') }}</dt>
                  <dd>{{ t('session.noValue') }}</dd>
                </div>
              }
            </dl>
            @if (!breathing() && stats()) {
              @if (live.recovery(); as r) {
                <p class="recovery"><strong>{{ t('session.recoveryLabel') }}</strong> {{ recovery(r) }}</p>
              } @else {
                <p class="hint">{{ t('session.recoveryNotMeasured') }}</p>
              }
              @if (live.kcal() === null) {
                <p class="hint">{{ t('session.needProfile') }}</p>
              }
            }
            @if (live.samples().length > 1) {
              <app-hr-chart [points]="live.samples()" [interactive]="true"></app-hr-chart>
              <p class="hint">{{ t('session.chartHint') }}</p>
            }
            @if (!breathing() && live.samples().length > 0) {
              <h2>{{ t('session.zonesTitle') }} <app-info topic="zone-battito"></app-info></h2>
              @if (maxHr(); as max) {
                <app-zone-times [samples]="live.samples()" [maxHr]="max"></app-zone-times>
              } @else {
                <p class="hint">{{ t('session.needBirthYear') }}</p>
              }
            }
            <div class="actions">
              <button type="button" class="button primary" (click)="restart()">{{ t('session.restart') }}</button>
              <a class="button" routerLink="/sessioni">{{ t('session.history') }}</a>
            </div>
          }
          @default {
            <!-- waiting / live / paused -->
            @if (breathing()) {
              <div class="breath" [attr.data-phase]="phase().phase" aria-live="polite">
                <div
                  class="circle"
                  [style.transform]="
                    reduceMotion ? null : 'scale(' + (0.55 + 0.45 * phase().openness) + ')'
                  "
                ></div>
                <p class="phase">
                  {{ phase().phase === 'inspira' ? t('session.inhale') : t('session.exhale') }}
                  <span class="count">{{ phase().remaining }}</span>
                </p>
              </div>
            } @else {
              <p class="activity">{{ activityName() }}</p>
            }
            <div class="reading" role="status">
              @if (live.status() === 'paused') {
                <span class="paused">{{ t('session.paused') }}</span>
              } @else if (live.bpm(); as bpm) {
                <span class="bpm">{{ bpm }}</span>
                <span class="unit">{{ t('session.bpm') }}</span>
              } @else {
                <span class="hint">{{ t('session.locking') }}</span>
              }
            </div>
            @if (!breathing() && live.status() !== 'paused') {
              @if (maxHr(); as max) {
                @if (live.bpm(); as bpm) {
                  <div class="zone-now">
                    <p class="zone-label">{{ zoneText(zoneAt(bpm, max)) }}</p>
                    <div class="zone-strip" aria-hidden="true">
                      @for (z of zones; track z.zone) {
                        <span
                          [class.is-on]="z.zone === zoneAt(bpm, max)"
                          [class.is-target]="z.zone === live.options()?.targetZone"
                        ></span>
                      }
                    </div>
                    @if (standing(); as st) {
                      <p
                        class="target"
                        [attr.data-tone]="st === 'dentro' ? null : 'peggio'"
                        aria-live="polite"
                      >
                        @if (st !== 'dentro') {
                          <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M8 2.5 14.5 13.5h-13z"></path>
                            <path d="M8 6.5v3.5"></path>
                          </svg>
                        }
                        {{ targetWords(st) }}
                      </p>
                    }
                  </div>
                }
              } @else {
                <p class="hint">{{ t('session.needBirthYear') }}</p>
              }
            }
            <p class="elapsed">{{ elapsedText() }}</p>
            <app-hr-chart [points]="live.samples()" [live]="true"></app-hr-chart>
            <div class="actions">
              @if (!breathing()) {
                @if (live.status() === 'paused') {
                  <button type="button" class="button primary" (click)="resume()">{{ t('session.resume') }}</button>
                } @else {
                  <button type="button" class="button" (click)="pause()">{{ t('session.pause') }}</button>
                }
              }
              <button type="button" class="button" (click)="finish()">{{ t('session.finish') }}</button>
            </div>
          }
        }

        <p class="disclaimer">{{ t('session.disclaimer') }}</p>
      </main>
    </ion-content>
  `,
})
export class SessionPage {
  protected readonly live = inject(LiveSessionService);
  protected readonly t = t;
  private readonly history = inject(SessionHistoryService);

  /** Dalla rotta `/sessione/:mode`; `battito` è il vecchio nome dell'allenamento. */
  readonly mode = input<string>('respirazione');
  private readonly currentMode = computed<SessionMode>(
    () => normalizeSessionMode(this.mode()) ?? 'respirazione',
  );
  protected readonly breathing = computed(() => this.currentMode() === 'respirazione');

  protected readonly reduceMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** L'orologio della schermata: avanza ogni decimo di secondo durante la sessione. */
  private readonly now = signal(Date.now());
  private readonly timer = setInterval(() => this.now.set(Date.now()), 100);

  protected readonly phase = computed(() =>
    breathPhase(this.now() - (this.live.startedAt() ?? this.now())),
  );
  protected readonly elapsedText = computed(() => formatElapsed(this.live.activeMs(this.now())));
  protected readonly stats = computed(() => sessionStats(this.live.samples()));
  protected readonly recoveryLeft = computed(() => {
    const end = this.live.endedAt();
    return end === null ? 60 : Math.max(0, Math.ceil((RECOVERY_MS - (this.now() - end)) / 1000));
  });

  protected readonly activities = computed(() => activityOptions());
  protected readonly targetOptions = computed(() => targetOptions());
  /** Le scelte proposte: quelle dell'ultimo allenamento. */
  protected readonly activity = signal<Activity>(
    this.history.lastTraining()?.activity ?? 'camminata',
  );
  protected readonly target = signal<number | null>(
    this.history.lastTraining()?.targetZone ?? null,
  );
  protected readonly activityName = computed(() =>
    activityLabel(this.live.options()?.activity ?? this.activity()),
  );

  private readonly settings = inject(SettingsService);
  protected readonly zones = HR_ZONES;
  /** Il battito massimo stimato dall'età del profilo (docs/adr/0031); senza anno di nascita non ci sono zone. */
  protected readonly maxHr = computed(() => {
    const birthYear = this.settings.settings().profile.birthYear;
    return birthYear === null ? null : estimatedMaxHr(new Date().getFullYear() - birthYear);
  });
  protected readonly bounds = computed(() => {
    const max = this.maxHr() ?? 0;
    return HR_ZONES.map((z) => ({ from: Math.round(z.from * max), to: Math.round(z.to * max) }));
  });
  protected readonly zoneAt = zoneOf;
  /** Dove sta il battito rispetto alla zona obiettivo, se c'è. */
  protected readonly standing = computed(() => {
    const target = this.live.options()?.targetZone ?? null;
    const bpm = this.live.bpm();
    const max = this.maxHr();
    return target === null || bpm === null || max === null
      ? null
      : targetStanding(bpm, max, target);
  });

  protected zoneText(zone: number): string {
    return zoneLabel(zone);
  }

  protected targetWords = targetText;
  protected recovery = recoveryText;

  constructor() {
    this.live.reset();
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.timer);
      // Uscendo si ferma sempre: l'anello deve tornare libero.
      void this.live.stop();
    });
  }

  protected chooseActivity(codes: string[]): void {
    // Una sola scelta, sempre: un secondo tocco sulla stessa non la toglie.
    if (isActivity(codes[0])) {
      this.activity.set(codes[0]);
    }
  }

  protected chooseTarget(codes: string[]): void {
    const zone = Number(codes[0]);
    this.target.set(Number.isInteger(zone) && zone >= 1 && zone <= 5 ? zone : null);
  }

  protected start(): void {
    const options = this.breathing()
      ? null
      : { activity: this.activity(), targetZone: this.maxHr() ? this.target() : null };
    void this.live.start(this.currentMode(), Date.now, options);
  }

  protected pause(): void {
    void this.live.pause();
  }

  protected resume(): void {
    void this.live.resume();
  }

  protected finish(): void {
    void this.live.finish();
  }

  protected skip(): void {
    void this.live.skipRecovery();
  }

  protected restart(): void {
    this.live.reset();
    this.start();
  }
}
