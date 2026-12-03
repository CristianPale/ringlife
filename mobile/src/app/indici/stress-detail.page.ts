import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { DaysService } from '../api/days.service';
import { DayPickerComponent } from '../shared/day-picker.component';
import { chosenDay, dayName, daysUpTo, daysWith } from '../shared/day-history';
import { stressFromServer } from './stress.from-server';
import { STRESS_SAMPLE } from './stress.sample';
import { NoDataComponent } from '../shared/no-data.component';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { LivellaComponent } from '../livella/livella.component';
import { ZoneBadgeComponent } from '../oggi/zone-badge.component';
import { ChipGroupComponent, ChipOption } from '../shared/chip-group.component';
import { SignalRowComponent } from '../shared/signal-row.component';
import { HourlyStressComponent } from './hourly-stress.component';
import { HIGH_STRESS, STRESS_WEIGHTS, hoursWithData, sharePercent, verdictFor } from './stress.model';
import { STRESS_DATA } from './stress.data';
import { TrendChartComponent } from './trend-chart.component';
import { InfoLinkComponent } from '../guida/info-link.component';
import { dateFormat, t } from '../i18n/i18n';

const RANGE_DAYS = ['7', '30', '90'] as const;

function rangeOptions(): ChipOption[] {
  return RANGE_DAYS.map((code) => ({ code, label: t('indici.range', { count: code }) }));
}

function formulaRows(): { label: string; weight: number }[] {
  return [
    { label: t('indici.stress.formula.load'), weight: STRESS_WEIGHTS['stress-load'] },
    { label: t('indici.stress.formula.evening'), weight: STRESS_WEIGHTS['stress-evening'] },
  ];
}

/**
 * Dettaglio dell'indice Stress: com'è andata la giornata, lo stress ora per ora, i due segnali con il loro peso,
 * l'andamento a 7, 30 o 90 giorni e la formula. Più alto è l'indice, più la giornata è stata tranquilla.
 */
