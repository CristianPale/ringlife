import { Component, computed, inject, input, signal } from '@angular/core';
import { Clock } from './clock';
import { formatClock, resolveStart } from './headache-time';
import { t } from '../i18n/i18n';

/**
 * Testata di uno sheet di registrazione: titolo, «adesso, alle HH:mm» e «Cambia ora».
 * Chi la usa chiama `resolve()` al tocco: così «adesso» è davvero il momento del tocco.
 */
@Component({
  selector: 'app-when-field',
  styleUrl: './when-field.component.scss',
  template: `
    <div class="head">
      <div class="head-text">
        <h2 id="sheet-title">{{ title() }}</h2>
        <span class="when">{{ whenLabel() }}</span>
      </div>
      <button type="button" class="link" [attr.aria-expanded]="editing()" (click)="toggleEditing()">
        {{ t('diary.when.change') }}
      </button>
    </div>

    @if (editing()) {
      <div class="time-field">
        <label for="start-time">{{ questionText() }}</label>
        <input id="start-time" type="time" [value]="time()" (input)="onTime($event)" />
      </div>
    }
  `,
})
export class WhenFieldComponent {
  private readonly clock = inject(Clock);

  readonly title = input.required<string>();
  /** Parola che apre la frase: «Inizio» → «Inizio adesso, alle 07:44». Vuota: «Adesso, alle 07:44». */
  readonly lead = input('');
  /** La domanda sopra il campo dell'ora. Senza: «A che ora?», nella lingua di adesso. */
  readonly question = input<string | null>(null);

  protected readonly t = t;
  protected readonly questionText = computed(() => this.question() ?? t('diary.when.question'));

  protected readonly editing = signal(false);
  /** Orario scelto («HH:mm»). Vuoto: adesso. */
  protected readonly time = signal('');

  /** Orario effettivo: quello scelto, altrimenti adesso. */
  resolve(): Date {
    const now = this.clock.now();
    const chosen = this.time();
    return (chosen ? resolveStart(chosen, now) : null) ?? now;
  }

  protected readonly whenLabel = computed(() => {
    const lead = this.lead();
    const start = this.resolve();
    const time = formatClock(start);
    if (!this.time()) {
      return lead ? t('diary.when.lead.now', { lead, time }) : t('diary.when.now', { time });
    }
    const yesterday = start.getDate() !== this.clock.now().getDate();
    if (lead) {
      return t(yesterday ? 'diary.when.lead.yesterdayAt' : 'diary.when.lead.at', { lead, time });
    }
    return t(yesterday ? 'diary.when.yesterdayAt' : 'diary.when.at', { time });
  });

  protected toggleEditing(): void {
    const next = !this.editing();
    this.editing.set(next);
    if (next && !this.time()) {
      this.time.set(formatClock(this.clock.now()));
    }
  }

  protected onTime(event: Event): void {
    this.time.set((event.target as HTMLInputElement).value);
  }
}
