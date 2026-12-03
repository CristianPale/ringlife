import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { DaysService } from '../api/days.service';
import { DayPickerComponent } from '../shared/day-picker.component';
import { chosenDay, dayName, daysUpTo, daysWith } from '../shared/day-history';
import { recuperoFromServer } from './recupero.from-server';
import { RECUPERO_SAMPLE } from './recupero.sample';
import { NoDataComponent } from '../shared/no-data.component';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { normalBand } from '../andamento/andamento.model';
import { BandChartComponent } from '../andamento/band-chart.component';
import { JournalService } from '../diary/journal.service';
import { LivellaComponent } from '../livella/livella.component';
import { standingOf } from '../livella/livella';
import { ZoneBadgeComponent } from '../oggi/zone-badge.component';
import { MeasureRowComponent, MeasureRowData } from '../shared/measure-row.component';
import { ChipGroupComponent, ChipOption } from '../shared/chip-group.component';
import {
  Contributor,
  RECOVERY_WEIGHTS,
  contributorPhrase,
  contributorWords,
  draggingContributors,
  splitReading,
  verdictFor,
} from './recupero.model';
import { RECUPERO_DATA } from './recupero.data';
import { daysToGoText, indexComparisonToGo, recoveryWaiting, strainWaiting } from './calibration';
import { GLOSSARY } from './glossary';
import { StrainCause, StrainSignalId, alcoholEveningBefore, evaluateStrain } from './strain.model';
import { InfoLinkComponent } from '../guida/info-link.component';
import { MessageKey, t } from '../i18n/i18n';

const RANGE_DAYS = ['7', '30', '90'] as const;

function rangeOptions(): ChipOption[] {
  return RANGE_DAYS.map((code) => ({ code, label: t('indici.range', { count: code }) }));
}

const STRAIN_SIGNALS: Record<StrainSignalId, { rule: MessageKey; contributor: 'hrv' | 'hr-riposo' | 'temperatura' }> = {
  rhr: { rule: 'indici.strain.rule.higher', contributor: 'hr-riposo' },
  hrv: { rule: 'indici.strain.rule.lowerFem', contributor: 'hrv' },
  temp: { rule: 'indici.strain.rule.higherFem', contributor: 'temperatura' },
};

function formulaRows(): { label: string; weight: number }[] {
  return [
    { label: t('indici.recupero.formula.hrv'), weight: RECOVERY_WEIGHTS.hrv },
    { label: t('indici.recupero.formula.rhr'), weight: RECOVERY_WEIGHTS['hr-riposo'] },
    { label: t('indici.recupero.formula.temp'), weight: RECOVERY_WEIGHTS.temperatura },
    { label: t('indici.recupero.formula.sleep'), weight: RECOVERY_WEIGHTS.sonno },
    { label: t('indici.recupero.formula.stress'), weight: RECOVERY_WEIGHTS.stress },
  ];
}

/**
 * Dettaglio dell'indice Recupero (ADR 0020): frase del giorno, numero con la livella, che cosa pesa sul numero con il
 * peso di ogni segnale, segnali di affaticamento, andamento a 7, 30 o 90 giorni con il tuo solito, formula.
 * Senza server usa dati sintetici.
 */
