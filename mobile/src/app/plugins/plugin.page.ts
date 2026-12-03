import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { Clock } from '../diary/clock';
import { HeadacheService } from '../diary/headache.service';
import { MigraineReportComponent } from '../reports/migraine-report.component';
import { PluginCardComponent } from './plugin-card.component';
import { buildMonth, monthOf } from './migraine-month';
import { PluginAction, PluginCard } from './plugin.model';
import { PluginsService } from './plugins.service';
import { InfoLinkComponent } from '../guida/info-link.component';
import { PLUGIN_GUIDE } from '../guida/guide';
import { t } from '../i18n/i18n';

/** Episodi che servono al modello personale (CLAUDE.md, Emicrania v2). */
const PERSONAL_MODEL_EPISODES = 20;

/** I nomi dei plugin, per quando il server non risponde e il manifest non c'è. */
const NAMED_PLUGINS = [
  'migraine',
  'energy',
  'caffeine-window',
  'circadian',
  'social-jetlag',
  'vitamin-d',
  'weekly-report',
  'training',
] as const;
type NamedPlugin = (typeof NAMED_PLUGINS)[number];

/** Il nome di un plugin senza manifest, nella lingua di adesso; `null` per un plugin che l'app non conosce. */
function fallbackName(id: string): string | null {
  return (NAMED_PLUGINS as readonly string[]).includes(id) ? t(`plugins.name.${id as NamedPlugin}`) : null;
}

/** Da lunedì a domenica, abbreviati. */
function weekdays(): string[] {
  return ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => t(`plugins.month.weekday.${day}`));
}

/**
 * La pagina di un plugin (`/plugin/<id>`), che si apre da «Dettagli» in Oggi: tutte le sue card e i suoi commenti.
 * Per Emicrania aggiunge il mese delle cefalee, il report per il medico e a che punto è il modello personale.
 * L'id arriva dall'indirizzo come input del componente.
 */
