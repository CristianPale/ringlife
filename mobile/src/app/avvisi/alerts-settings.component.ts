import { Component, computed, inject, input, signal } from '@angular/core';
import { ChipGroupComponent } from '../shared/chip-group.component';
import { SwitchRowComponent } from '../shared/switch-row.component';
import { SettingsService } from '../settings/settings.service';
import { AlertsService } from './alerts.service';
import { PushService, pushText } from './push.service';
import { t } from '../i18n/i18n';
import {
  AlertLevel,
  AlertRule,
  AlertSettings,
  AlertsConfigPatch,
  CUSTOM_DAYS,
  CustomComparison,
  CustomMetric,
  CustomRule,
  CustomRuleDraft,
  DELIVERIES,
  SENSITIVITIES,
  amountRange,
  comparisonLabel,
  comparisonsOf,
  customRuleName,
  defaultCustomDraft,
  deliveryLabel,
  isAverageComparison,
  levelLabel,
  proposedQuietHours,
  proposedThresholds,
  ruleNumber,
  sensitivityLabel,
  validCustomDraft,
} from './alerts.model';

const LEVELS: readonly AlertLevel[] = ['attenzione', 'alto'];
const LOCK_SCREENS: readonly AlertSettings['lockScreen'][] = ['breve', 'generico'];

// Options are built when read, so their labels follow the language (docs/adr/0054).
function sensitivityOptions() {
  return SENSITIVITIES.map((code) => ({ code, label: sensitivityLabel(code) }));
}
function deliveryOptions() {
  return DELIVERIES.map((code) => ({ code, label: deliveryLabel(code) }));
}
function levelOptions(): { code: AlertLevel; label: string }[] {
  return LEVELS.map((code) => ({ code, label: levelLabel(code) }));
}
function lockOptions() {
  return LOCK_SCREENS.map((code) => ({ code, label: t(`avvisi.lock.${code}`) }));
}

/**
 * Le impostazioni degli avvisi (docs/adr/0045), in Impostazioni › Notifiche e nel passo «Avvisi» del wizard. La
 * configurazione sta sul server (ADR 0044): ogni modifica si salva subito, e senza server lo dice invece di fingere.
 * Con `propose` (wizard) la prima volta applica i valori proposti dagli Obiettivi.
 */
