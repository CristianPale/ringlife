import { ChipOption } from '../shared/chip-group.component';
import { t } from '../i18n/i18n';
import { AlcoholDrink, CaffeineDrink, EnergyLevel, JournalEntry } from './journal.model';
import { liveOption } from './live-option';

// Labels are read at each access (`liveOption`): the lists follow the language and keep their shape for callers.
export const CAFFEINE_OPTIONS: readonly ChipOption[] = [
  liveOption('coffee', 'diary.caffeine.coffee'),
  liveOption('tea', 'diary.caffeine.tea'),
  liveOption('energy', 'diary.caffeine.energy'),
  liveOption('other', 'diary.caffeine.other'),
];

export const ALCOHOL_OPTIONS: readonly ChipOption[] = [
  liveOption('wine', 'diary.alcohol.wine'),
  liveOption('beer', 'diary.alcohol.beer'),
  liveOption('spirits', 'diary.alcohol.spirits'),
  liveOption('other', 'diary.alcohol.other'),
];

/** Le cinque risposte di Registra › Energia (docs/adr/0052). */
export const ENERGY_OPTIONS: readonly ChipOption[] = [
  liveOption('1', 'diary.energy.option.1'),
  liveOption('2', 'diary.energy.option.2'),
  liveOption('3', 'diary.energy.option.3'),
  liveOption('4', 'diary.energy.option.4'),
  liveOption('5', 'diary.energy.option.5'),
];

/** «molto bassa» … «molto alta». */
export function energyText(level: EnergyLevel): string {
  return t(`diary.energy.level.${level}`);
}

/** «1 caffè», «1 tè». */
export function caffeineServing(drink: CaffeineDrink): string {
  return t(`diary.caffeine.serving.${drink}`);
}

/** «1 bicchiere di vino», «1 birra». */
function alcoholServing(drink: AlcoholDrink): string {
  return t(`diary.alcohol.serving.${drink}`);
}

/** «Caffeina · 1 caffè», «Alcol · 1 bicchiere di vino», «Nota · testo», «Energia · 4 su 5, alta». */
export function journalText(entry: JournalEntry): string {
  switch (entry.kind) {
    case 'caffeine':
      return t('diary.journal.caffeine', { serving: caffeineServing(entry.drink) });
    case 'alcohol':
      return t('diary.journal.alcohol', { serving: alcoholServing(entry.drink) });
    case 'note':
      return t('diary.journal.note', { text: entry.text });
    case 'energy':
      return t('diary.journal.energy', { level: entry.level, text: energyText(entry.level) });
  }
}

/** Frase di conferma dopo il tocco: «Caffeina registrata: 1 caffè». */
export function confirmationText(entry: JournalEntry): string {
  switch (entry.kind) {
    case 'caffeine':
      return t('diary.confirm.caffeine', { serving: caffeineServing(entry.drink) });
    case 'alcohol':
      return t('diary.confirm.alcohol', { serving: alcoholServing(entry.drink) });
    case 'note':
      return t('diary.confirm.note');
    case 'energy':
      return t('diary.confirm.energy', { level: entry.level });
  }
}
