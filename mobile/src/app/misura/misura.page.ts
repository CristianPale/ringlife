import { Component, inject } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { ManualMeasureLogService } from '../ring/manual-measure-log.service';
import { MEASURE_KINDS, MeasureKind } from '../ring/measure.model';
import { MeasureInfo, measureInfo, measureText } from './measure-info';
import { t } from '../i18n/i18n';
import { dayName } from '../shared/day-history';
import { romeDay, timeText } from '../temperatura/temperatura.model';
import { MeasureControlComponent } from './measure-control.component';
import { InfoLinkComponent } from '../guida/info-link.component';
import { GuideTopicId } from '../guida/guide';

/** La pagina della Guida di ogni misura. */
const MEASURE_GUIDE: Record<MeasureKind, GuideTopicId> = {
  heartRate: 'battito-oggi',
  spo2: 'ossigeno',
  hrv: 'hrv',
  stress: 'stress',
  temperature: 'temperatura',
};

/**
 * Misura ora (docs/adr/0039): battito, ossigeno, HRV, stress e temperatura misurati adesso dall'anello, uno alla volta,
 * con l'ultima misura a comando di ognuno. Le misure restano sul telefono.
 */
@Component({
  selector: 'app-misura',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, MeasureControlComponent, InfoLinkComponent],
  styleUrl: './misura.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/oggi" text="" [attr.aria-label]="t('misura.backToToday')"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ t('misura.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="page">
        <p class="intro">
          {{ t('misura.intro') }}
          <app-info topic="misura-ora"></app-info>
        </p>
        @for (kind of kinds; track kind) {
          <section class="measure" [attr.aria-labelledby]="'misura-' + kind">
            <h2 class="name" [id]="'misura-' + kind">{{ info(kind).name }} <app-info [topic]="guide[kind]"></app-info></h2>
            <p class="help">{{ t('misura.help', { help: info(kind).help, duration: info(kind).duration }) }}</p>
            <p class="last">{{ lastText(kind) }}</p>
            <app-measure-control [kind]="kind" [label]="t('misura.measure')"></app-measure-control>
          </section>
        }
        <p class="note">{{ t('misura.note') }}</p>
        <p class="disclaimer">{{ t('misura.disclaimer') }}</p>
      </main>
    </ion-content>
  `,
})
export class MisuraPage {
  private readonly log = inject(ManualMeasureLogService);
  protected readonly kinds = MEASURE_KINDS;
  protected readonly guide = MEASURE_GUIDE;
  protected readonly t = t;

  protected info(kind: MeasureKind): MeasureInfo {
    return measureInfo(kind);
  }

  protected lastText(kind: MeasureKind): string {
    const last = this.log.measures()[kind];
    if (!last) {
      return t('misura.none');
    }
    // Italian and English day names need no case change: «oggi», «lunedì 17 novembre»; «today», «Monday 17 November».
    return t('misura.last', { value: measureText(kind, last.value), day: dayName(romeDay(last.ts), new Date()), time: timeText(last.ts) });
  }
}
