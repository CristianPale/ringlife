import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { DaysService } from '../api/days.service';
import { formatSignedTemperature } from '../andamento/andamento.model';
import { MeasureControlComponent } from '../misura/measure-control.component';
import { RingSyncService } from '../ring/ring-sync.service';
import { TemperatureLogService } from '../ring/temperature-log.service';
import { SettingsService } from '../settings/settings.service';
import { dayName } from '../shared/day-history';
import { celsiusText, dayChart, romeDay, temperatureDay, timeText } from './temperatura.model';
import { InfoLinkComponent } from '../guida/info-link.component';
import { t, tp } from '../i18n/i18n';

const CHART_W = 340;
const CHART_H = 120;

/**
 * Temperatura (docs/adr/0033): l'ultima misura dell'anello, le misure di oggi ogni 30 minuti, lo scostamento della
 * notte dalla tua media e «Misura ora», che fa misurare l'anello adesso (circa 30 secondi). È la stima dell'anello dalla
 * pelle del dito, non la misura di un termometro.
 */
@Component({
  selector: 'app-temperatura',
  imports: [InfoLinkComponent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, RouterLink, MeasureControlComponent],
  styleUrl: './temperatura.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/oggi" text="" [attr.aria-label]="t('temperatura.backToToday')"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ t('temperatura.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="page">
        @if (latest(); as last) {
          <section class="hero" [attr.aria-label]="t('temperatura.lastLabel')">
            <p class="eyebrow">{{ t('temperatura.lastEyebrow') }}</p>
            <p class="value"><span class="number">{{ celsius(last.celsius) }}</span> <span class="unit">°C</span></p>
            <p class="when">{{ lastWhen() }}</p>
          </section>
        } @else {
          <section class="hero" [attr.aria-label]="t('temperatura.lastLabel')">
            <p class="eyebrow">{{ t('temperatura.noneEyebrow') }}</p>
            <p class="plain">
              @if (temperatureOn()) {
                {{ t('temperatura.noneAutoOn') }}
              } @else {
                {{ t('temperatura.noneAutoOff') }}
              }
            </p>
          </section>
        }

        <div class="read">
          <app-measure-control kind="temperature"></app-measure-control>
          <p class="hint">
            @if (ringSync.measuring() === 'temperature') {
              {{ t('temperatura.measuringHint') }}
            } @else {
              {{ t('temperatura.idleHint') }}
            }
          </p>
        </div>

        @if (today(); as day) {
          <section aria-labelledby="oggi">
            <h2 id="oggi" class="section-title">{{ t('temperatura.today') }}</h2>
            <svg class="chart" [attr.viewBox]="'0 0 ' + chartW + ' ' + chartH" role="img" [attr.aria-label]="chartSummary()">
              <polyline class="line" [attr.points]="chart()!.line"></polyline>
              @for (p of chart()!.points; track $index) {
                <circle class="dot" [attr.cx]="p.x" [attr.cy]="p.y" r="2.5"></circle>
              }
            </svg>
            <div class="axis" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
            <ul class="facts">
              <li><span>{{ t('temperatura.todayCount') }}</span><strong>{{ day.readings.length }}</strong></li>
              <li>
                <span>{{ t('temperatura.lowest') }}</span><strong>{{ reading(day.min.celsius, day.min.ts) }}</strong>
              </li>
              <li>
                <span>{{ t('temperatura.highest') }}</span><strong>{{ reading(day.max.celsius, day.max.ts) }}</strong>
              </li>
            </ul>
          </section>
        }

        @if (nightDeviation(); as deviation) {
          <section aria-labelledby="notte">
            <h2 id="notte" class="section-title">{{ t('temperatura.night') }} <app-info topic="temperatura"></app-info></h2>
            <p class="plain">
              <strong>{{ deviation }}</strong> {{ t('temperatura.nightText') }}
            </p>
            <a class="link" routerLink="/tabs/andamento">{{ t('temperatura.nightLink') }}</a>
          </section>
        }

        <p class="disclaimer">{{ t('temperatura.disclaimer') }}</p>
      </main>
    </ion-content>
  `,
})
export class TemperaturaPage {
  private readonly log = inject(TemperatureLogService);
  private readonly days = inject(DaysService);
  private readonly settings = inject(SettingsService);
  protected readonly ringSync = inject(RingSyncService);

  protected readonly t = t;
  protected readonly chartW = CHART_W;
  protected readonly chartH = CHART_H;
  protected readonly latest = this.log.latest;
  protected readonly temperatureOn = computed(() => this.settings.settings().ring.temperature);

  protected readonly lastWhen = computed(() => {
    const last = this.latest();
    if (!last) {
      return '';
    }
    const when = t('temperatura.when', { day: dayName(romeDay(last.ts), new Date()), time: timeText(last.ts) }).replace(/^./, (c) =>
      c.toUpperCase(),
    );
    return last.manual ? t('temperatura.whenManual', { when }) : when;
  });
  protected readonly today = computed(() => temperatureDay(this.log.readings(), romeDay(Date.now())));
  protected readonly chart = computed(() => {
    const day = this.today();
    return day ? dayChart(day, CHART_W, CHART_H) : null;
  });
  protected readonly chartSummary = computed(() => {
    const day = this.today();
    return day
      ? tp('temperatura.chart', day.readings.length, { min: celsiusText(day.min.celsius), max: celsiusText(day.max.celsius) })
      : '';
  });
  /** Lo scostamento della notte più recente dalla tua media, dal server. */
  protected readonly nightDeviation = computed(() => {
    const all = this.days.days();
    for (let i = all.length - 1; i >= 0; i--) {
      const value = all[i].metrics['temp_deviation']?.value;
      if (typeof value === 'number') {
        return formatSignedTemperature(value);
      }
    }
    return null;
  });

  protected celsius(value: number): string {
    return celsiusText(value);
  }

  /** «36,4 °C alle 14:30». */
  protected reading(celsius: number, ts: number): string {
    return t('temperatura.reading', { value: celsiusText(celsius), time: timeText(ts) });
  }
}
