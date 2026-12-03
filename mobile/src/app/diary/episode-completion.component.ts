import { Component, computed, inject, input, signal } from '@angular/core';
import { ChipGroupComponent } from '../shared/chip-group.component';
import {
  Cause,
  EMPTY_DETAILS,
  EpisodeDetails,
  HeadacheEpisode,
  HeadacheLocation,
  MedicationHelp,
  Symptom,
} from './headache.model';
import { HeadacheService } from './headache.service';
import {
  CAUSE_OPTIONS,
  LOCATION_OPTIONS,
  MEDICATION_HELP_OPTIONS,
  SYMPTOM_OPTIONS,
  episodeSummary,
} from './headache-labels';
import { t } from '../i18n/i18n';

/** «Completa la cefalea di stamattina»: i dettagli che non si chiedono durante l'attacco. */
@Component({
  selector: 'app-episode-completion',
  imports: [ChipGroupComponent],
  styleUrl: './episode-completion.component.scss',
  template: `
    <section class="card" aria-labelledby="completa-titolo">
      <div class="head">
        <h2 id="completa-titolo">{{ title() }}</h2>
        <span class="summary">{{ summary() }}</span>
      </div>

      <fieldset>
        <legend>{{ t('diary.completion.symptoms') }}</legend>
        <app-chip-group
          [label]="t('diary.completion.symptoms')"
          [options]="symptoms"
          [selected]="form().symptoms"
          [multiple]="true"
          (changed)="setSymptoms($event)"
        ></app-chip-group>
      </fieldset>

      <fieldset>
        <legend>{{ t('diary.completion.where') }}</legend>
        <app-chip-group
          [label]="t('diary.completion.where')"
          [options]="locations"
          [selected]="form().location ? [form().location!] : []"
          (changed)="setLocation($event)"
        ></app-chip-group>
      </fieldset>

      @if (tookMedication()) {
        <fieldset>
          <legend>{{ t('diary.completion.helped') }}</legend>
          <app-chip-group
            [label]="t('diary.completion.helped')"
            variant="segment"
            [options]="helps"
            [selected]="form().medicationHelp ? [form().medicationHelp!] : []"
            (changed)="setHelp($event)"
          ></app-chip-group>
        </fieldset>
      }

      <fieldset>
        <legend>{{ t('diary.completion.causes') }} <span class="legend-hint">{{ t('diary.completion.causesHint') }}</span></legend>
        <app-chip-group
          [label]="t('diary.completion.causes')"
          [options]="causes"
          [selected]="form().causes"
          [multiple]="true"
          (changed)="setCauses($event)"
        ></app-chip-group>
      </fieldset>

      <div class="notes">
        <label for="note">{{ t('diary.completion.notes') }}</label>
        <input
          id="note"
          type="text"
          maxlength="500"
          [placeholder]="t('diary.completion.notesPlaceholder')"
          [value]="form().notes"
          (input)="setNotes($event)"
        />
      </div>

      <button type="button" class="save" (click)="save()">{{ t('diary.save') }}</button>
      <button type="button" class="skip" (click)="skip()">{{ t('diary.completion.skip') }}</button>
    </section>
  `,
})
export class EpisodeCompletionComponent {
  private readonly headaches = inject(HeadacheService);

  readonly episode = input.required<HeadacheEpisode>();

  protected readonly t = t;
  protected readonly symptoms = SYMPTOM_OPTIONS;
  protected readonly locations = LOCATION_OPTIONS;
  protected readonly helps = MEDICATION_HELP_OPTIONS;
  protected readonly causes = CAUSE_OPTIONS;

  protected readonly form = signal<EpisodeDetails>({ ...EMPTY_DETAILS });

  protected readonly summary = computed(() => episodeSummary(this.episode()));
  protected readonly tookMedication = computed(() => this.episode().medicationAt.length > 0);

  /** «stamattina», «ieri sera»… in modo semplice: il momento della giornata in cui è iniziata. */
  protected readonly title = computed(() => {
    const hour = new Date(this.episode().startedAt).getHours();
    const part = hour < 6 ? 'night' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    return t(`diary.completion.${part}`);
  });

  protected setSymptoms(values: string[]): void {
    this.form.update((f) => ({ ...f, symptoms: values as Symptom[] }));
  }

  protected setLocation(values: string[]): void {
    this.form.update((f) => ({ ...f, location: (values[0] as HeadacheLocation | undefined) ?? null }));
  }

  protected setHelp(values: string[]): void {
    this.form.update((f) => ({ ...f, medicationHelp: (values[0] as MedicationHelp | undefined) ?? null }));
  }

  protected setCauses(values: string[]): void {
    this.form.update((f) => ({ ...f, causes: values as Cause[] }));
  }

  protected setNotes(event: Event): void {
    const notes = (event.target as HTMLInputElement).value;
    this.form.update((f) => ({ ...f, notes }));
  }

  protected save(): Promise<void> {
    const details = this.tookMedication() ? this.form() : { ...this.form(), medicationHelp: null };
    return this.headaches.complete(this.episode().id, details);
  }

  /** Chiude la richiesta senza aggiungere nulla. */
  protected skip(): Promise<void> {
    return this.headaches.complete(this.episode().id, { ...EMPTY_DETAILS });
  }
}
