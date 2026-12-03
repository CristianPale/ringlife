import { Component, computed, input, output, viewChild } from '@angular/core';
import { ChipOption } from '../shared/chip-group.component';
import { t } from '../i18n/i18n';
import { WhenFieldComponent } from './when-field.component';

export interface EntryChoice {
  code: string;
  at: Date;
}

/**
 * Sheet di Caffeina, Alcol ed Energia: un tocco su una scelta registra la voce, adesso o all'ora scelta. Il suggerimento
 * sotto le scelte cambia con la voce.
 */
@Component({
  selector: 'app-entry-sheet',
  imports: [WhenFieldComponent],
  styleUrl: './entry-sheet.component.scss',
  template: `
    <section class="sheet" aria-labelledby="sheet-title">
      <app-when-field #when [title]="title()"></app-when-field>

      <div class="choices">
        <h3>{{ question() }}</h3>
        <div class="options" role="group" [attr.aria-label]="question()">
          @for (option of options(); track option.code) {
            <button type="button" class="option" (click)="choose(option.code)">{{ option.label }}</button>
          }
        </div>
      </div>

      <p class="hint">{{ hintText() }}</p>

      <button type="button" class="cancel" (click)="cancelled.emit()">{{ t('diary.cancel') }}</button>
    </section>
  `,
})
export class EntrySheetComponent {
  readonly title = input.required<string>();
  readonly question = input.required<string>();
  readonly options = input.required<readonly ChipOption[]>();
  /** Il suggerimento sotto le scelte. Senza: «Un tocco registra una porzione…», nella lingua di adesso. */
  readonly hint = input<string | null>(null);

  readonly chosen = output<EntryChoice>();
  readonly cancelled = output<void>();

  protected readonly t = t;
  protected readonly hintText = computed(() => this.hint() ?? t('diary.entry.hint'));

  private readonly when = viewChild.required<WhenFieldComponent>('when');

  protected choose(code: string): void {
    this.chosen.emit({ code, at: this.when().resolve() });
  }
}