@Component({
  selector: 'app-plugin-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    RouterLink,
    PluginCardComponent,
    MigraineReportComponent,
    InfoLinkComponent,
  ],
  styleUrl: './plugin.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/oggi" text="" [attr.aria-label]="t('plugins.backToToday')"></ion-back-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main class="page">
        <h1 class="title">
          {{ name() }}
          @if (guide(); as topic) {
            <app-info [topic]="topic"></app-info>
          }
        </h1>

        @if (cards().length > 0) {
          <section class="cards" [attr.aria-label]="t('plugins.cards')">
            @for (card of cards(); track $index) {
              <app-plugin-card [card]="card" (act)="runAction($event)"></app-plugin-card>
            }
          </section>
        } @else {
          <p class="empty" role="status">{{ t('plugins.empty') }}</p>
        }

        @if (id() === 'migraine') {
          <section aria-labelledby="mese">
            <div class="month-head">
              <h2 id="mese" class="section-title">{{ month().title }}</h2>
              <span class="month-nav">
                <button type="button" class="nav" [attr.aria-label]="t('plugins.month.previous')" (click)="move(-1)">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>
                </button>
                <button type="button" class="nav" [attr.aria-label]="t('plugins.month.next')" [disabled]="offset() >= 0" (click)="move(1)">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
                </button>
              </span>
            </div>
            <table class="calendar">
              <caption class="sr-only">{{ t('plugins.month.caption', { month: month().title }) }}</caption>
              <thead>
                <tr>
                  @for (weekday of weekdays(); track $index) {
                    <th scope="col">{{ weekday }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (week of month().weeks; track $index) {
                  <tr>
                    @for (cell of week; track $index) {
                      <td>
                        @if (cell.day !== null) {
                          <span class="day" [attr.data-kind]="cell.kind">
                            {{ cell.day }}
                            @if (cell.kind !== 'none') {
                              <span class="sr-only">{{ cell.kind === 'medication' ? t('plugins.month.dayWithMedication') : t('plugins.month.dayWithoutMedication') }}</span>
                            }
                          </span>
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
            <ul class="key" aria-hidden="true">
              <li><span class="mark mark-medication"></span>{{ t('plugins.month.keyWithMedication') }}</li>
              <li><span class="mark mark-episode"></span>{{ t('plugins.month.keyWithoutMedication') }}</li>
            </ul>
            <dl class="facts">
              <div>
                <dt>{{ t('plugins.month.headaches') }}</dt>
                <dd>{{ month().episodes }}</dd>
              </div>
              <div>
                <dt>{{ t('plugins.month.medicationDays') }}</dt>
                <dd>{{ month().medicationDays }}</dd>
              </div>
              <div>
                <dt>{{ t('plugins.month.averageDuration') }}</dt>
                <dd>{{ averageText() }}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="report">
            <h2 id="report" class="sr-only">{{ t('plugins.report') }}</h2>
            <app-migraine-report></app-migraine-report>
          </section>

          <section aria-labelledby="modello">
            <h2 id="modello" class="section-title">{{ t('plugins.model.title') }}</h2>
            <p class="plain">{{ t('plugins.model.text', { count: personalModelEpisodes }) }}</p>
            <div
              class="progress"
              role="progressbar"
              [attr.aria-label]="t('plugins.model.progress')"
              aria-valuemin="0"
              [attr.aria-valuemax]="personalModelEpisodes"
              [attr.aria-valuenow]="progressCount()"
            >
              <span class="progress-fill" [style.width.%]="progressPercent()"></span>
            </div>
            <p class="note">{{ t('plugins.model.count', { count: episodeCount(), total: personalModelEpisodes }) }}</p>
          </section>
        }

        <a class="settings-link" routerLink="/impostazioni/plugin">{{ t('plugins.settingsLink') }}</a>

        <p class="disclaimer">{{ t('plugins.disclaimer') }}</p>
      </main>
    </ion-content>
  `,
})
export class PluginPage {
  private readonly plugins = inject(PluginsService);
  private readonly headaches = inject(HeadacheService);
  private readonly router = inject(Router);
  /** Il mese corrente viene dall'orologio dell'app, sostituibile nei test. */
  private readonly clock = inject(Clock);

  /** L'id del plugin, dall'indirizzo `/plugin/<id>`. */
  readonly id = input<string>('');

  protected readonly t = t;
  protected readonly weekdays = computed(weekdays);
  protected readonly personalModelEpisodes = PERSONAL_MODEL_EPISODES;
  protected readonly offset = signal(0);

  protected readonly name = computed(
    () =>
      this.plugins.views().find((view) => view.manifest.id === this.id())?.manifest.name ??
      fallbackName(this.id()) ??
      t('plugins.name.fallback'),
  );

  /** La pagina della Guida del plugin, se c'è: il pulsante «i» accanto al titolo. */
  protected readonly guide = computed(() => PLUGIN_GUIDE[this.id()] ?? null);

  /** Le card del plugin e i suoi commenti come card di testo. Le azioni che qui non si sanno eseguire si tolgono. */
  protected readonly cards = computed<PluginCard[]>(() => {
    const group = this.plugins.groups().find((g) => g.id === this.id());
    if (!group) {
      return [];
    }
    const insights = group.insights.map((i): PluginCard => ({ type: 'text', title: i.title, body: i.text }));
    return [...group.cards, ...insights].filter((c) => c.type !== 'action' || c.action === 'open-diary');
  });

  protected readonly month = computed(() => {
    const { year, month } = monthOf(this.clock.now(), this.offset());
    return buildMonth(this.headaches.episodes(), year, month);
  });
  protected readonly averageText = computed(() => {
    const minutes = this.month().averageDurationMin;
    if (minutes === null) {
      return '—';
    }
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
  });

  protected readonly episodeCount = computed(() => this.headaches.episodes().length);
  protected readonly progressCount = computed(() => Math.min(this.episodeCount(), PERSONAL_MODEL_EPISODES));
  protected readonly progressPercent = computed(() => Math.round((this.progressCount() / PERSONAL_MODEL_EPISODES) * 100));

  protected move(delta: number): void {
    this.offset.update((value) => Math.min(0, value + delta));
  }

  protected runAction(action: PluginAction): void {
    if (action === 'open-diary') {
      void this.router.navigateByUrl('/tabs/diario');
    }
  }
}
