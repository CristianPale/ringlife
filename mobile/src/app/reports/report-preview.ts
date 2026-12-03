import { MigraineReportData } from '../api/api.model';
import { formatDecimal, t, tp } from '../i18n/i18n';

/** Quanti episodi servono per cercare ricorrenze (docs/adr/0015). */
export const MIN_EPISODES_FOR_RECURRENCES = 5;

function duration(minutes: number): string {
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

/** Le righe dell'anteprima: le stesse cose che finiscono nel PDF, in breve. */
export function previewLines(data: MigraineReportData): string[] {
  const s = data.summary;
  if (s === null) {
    return [t('reports.preview.none', { days: data.days })];
  }
  const lines = [
    t('reports.preview.episodesInDays', {
      episodes: tp('reports.preview.episodes', s.episodes),
      days: tp('reports.preview.days', s.headacheDays),
    }),
    t('reports.preview.intensity', { max: s.peakMax, average: formatDecimal(s.peakAverage) }),
    s.averageDurationMin === null
      ? t('reports.preview.noDuration')
      : t('reports.preview.duration', { duration: duration(s.averageDurationMin) }),
    t('reports.preview.intakesInDays', {
      intakes: tp('reports.preview.intakes', s.medicationIntakes),
      days: tp('reports.preview.days', s.medicationDays),
    }),
    tp('reports.preview.listed', data.episodes.length),
  ];
  if (s.episodes < MIN_EPISODES_FOR_RECURRENCES) {
    lines.push(t('reports.preview.notSearched', { min: MIN_EPISODES_FOR_RECURRENCES }));
  } else {
    lines.push(
      data.recurrences.length === 0
        ? t('reports.preview.noRecurrences')
        : tp('reports.preview.recurrences', data.recurrences.length),
    );
  }
  return lines;
}