@Component({
  selector: 'app-alerts-settings',
  imports: [SwitchRowComponent, ChipGroupComponent],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    section {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 0 12px;
      border-top: 1px solid var(--rl-line);
    }
    h2 {
      margin: 8px 0 4px;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      color: var(--rl-muted);
    }
    .field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 52px;
      font-size: 16px;
    }
    .options {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 0 0 8px 12px;
      border-left: 2px solid var(--rl-line);
    }
    .option-label {
      font-size: 13px;
      color: var(--rl-text-2);
    }
    input,
    select {
      min-height: 44px;
      padding: 0 10px;
      border: 1px solid var(--rl-chip-border);
      border-radius: var(--rl-radius-control);
      background: var(--rl-surface);
      color: var(--rl-text);
      font: inherit;
    }
    input[type='number'] {
      width: 7em;
      text-align: right;
    }
    .hint {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--rl-muted);
    }
    .error {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--rl-warn);
    }
    button.button {
      align-self: flex-start;
      min-height: 44px;
      padding: 0 20px;
      border: 1px solid var(--rl-chip-border);
      border-radius: var(--rl-radius-control);
      background: none;
      color: var(--rl-text);
      font: inherit;
      font-weight: 600;
    }
    button.button:disabled {
      color: var(--rl-muted);
    }
    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    .builder {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px;
      border: 1px solid var(--rl-line);
      border-radius: var(--rl-radius-control);
    }
    .preview {
      margin: 0;
      font-size: 16px;
      line-height: 22px;
    }
  `,
  template: `
    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    @if (config(); as c) {
      <section aria-labelledby="avvisi-generali">
        <h2 id="avvisi-generali">{{ t('avvisi.settings.general') }}</h2>
        <label class="field">
          <span>{{ t('avvisi.settings.quietFrom') }}</span>
          <input
            #quietStart
            type="time"
            [value]="c.settings.quietStart"
            (change)="saveSettings({ quietStart: quietStart.value })"
          />
        </label>
        <label class="field">
          <span>{{ t('avvisi.settings.quietTo') }}</span>
          <input
            #quietEnd
            type="time"
            [value]="c.settings.quietEnd"
            (change)="saveSettings({ quietEnd: quietEnd.value })"
          />
        </label>
        <p class="hint">{{ t('avvisi.settings.quietHint') }}</p>
        <span class="option-label">{{ t('avvisi.settings.lockScreen') }}</span>
        <app-chip-group
          [label]="t('avvisi.settings.lockScreen')"
          [options]="lockOptions()"
          [selected]="[c.settings.lockScreen]"
          (changed)="$event[0] && saveSettings({ lockScreen: $any($event[0]) })"
        ></app-chip-group>
        <app-switch-row
          [label]="t('avvisi.settings.homeAssistant')"
          [description]="t('avvisi.settings.homeAssistantDescription')"
          [checked]="c.settings.homeAssistant"
          (toggled)="saveSettings({ homeAssistant: $event })"
        ></app-switch-row>
      </section>

      <section aria-labelledby="avvisi-regole">
        <h2 id="avvisi-regole">{{ t('avvisi.settings.rules') }}</h2>
        @for (rule of c.rules; track rule.id) {
          <app-switch-row
            [label]="rule.name"
            [description]="describe(rule)"
            [checked]="rule.enabled"
            (toggled)="saveRule(rule.id, { enabled: $event })"
          ></app-switch-row>
          @if (rule.enabled) {
            <div class="options" role="group" [attr.aria-label]="t('avvisi.settings.optionsOf', { name: rule.name })">
              @if (rule.params.sensitivity && rule.sensitivity) {
                <span class="option-label">{{ t('avvisi.settings.sensitivity') }}</span>
                <app-chip-group
                  variant="filter"
                  [label]="t('avvisi.settings.sensitivityOf', { name: rule.name })"
                  [options]="sensitivityOptions()"
                  [selected]="[rule.sensitivity]"
                  (changed)="$event[0] && saveRule(rule.id, { sensitivity: $any($event[0]) })"
                ></app-chip-group>
              }
              @if (rule.params.days; as range) {
                <label class="field">
                  <span>{{ t('avvisi.settings.daysInRow') }}</span>
                  <select #days (change)="saveRule(rule.id, { days: +days.value })">
                    @for (n of range_(range.min, range.max); track n) {
                      <option [value]="n" [selected]="n === rule.days">{{ n }}</option>
                    }
                  </select>
                </label>
              }
              @if (rule.params.threshold; as th) {
                <label class="field">
                  <span>{{ t('avvisi.settings.threshold', { unit: th.unit }) }}</span>
                  <input
                    #threshold
                    type="number"
                    inputmode="decimal"
                    [min]="th.min"
                    [max]="th.max"
                    [step]="th.step"
                    [value]="rule.threshold"
                    (change)="saveThreshold(rule, threshold)"
                  />
                </label>
              }
              <span class="option-label">{{ t('avvisi.settings.delivery') }}</span>
              <app-chip-group
                variant="filter"
                [label]="t('avvisi.settings.deliveryOf', { name: rule.name })"
                [options]="deliveryOptions()"
                [selected]="[rule.delivery]"
                (changed)="$event[0] && saveRule(rule.id, { delivery: $any($event[0]) })"
              ></app-chip-group>
              @if (rule.delivery === 'importante') {
                <p class="hint">{{ t('avvisi.settings.importantHint') }}</p>
              }
            </div>
          }
        }
      </section>
      @if (!wizard() && c.metrics?.length) {
        <section aria-labelledby="avvisi-tuoi">
          <h2 id="avvisi-tuoi">{{ t('avvisi.settings.yours') }}</h2>
          @for (rule of c.custom ?? []; track rule.id) {
            <app-switch-row
              [label]="rule.name"
              [description]="describeCustom(rule)"
              [checked]="rule.enabled"
              (toggled)="updateCustom(rule.id, { enabled: $event })"
            ></app-switch-row>
            <div class="options" role="group" [attr.aria-label]="t('avvisi.settings.optionsOf', { name: rule.name })">
              @if (rule.enabled) {
                <span class="option-label">{{ t('avvisi.settings.delivery') }}</span>
                <app-chip-group
                  variant="filter"
                  [label]="t('avvisi.settings.deliveryOf', { name: rule.name })"
                  [options]="deliveryOptions()"
                  [selected]="[rule.delivery]"
                  (changed)="$event[0] && updateCustom(rule.id, { delivery: $any($event[0]) })"
                ></app-chip-group>
              }
              <button
                type="button"
                class="button"
                [attr.aria-label]="removeLabel(rule)"
                (click)="removeCustom(rule.id)"
              >
                {{ t('avvisi.settings.remove') }}
              </button>
            </div>
          } @empty {
            <p class="hint">{{ t('avvisi.settings.customEmpty') }}</p>
          }
          @if (draft(); as d) {
            <div class="builder" role="group" [attr.aria-label]="t('avvisi.settings.newAlert')">
              <label class="field">
                <span>{{ t('avvisi.settings.metric') }}</span>
                <select #metric (change)="pickMetric(metric.value)">
                  @for (m of c.metrics; track m.id) {
                    <option [value]="m.id" [selected]="m.id === d.metric">{{ m.name }}</option>
                  }
                </select>
              </label>
              @if (draftMetric(); as m) {
                <span class="option-label">{{ t('avvisi.settings.comparison') }}</span>
                <app-chip-group
                  variant="filter"
                  [label]="t('avvisi.settings.comparison')"
                  [options]="comparisonOptions(m)"
                  [selected]="[d.comparison]"
                  (changed)="$event[0] && pickComparison(m, $any($event[0]))"
                ></app-chip-group>
                @if (draftRange(); as r) {
                  <label class="field">
                    <span>{{ amountLabel(m, d.comparison) }}</span>
                    <input
                      #amount
                      type="number"
                      inputmode="decimal"
                      [min]="r.min"
                      [max]="r.max"
                      [step]="r.step"
                      [value]="d.amount"
                      (change)="setDraft({ amount: toNumber(amount.value) })"
                    />
                  </label>
                }
                <label class="field">
                  <span>{{ m.night ? t('avvisi.settings.nightsInRow') : t('avvisi.settings.daysInRow') }}</span>
                  <select #days (change)="setDraft({ days: +days.value })">
                    @for (n of range_(customDays.min, customDays.max); track n) {
                      <option [value]="n" [selected]="n === d.days">{{ n }}</option>
                    }
                  </select>
                </label>
                <span class="option-label">{{ t('avvisi.settings.level') }}</span>
                <app-chip-group
                  variant="filter"
                  [label]="t('avvisi.settings.level')"
                  [options]="levelOptions()"
                  [selected]="[d.level]"
                  (changed)="$event[0] && setDraft({ level: $any($event[0]) })"
                ></app-chip-group>
                <span class="option-label">{{ t('avvisi.settings.delivery') }}</span>
                <app-chip-group
                  variant="filter"
                  [label]="t('avvisi.settings.deliveryNew')"
                  [options]="deliveryOptions()"
                  [selected]="[d.delivery]"
                  (changed)="$event[0] && setDraft({ delivery: $any($event[0]) })"
                ></app-chip-group>
                <p class="preview" aria-live="polite">{{ draftName() }}</p>
                @if (!draftValid()) {
                  <p class="error">{{ rangeHint(m, d.comparison) }}</p>
                }
                @if (isAverage(d.comparison)) {
                  <p class="hint">{{ t('avvisi.settings.usesAverage') }}</p>
                }
              }
              <div class="buttons">
                <button type="button" class="button" [disabled]="!draftValid() || saving()" (click)="createCustom()">
                  {{ t('avvisi.settings.create') }}
                </button>
                <button type="button" class="button" (click)="draft.set(null)">{{ t('avvisi.settings.cancel') }}</button>
              </div>
            </div>
          } @else {
            <button
              type="button"
              class="button"
              [disabled]="(c.custom?.length ?? 0) >= (c.maxCustom ?? 20)"
              (click)="startDraft(c.metrics[0])"
            >
              {{ t('avvisi.settings.add') }}
            </button>
            @if ((c.custom?.length ?? 0) >= (c.maxCustom ?? 20)) {
              <p class="hint">{{ t('avvisi.settings.maxCustom', { max: c.maxCustom ?? 20 }) }}</p>
            }
          }
        </section>
      }
    } @else {
      <p class="hint">
        {{
          loading()
            ? t('avvisi.settings.loading')
            : t('avvisi.settings.connect')
        }}
      </p>
    }

    @if (!wizard()) {
      <section aria-labelledby="avvisi-push">
        <h2 id="avvisi-push">{{ t('avvisi.settings.push') }}</h2>
        <p class="hint" aria-live="polite">{{ pushState() }}</p>
        @if (push.enabled()) {
          <button type="button" class="button" [disabled]="push.busy()" (click)="push.disable()">{{ t('avvisi.settings.pushOff') }}</button>
        } @else {
          <button type="button" class="button" [disabled]="push.busy()" (click)="push.enable()">{{ t('avvisi.settings.pushOn') }}</button>
        }
      </section>

      <section aria-labelledby="avvisi-telefono">
        <h2 id="avvisi-telefono">{{ t('avvisi.settings.phone') }}</h2>
        <app-switch-row
          [label]="t('avvisi.settings.ringWatch')"
          [description]="t('avvisi.settings.ringWatchDescription')"
          [checked]="ringWatch()"
          (toggled)="setRingWatch($event)"
        ></app-switch-row>
        <p class="hint">{{ t('avvisi.settings.batteryHint') }}</p>
      </section>
    }
  `,
})
export class AlertsSettingsComponent {
  private readonly alerts = inject(AlertsService);
  private readonly phone = inject(SettingsService);
  protected readonly push = inject(PushService);
  protected readonly t = t;
  protected readonly pushState = computed(() =>
    pushText(this.push.enabled(), this.push.status(), this.push.problem()),
  );

  /** Nel wizard: niente sezione del telefono, e la prima volta i valori proposti dagli Obiettivi. */
  readonly wizard = input(false);

  protected readonly config = this.alerts.config;
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly ringWatch = computed(() => this.phone.settings().background.ringWatch);
  protected readonly sensitivityOptions = computed(sensitivityOptions);
  protected readonly deliveryOptions = computed(deliveryOptions);
  protected readonly lockOptions = computed(lockOptions);
  protected readonly levelOptions = computed(levelOptions);
  protected readonly customDays = CUSTOM_DAYS;
  protected readonly isAverage = isAverageComparison;
  protected readonly saving = signal(false);

  /** L'avviso tuo in costruzione (docs/adr/0046), o `null` con il costruttore chiuso. */
  protected readonly draft = signal<CustomRuleDraft | null>(null);
  protected readonly draftMetric = computed(() => {
    const d = this.draft();
    return d ? (this.config()?.metrics?.find((m) => m.id === d.metric) ?? null) : null;
  });
  protected readonly draftRange = computed(() => {
    const d = this.draft();
    const m = this.draftMetric();
    return d && m ? amountRange(m, d.comparison) : null;
  });
  protected readonly draftValid = computed(() => {
    const d = this.draft();
    const m = this.draftMetric();
    return d !== null && m !== null && validCustomDraft(m, d);
  });
  protected readonly draftName = computed(() => {
    const d = this.draft();
    const m = this.draftMetric();
    return d && m ? customRuleName(m, d) : '';
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    const ok = await this.alerts.loadConfig();
    this.loading.set(false);
    if (ok && this.wizard()) {
      await this.propose();
    }
  }

  /** Le proposte del wizard (docs/adr/0045): ore silenziose e soglie dagli Obiettivi appena scelti. */
  private async propose(): Promise<void> {
    const s = this.phone.settings();
    const { sleepDebtHours, stepsLow } = proposedThresholds(s.sleepGoalMin, s.stepsGoal);
    const rules = new Set(this.config()?.rules.map((r) => r.id) ?? []);
    const patch: AlertsConfigPatch = {
      settings: proposedQuietHours(s.bedtime, s.wakeTime),
      rules: {},
    };
    if (rules.has('sleep-debt')) {
      patch.rules!['sleep-debt'] = { threshold: sleepDebtHours };
    }
    if (rules.has('steps-low')) {
      patch.rules!['steps-low'] = { threshold: stepsLow };
    }
    await this.save(patch);
  }

  protected describe(rule: AlertRule): string {
    return rule.usesAverage ? `${rule.description} ${t('avvisi.settings.usesAverage')}` : rule.description;
  }

  protected range_(min: number, max: number): number[] {
    return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  }

  protected saveSettings(settings: AlertsConfigPatch['settings']): void {
    void this.save({ settings });
  }

  protected saveRule(id: string, change: NonNullable<AlertsConfigPatch['rules']>[string]): void {
    void this.save({ rules: { [id]: change } });
  }

  protected saveThreshold(rule: AlertRule, field: HTMLInputElement): void {
    const range = rule.params.threshold;
    const value = Number(field.value.replace(',', '.'));
    if (!range || !Number.isFinite(value) || value < range.min || value > range.max) {
      this.error.set(
        range ? t('avvisi.settings.thresholdRange', { min: range.min, max: range.max, unit: range.unit }) : null,
      );
      field.value = String(rule.threshold ?? '');
      return;
    }
    this.saveRule(rule.id, { threshold: value });
  }

  protected describeCustom(rule: CustomRule): string {
    const level = t(rule.level === 'alto' ? 'avvisi.settings.customLevelHigh' : 'avvisi.settings.customLevelCaution');
    return t('avvisi.settings.customSummary', { level, delivery: deliveryLabel(rule.delivery) });
  }

  protected removeLabel(rule: CustomRule): string {
    return t('avvisi.settings.removeLabel', { name: rule.name });
  }

  protected comparisonOptions(metric: CustomMetric): { code: CustomComparison; label: string }[] {
    return comparisonsOf(metric).map((code) => ({ code, label: comparisonLabel(code) }));
  }

  protected amountLabel(metric: CustomMetric, comparison: CustomComparison): string {
    return isAverageComparison(comparison)
      ? t('avvisi.settings.deviations')
      : metric.unit
        ? t('avvisi.settings.valueUnit', { unit: metric.unit })
        : t('avvisi.settings.value');
  }

  protected rangeHint(metric: CustomMetric, comparison: CustomComparison): string {
    const r = amountRange(metric, comparison);
    return r
      ? t('avvisi.settings.valueRange', { min: ruleNumber(r.min), max: ruleNumber(r.max), step: ruleNumber(r.step) })
      : '';
  }

  protected toNumber(text: string): number {
    return Number(text.replace(',', '.'));
  }

  protected startDraft(metric: CustomMetric): void {
    this.draft.set(defaultCustomDraft(metric));
  }

  protected pickMetric(id: string): void {
    const metric = this.config()?.metrics?.find((m) => m.id === id);
    if (metric) {
      const current = this.draft();
      this.draft.set({ ...defaultCustomDraft(metric), level: current?.level ?? 'attenzione', delivery: current?.delivery ?? 'notifica' });
    }
  }

  protected pickComparison(metric: CustomMetric, comparison: CustomComparison): void {
    const current = this.draft();
    if (!current) {
      return;
    }
    // Cambiando tra media e valore, la quantità di prima non ha più senso: si riparte da quella proposta.
    const sameKind = isAverageComparison(current.comparison) === isAverageComparison(comparison);
    const range = amountRange(metric, comparison);
    const amount = sameKind
      ? current.amount
      : isAverageComparison(comparison)
        ? 2
        : range
          ? Math.round((range.min + range.max) / 2 / range.step) * range.step
          : 0;
    this.draft.set({ ...current, comparison, amount });
  }

  protected setDraft(change: Partial<CustomRuleDraft>): void {
    const current = this.draft();
    if (current) {
      this.draft.set({ ...current, ...change });
    }
  }

  protected async createCustom(): Promise<void> {
    const draft = this.draft();
    if (!draft || !this.draftValid()) {
      return;
    }
    this.saving.set(true);
    const ok = await this.alerts.addCustom(draft);
    this.saving.set(false);
    this.report(ok);
    if (ok) {
      this.draft.set(null);
    }
  }

  protected updateCustom(id: string, change: Partial<CustomRuleDraft>): void {
    void this.alerts.updateCustom(id, change).then((ok) => this.report(ok));
  }

  protected removeCustom(id: string): void {
    void this.alerts.removeCustom(id).then((ok) => this.report(ok));
  }

  private report(ok: boolean): void {
    this.error.set(ok ? null : t('avvisi.settings.notSaved'));
  }

  protected setRingWatch(on: boolean): void {
    void this.phone.update({ background: { ...this.phone.settings().background, ringWatch: on } });
  }

  private async save(patch: AlertsConfigPatch): Promise<void> {
    this.report(await this.alerts.saveConfig(patch));
  }
}
