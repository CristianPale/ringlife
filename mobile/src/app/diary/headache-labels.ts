import { ChipOption } from '../shared/chip-group.component';
import { t, tp } from '../i18n/i18n';
import { HeadacheEpisode } from './headache.model';
import { formatClock, formatDuration } from './headache-time';
import { liveOption } from './live-option';

export const SYMPTOM_OPTIONS: readonly ChipOption[] = [
  liveOption('photophobia', 'diary.symptom.photophobia'),
  liveOption('nausea', 'diary.symptom.nausea'),
  liveOption('phonophobia', 'diary.symptom.phonophobia'),
  liveOption('aura', 'diary.symptom.aura'),
  liveOption('other', 'diary.symptom.other'),
];

export const LOCATION_OPTIONS: readonly ChipOption[] = [
  liveOption('left', 'diary.location.left'),
  liveOption('right', 'diary.location.right'),
  liveOption('both', 'diary.location.both'),
  liveOption('nape', 'diary.location.nape'),
];

export const MEDICATION_HELP_OPTIONS: readonly ChipOption[] = [
  liveOption('a_lot', 'diary.help.a_lot'),
  liveOption('a_little', 'diary.help.a_little'),
  liveOption('not_at_all', 'diary.help.not_at_all'),
];

export const CAUSE_OPTIONS: readonly ChipOption[] = [
  liveOption('little_sleep', 'diary.cause.little_sleep'),
  liveOption('stress', 'diary.cause.stress'),
  liveOption('skipped_meal', 'diary.cause.skipped_meal'),
  liveOption('weather', 'diary.cause.weather'),
  liveOption('screens', 'diary.cause.screens'),
  liveOption('other', 'diary.cause.other'),
];

/** Intensità più alta raggiunta durante l'episodio. */
export function peakIntensity(episode: HeadacheEpisode): number {
  const values = [episode.intensity, ...episode.intensityLog.map((p) => p.value)];
  return Math.max(...values);
}

/** «farmaco alle 07:58», «2 farmaci», o niente. */
function medicationText(episode: HeadacheEpisode): string | null {
  const taken = episode.medicationAt;
  if (taken.length === 0) {
    return null;
  }
  return taken.length === 1
    ? t('diary.summary.medicationAt', { time: formatClock(new Date(taken[0])) })
    : tp('diary.summary.medications', taken.length);
}

/** «07:44–08:56 · intensità massima 6 · farmaco alle 07:58», per un episodio finito. */
export function episodeSummary(episode: HeadacheEpisode): string {
  const start = new Date(episode.startedAt);
  const range = episode.endedAt
    ? `${formatClock(start)}–${formatClock(new Date(episode.endedAt))}`
    : t('diary.summary.since', { time: formatClock(start) });
  return [range, t('diary.summary.peak', { value: peakIntensity(episode) }), medicationText(episode)].filter(Boolean).join(' · ');
}

/** «Cefalea · intensità massima 6 · 1 h 12», o «in corso». */
export function timelineText(episode: HeadacheEpisode): string {
  if (episode.endedAt === null) {
    return t('diary.timeline.headacheOpen', { value: episode.intensity });
  }
  const duration = formatDuration(new Date(episode.startedAt), new Date(episode.endedAt));
  return t('diary.timeline.headache', { peak: peakIntensity(episode), duration });
}