@Component({
  selector: 'app-recupero-detail',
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
    MeasureRowComponent,
    ChipGroupComponent,
    BandChartComponent,
  ],
  styleUrl: './recupero-detail.page.scss',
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
      <main class="page">
        @if (recoveryDays().length > 1) {
          <app-day-picker [days]="recoveryDays()" [selected]="selectedDay()" (changed)="requested.set($event)"></app-day-picker>
        }
        <h1 class="lead">
          @for (part of lead(); track $index) {
            <span [attr.data-tone]="part.tone ?? null">{{ part.text }}</span>
          }
        </h1>

        <section class="hero" [attr.aria-label]="t('indici.recupero.heroLabel')">
          <div class="hero-head">
            <span class="number">{{ data().value }}</span>
            <span class="hero-side">
              <app-zone-badge [zone]="data().zone"></app-zone-badge>
              <span class="of">{{ t('indici.recupero.of') }}</span>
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
          <p class="verdict-detail"><strong class="verdict">{{ verdict().title }}.</strong> {{ verdict().detail }}</p>
        </section>

        <section aria-labelledby="pesa">
          <h2 id="pesa" class="section-title">{{ t('indici.recupero.weighsTitle') }} <app-info topic="recupero"></app-info></h2>
          <div class="measures">
            @for (row of rows(); track row.id) {
              <app-measure-row [row]="row" layout="stacked"></app-measure-row>
            }
          </div>
          <details class="glossary">
            <summary>{{ t('indici.recupero.glossarySummary') }}</summary>
            <ul>
              @for (c of data().contributors; track c.id) {
                <li>
                  <strong>{{ c.label }}</strong>
                  @if (c.fullName) {
                    <span class="full-name"> ({{ c.fullName }})</span>
                  }
                  <span>. {{ c.help }}</span>
                </li>
              }
            </ul>
          </details>
          <p class="note">{{ t('indici.recupero.weighsNote') }}</p>
        </section>

        <section aria-labelledby="fatica">
          <h2 id="fatica" class="section-title">{{ t('indici.recupero.strainTitle') }} <app-info topic="affaticamento"></app-info></h2>
          <div class="strain" [attr.data-level]="strain().level ?? 'calibrazione'">
            <p class="strain-title">{{ strainText().title }}</p>
            <p class="strain-detail">{{ strainText().detail }}</p>
            @if (strain().cause; as cause) {
              <p class="strain-cause">{{ causeText(cause) }}</p>
            }
          </div>
          @if (strain().level !== null) {
            <ul class="strain-rows">
              @for (row of strainRows(); track row.id) {
                <li class="strain-row" [class.is-active]="row.active">
                  <div class="strain-row-head">
                    <span class="signal-name">
                      {{ row.label }}
                      @if (row.fullName) {
                        <span class="full-name">{{ row.fullName }}</span>
                      }
                    </span>
                    <span class="strain-state">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        @if (row.active) {
                          <path d="M12 4l9 16H3z"></path>
                          <path d="M12 10v4"></path>
                        } @else {
                          <path d="M5 12l4 4 10-10"></path>
                        }
                      </svg>
                      {{ row.active ? t('indici.strain.over') : t('indici.strain.inLine') }}
                    </span>
                  </div>
                  <span class="strain-value">{{ row.valueText }}</span>
                  <span class="strain-rule">{{ row.rule }}</span>
                </li>
              }
            </ul>
          }
          <p class="note">{{ t('indici.recupero.strainNote') }}</p>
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
          <app-band-chart [values]="series()" [band]="band()" [label]="t('indici.recupero.name')"></app-band-chart>
          <p class="note">{{ t('indici.recupero.bandNote') }}</p>
        </section>

        <details class="formula">
          <summary>{{ t('indici.howCalculated') }}</summary>
          <p>{{ t('indici.recupero.formulaText') }}</p>
          <ul>
            @for (row of formulaRows(); track row.label) {
              <li>
                <span>{{ row.label }}</span>
                <span>{{ percent(row.weight) }}%</span>
              </li>
            }
          </ul>
          <p class="version">{{ t('indici.recupero.formulaVersion') }}</p>
        </details>

        <p class="disclaimer">{{ t('indici.disclaimer') }}</p>
      </main>
      } @else {
        <app-no-data [title]="t('indici.recupero.name')" [lead]="waiting().lead" [hint]="waiting().hint"></app-no-data>
      }
    </ion-content>
  `,
})
export class RecuperoDetailPage {
  protected readonly t = t;
  private readonly latest = inject(RECUPERO_DATA);
  private readonly days = inject(DaysService);
  /** Il giorno da mostrare, dall'indirizzo (`?giorno=2026-11-17`, per esempio da un punto di Andamento). */
  readonly giorno = input<string | undefined>(undefined);
  /** Scelto con le frecce; riparte dall'indirizzo quando l'indirizzo cambia. `null` = il giorno più recente. */
  protected readonly requested = linkedSignal<string | null>(() => this.giorno() ?? null);
  protected readonly recoveryDays = computed(() => (this.days.connected() ? daysWith(this.days.days(), (d) => !!d.scores['recovery']) : []));
  protected readonly selectedDay = computed(() => chosenDay(this.requested(), this.recoveryDays()));
  private readonly source = computed(() => {
    const day = this.selectedDay();
    return day === null ? this.latest() : recuperoFromServer(RECUPERO_SAMPLE, daysUpTo(this.days.days(), day));
  });
  /** Il server non ha ancora questo risultato: la pagina dice «nessun dato», mai l'esempio. */
  protected readonly hasData = computed(() => this.source() !== null);
  protected readonly data = computed(() => this.source()!);
  /** I giorni fino a quello mostrato: servono a dire quanto manca alle medie. */
  private readonly shownDays = computed(() => daysUpTo(this.days.days(), this.selectedDay()));
  /** Senza Recupero: quasi sempre la calibrazione, con quante notti mancano. */
  protected readonly waiting = computed(() => recoveryWaiting(this.days.days()));
  private readonly journal = inject(JournalService);
  protected readonly ranges = computed(() => rangeOptions());
  protected readonly formulaRows = computed(() => formulaRows());

  protected readonly range = signal('30');
  protected readonly verdict = computed(() => verdictFor(this.data().value));
  protected readonly dragging = computed(() => draggingContributors(this.data().contributors));
  protected readonly series = computed(() => this.data().history.slice(-Number(this.range())));
  /** La fascia del tuo solito sull'intero storico, anche con un periodo corto: sono i 28 giorni, non il periodo scelto. */
  protected readonly band = computed(() => normalBand(this.data().history));
  protected readonly indexLabels = computed(() => {
    const range = this.data().indexRange;
    return range ? { low: String(Math.round(range.low)), high: String(Math.round(range.high)) } : null;
  });

  /** La frase del giorno: come sta il Recupero contro il tuo solito e che cosa pesa di più. */
  protected readonly lead = computed(() => {
    const deviation = this.data().indexDeviation;
    const heaviest = this.dragging()[0];
    const day = this.selectedDay();
    const start = day === null ? t('indici.recupero.lead.today') : t('indici.recupero.lead.day', { day: dayName(day, new Date()) });
    const parts: { text: string; tone?: 'peggio' | 'meglio' }[] = [{ text: start }];
    if (deviation === null) {
      // Il numero c'è: manca solo il confronto con i tuoi Recuperi dei giorni prima (servono 7 valori).
      const toGo = indexComparisonToGo(this.data().history);
      parts.push({ text: t('indici.outOf100', { value: this.data().value }) });
      parts.push({
        text:
          toGo > 0
            ? t('indici.recupero.lead.comparisonIn', { when: daysToGoText(toGo) })
            : t('indici.recupero.lead.noComparison'),
      });
    } else {
      const standing = standingOf(deviation);
      const words =
        standing === 'peggio'
          ? t('indici.recupero.lead.below')
          : standing === 'meglio'
            ? t('indici.recupero.lead.above')
            : t('indici.recupero.lead.usual');
      parts.push(standing === 'solito' ? { text: words } : { text: words, tone: standing });
    }
    parts.push({ text: '.' });
    if (heaviest) {
      parts.push({ text: t('indici.recupero.lead.weighs', { phrase: contributorPhrase(heaviest.id) }) });
    }
    return parts;
  });

  protected readonly rows = computed<MeasureRowData[]>(() => this.data().contributors.map((c) => this.rowOf(c)));

  protected readonly strain = computed(() => {
    const causes: StrainCause[] = alcoholEveningBefore(this.journal.entries(), this.data().date) ? ['alcohol'] : [];
    return evaluateStrain(this.data().deviations, causes);
  });

  protected readonly strainText = computed(() => {
    const strain = this.strain();
    switch (strain.level) {
      case null:
        return {
          title: t('indici.strain.notYet'),
          detail: strainWaiting(this.shownDays(), this.data().deviations),
        };
      case 'alto':
        return { title: t('indici.strain.rest'), detail: t('indici.strain.allThree') };
      case 'attenzione':
        return { title: t('indici.strain.rest'), detail: t('indici.strain.some', { count: strain.count }) };
      default:
        return {
          title: t('indici.strain.none'),
          detail: strain.count === 0 ? t('indici.strain.allInLine') : t('indici.strain.one', { count: strain.count }),
        };
    }
  });

  protected readonly strainRows = computed(() =>
    this.strain().signals.map((signal) => {
      const meta = STRAIN_SIGNALS[signal.id];
      const contributor = this.data().contributors.find((c) => c.id === meta.contributor);
      return {
        id: signal.id,
        label: t(`indici.contributor.${meta.contributor}`),
        fullName: signal.id === 'hrv' ? GLOSSARY.hrv.fullName : undefined,
        rule: t(meta.rule),
        valueText: contributor?.valueText ?? '',
        baselineText: contributor?.baselineText,
        active: signal.active,
      };
    }),
  );

  private rowOf(c: Contributor): MeasureRowData {
    const direction = c.direction ?? 'up';
    const deviation = c.deviation ?? null;
    const words = contributorWords(deviation, direction, c.weight);
    return {
      id: c.id,
      label: c.fullName ? `${c.fullName} (${c.label})` : c.label,
      ...words,
      deviation,
      direction,
      ...splitReading(c.valueText),
    };
  }

  protected causeText(cause: StrainCause): string {
    return cause === 'alcohol' ? t('indici.strain.cause.alcohol') : t('indici.strain.cause.lateMeal');
  }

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
