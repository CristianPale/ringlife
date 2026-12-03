import { Component, computed, input } from '@angular/core';
import { WeekMinutes } from './training';
import { t } from '../i18n/i18n';

/**
 * I minuti di allenamento per settimana (docs/adr/0042): una colonna per settimana, l'ultima è questa. Il numero è
 * scritto sopra ogni colonna; chi usa un lettore di schermo sente l'elenco.
 */
@Component({
  selector: 'app-week-minutes',
  styles: `
    :host {
      display: block;
    }
    ol {
      display: grid;
      grid-template-columns: repeat(var(--weeks, 8), 1fr);
      gap: 6px;
      align-items: end;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .value {
      font-family: var(--rl-font-mono);
      font-size: 12px;
      color: var(--rl-text-2);
    }
    .bar {
      width: 100%;
      max-width: 28px;
      min-height: 2px;
      border-radius: 4px 4px 0 0;
      background: var(--rl-past);
    }
    li.current .bar {
      background: var(--rl-text);
    }
    .label {
      font-size: 11px;
      line-height: 14px;
      color: var(--rl-muted);
      white-space: nowrap;
    }
  `,
  template: `
    <ol [style.--weeks]="weeks().length" [attr.aria-label]="t('session.week.listLabel')">
      @for (week of weeks(); track week.label; let last = $last) {
        <li
          [class.current]="last"
          [attr.aria-label]="
            last
              ? t('session.week.current', { minutes: week.minutes })
              : t('session.week.of', { label: week.label, minutes: week.minutes })
          "
        >
          <span class="value" aria-hidden="true">{{ week.minutes }}</span>
          <span class="bar" aria-hidden="true" [style.height.px]="height(week.minutes)"></span>
          <span class="label" aria-hidden="true">{{ last ? t('session.week.now') : week.label }}</span>
        </li>
      }
    </ol>
  `,
})
export class WeekMinutesComponent {
  readonly weeks = input.required<readonly WeekMinutes[]>();
  protected readonly t = t;

  private readonly max = computed(() => Math.max(30, ...this.weeks().map((w) => w.minutes)));

  /** Fino a 72 px per la settimana più lunga (almeno 30 minuti di scala, così pochi minuti restano bassi). */
  protected height(minutes: number): number {
    return Math.round((minutes / this.max()) * 72);
  }
}