@Component({
  selector: 'app-stress-detail',
  imports: [
    InfoLinkComponent,
    DayPickerComponent,
    NoDataComponent,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    ZoneBadgeComponent,
    LivellaComponent,
    SignalRowComponent,
    ChipGroupComponent,
    TrendChartComponent,
    HourlyStressComponent,
  ],
  styleUrl: './stress-detail.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/oggi" text="" [attr.aria-label]="t('indici.backToToday')"></ion-back-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (hasData()) {
      <main class="page" data-domain="stress">
        @if (stressDays().length > 1) {
          <app-day-picker [days]="stressDays()" [selected]="selectedDay()" (changed)="requested.set($event)"></app-day-picker>
        } @else {
          <p class="eyebrow">{{ dayText() }}</p>
        }
        <h1 class="verdict">{{ verdict().title }}</h1>

        <section class="hero" [attr.aria-label]="t('indici.stress.heroLabel')">
          <div class="hero-head">
            <span class="number">{{ data().value }}</span>
            <span class="hero-side">
              <app-zone-badge [zone]="data().zone"></app-zone-badge>
              <span class="of">{{ t('indici.stress.of') }}</span>
            </span>
          </div>
          <app-livella
            [deviation]="data().indexDeviation"
            [width]="342"
            [labels]="indexLabels()"
            [description]="t('indici.outOf100', { value: data().value })"
          ></app-livella>
          @if (data().source === 'esempio') {
            <p class="sample-note">{{ t('indici.sampleNote') }}</p>
          }
          <p class="verdict-detail">{{ verdict().detail }}</p>
          <p class="verdict-detail">{{ t('indici.stress.higherCalmer') }}</p>
        </section>

        @if (hasHours()) {
          <section aria-labelledby="ore">
            <h2 id="ore" class="section-title">{{ t('indici.stress.hoursTitle') }}</h2>
            <app-hourly-stress [values]="data().byHour"></app-hourly-stress>
            <p class="note">{{ t('indici.stress.hoursNote', { threshold: highStress }) }}</p>
            @if (shareText(); as text) {
              <p class="plain">{{ text }}</p>
            }
          </section>
        }

        <section aria-labelledby="segnali">
          <h2 id="segnali" class="section-title">{{ t('indici.stress.signalsTitle') }} <app-info topic="stress"></app-info></h2>
          <ul class="signals">
            @for (s of data().signals; track s.id) {
              <li><app-signal-row [signal]="s" domain="stress" [showAverage]="false"></app-signal-row></li>
            }
          </ul>
        </section>

        <section aria-labelledby="andamento">
          <h2 id="andamento" class="section-title">{{ t('indici.trend') }}</h2>
          <app-chip-group
            class="ranges"
            variant="segment"
            [label]="t('indici.period')"
            [options]="ranges()"
            [selected]="[range()]"
            (changed)="setRange($event)"
          ></app-chip-group>
          <app-trend-chart [values]="series()" [label]="t('indici.stress.name')" domain="stress"></app-trend-chart>
        </section>

        <details class="formula">
          <summary>{{ t('indici.howCalculated') }}</summary>
          <p>{{ t('indici.stress.formulaText') }}</p>
          <ul>
            @for (row of formulaRows(); track row.label) {
              <li>
                <span>{{ row.label }}</span>
                <span>{{ percent(row.weight) }}%</span>
              </li>
            }
          </ul>
          <p class="version">{{ t('indici.stress.formulaVersion') }}</p>
        </details>

        <p class="disclaimer">{{ t('indici.disclaimer') }}</p>
      </main>
      } @else {
        <app-no-data [title]="t('indici.stress.name')"></app-no-data>
      }
    </ion-content>
  `,
})
export class StressDetailPage {
  protected readonly t = t;
  private readonly latest = inject(STRESS_DATA);
  private readonly days = inject(DaysService);
  /** Il giorno da mostrare, dall'indirizzo (`?giorno=2026-11-17`). */
  readonly giorno = input<string | undefined>(undefined);
  /** Scelto con le frecce; riparte dall'indirizzo quando l'indirizzo cambia. `null` = il giorno più recente. */
  protected readonly requested = linkedSignal<string | null>(() => this.giorno() ?? null);
  protected readonly stressDays = computed(() => (this.days.connected() ? daysWith(this.days.days(), (d) => !!d.scores['stress']) : []));
  protected readonly selectedDay = computed(() => chosenDay(this.requested(), this.stressDays()));
  private readonly source = computed(() => {
    const day = this.selectedDay();
    return day === null ? this.latest() : stressFromServer(STRESS_SAMPLE, daysUpTo(this.days.days(), day));
  });
  /** Il server non ha ancora questo risultato: la pagina dice «nessun dato», mai l'esempio. */
  protected readonly hasData = computed(() => this.source() !== null);
  protected readonly data = computed(() => this.source()!);
  protected readonly ranges = computed(() => rangeOptions());
  protected readonly formulaRows = computed(() => formulaRows());
  protected readonly highStress = HIGH_STRESS;

  protected readonly range = signal('30');
  protected readonly verdict = computed(() => verdictFor(this.data().value));
  protected readonly series = computed(() => this.data().history.slice(-Number(this.range())));
  protected readonly indexLabels = computed(() => {
    const range = this.data().indexRange;
    return range ? { low: String(Math.round(range.low)), high: String(Math.round(range.high)) } : null;
  });
  protected readonly hasHours = computed(() => hoursWithData(this.data().byHour) > 0);

  protected readonly dayText = computed(() => {
    const text = dateFormat({
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'Europe/Rome',
    }).format(this.data().date);
    return t('indici.stress.dayOf', { date: text });
  });

  protected readonly shareText = computed(() => {
    const share = this.data().highShare;
    return share === null ? null : t('indici.stress.share', { percent: sharePercent(share) });
  });

  protected percent(weight: number): number {
    return Math.round(weight * 100);
  }

  protected setRange(codes: string[]): void {
    // Il gruppo è a scelta singola: un secondo tocco sulla stessa voce non deve lasciare il grafico senza periodo.
    if (codes.length > 0) {
      this.range.set(codes[0]);
    }
  }
}
