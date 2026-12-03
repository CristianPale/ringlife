import { Component, input, output, viewChild } from '@angular/core';
import { MAX_INTENSITY, MIN_INTENSITY } from './headache.model';
import { WhenFieldComponent } from './when-field.component';
import { t } from '../i18n/i18n';

export interface HeadacheStart {
  intensity: number;
  startedAt: Date;
}

/** Le altre voci che si registrano dallo stesso sheet (ADR 0020). */
export type OtherEntry = 'caffeine' | 'alcohol' | 'energy' | 'note';

const LEVELS = Array.from({ length: MAX_INTENSITY - MIN_INTENSITY + 1 }, (_, i) => MIN_INTENSITY + i);

/**
 * Contenuto dello sheet «Registra» (ADR 0020): si apre sull'intensità della cefalea, un tocco apre l'episodio.
 * Sotto, Caffeina, Alcol e Nota aprono i loro sheet.
 */
@Component({
  selector: 'app-headache-sheet',
  imports: [WhenFieldComponent],
  styleUrl: './headache-sheet.component.scss',
  template: `
    <section class="sheet" aria-labelledby="sheet-title">
      <app-when-field
        #when
        [title]="t('diary.headache.title')"
        [lead]="t('diary.headache.lead')"
        [question]="t('diary.headache.question')"
      ></app-when-field>

      <div class="intensity">
        <p class="question">{{ t('diary.headache.strength') }}</p>
        <div class="levels" role="group" [attr.aria-label]="t('diary.headache.levels')">
          @for (level of levels; track level) {
            <button type="button" class="level" [attr.aria-label]="levelLabel(level)" (click)="choose(level)">
              {{ level }}
            </button>
          }
        </div>
      </div>

      @if (showOthers()) {
        <div class="others">
          <span class="others-title">{{ t('diary.headache.others') }}</span>
          <div class="other-buttons">
            <button type="button" class="other" (click)="other.emit('caffeine')">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 9h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"></path>
                <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M9 3v3M12 3v3"></path>
              </svg>
              {{ t('diary.headache.caffeine') }}
            </button>
            <button type="button" class="other" (click)="other.emit('alcohol')">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 3h8l-.7 6.2a3.3 3.3 0 0 1-6.6 0z"></path>
                <path d="M12 12.5V20M8.5 20h7"></path>
              </svg>
              {{ t('diary.headache.alcohol') }}
            </button>
            <button type="button" class="other" (click)="other.emit('energy')">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 17a8 8 0 0 1 16 0"></path>
                <path d="M12 17l4-5"></path>
              </svg>
              {{ t('diary.headache.energy') }}
            </button>
            <button type="button" class="other" (click)="other.emit('note')">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 20h4L19 9l-4-4L4 16z"></path>
                <path d="M13.5 6.5l4 4"></path>
              </svg>
              {{ t('diary.headache.note') }}
            </button>
          </div>
        </div>
      }

      <button type="button" class="cancel" (click)="cancelled.emit()">{{ t('diary.cancel') }}</button>
    </section>
  `,
})
export class HeadacheSheetComponent {
  readonly started = output<HeadacheStart>();
  readonly other = output<OtherEntry>();
  readonly cancelled = output<void>();
  readonly showOthers = input(true);

  protected readonly t = t;
  protected readonly levels = LEVELS;

  private readonly when = viewChild.required<WhenFieldComponent>('when');

  protected levelLabel(level: number): string {
    const key =
      level === 1
        ? 'diary.headache.level.mild'
        : level === 5
          ? 'diary.headache.level.moderate'
          : level === 10
            ? 'diary.headache.level.worst'
            : 'diary.headache.level';
    return t(key, { level });
  }

  protected choose(intensity: number): void {
    // L'ora è calcolata al tocco, non all'apertura: «adesso» è davvero adesso.
    this.started.emit({ intensity, startedAt: this.when().resolve() });
  }
}
