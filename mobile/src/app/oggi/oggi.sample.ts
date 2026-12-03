import { bodyRows } from '../sonno/sonno.rows';
import { t } from '../i18n/i18n';
import { segmentsAround } from './oggi.from-server';
import { OggiSample } from './oggi.model';

/**
 * Dati SINTETICI per sviluppare la schermata prima che esistano sync e backend.
 * Il riepilogo e gli indici arriveranno dal backend (ADR 0006); qui sono valori di esempio.
 * I testi sono getter: si scrivono nella lingua di adesso a ogni lettura, quindi seguono il cambio di lingua
 * (docs/adr/0054).
 */
export const OGGI_SAMPLE: OggiSample = {
  date: new Date('2026-11-03T08:00:00+01:00'),
  batteryPercent: 62,
  get syncText() {
    return t('oggi.sample.sync', { time: '07:41' });
  },
  get summary() {
    return segmentsAround(t('oggi.sample.summary'), { text: t('oggi.sample.below'), tone: 'peggio' });
  },
  get summaryDetail() {
    return [{ text: t('oggi.summary.debt', { hours: '4 h 10' }) }];
  },
  calibration: null,
  get night() {
    return bodyRows(
      { restingHr: 52, hrv: 38, tempDeviation: 0.2, spo2: 96 },
      { restingHr: 0.4, hrv: -1.8, temp: 0.8, spo2: -0.4 },
    );
  },
  recupero: {
    domain: 'recupero',
    get label() {
      return t('oggi.name.recupero');
    },
    value: 64,
    deviation: -1.9,
    calibrationDays: 28,
  },
  sonno: {
    domain: 'sonno',
    get label() {
      return t('oggi.name.sonno');
    },
    value: 62,
    deviation: -2.65,
    calibrationDays: 28,
  },
  movimento: { steps: 1240, goal: 8000 },
  stress: {
    domain: 'stress',
    get label() {
      return t('oggi.name.stressYesterday');
    },
    value: 74,
    deviation: 0.2,
    calibrationDays: 28,
  },
  giro: {
    usual: { startMin: -20, endMin: 420 },
    sleep: { startMin: 48, endMin: 425 },
    caffeine: { startMin: 540, endMin: 870 },
    // Energia prevista (docs/adr/0052) dopo una notte di circa 6 ore, dalle 7 alle 23.
    energy: {
      type: 'curve',
      get title() {
        return t('oggi.sample.energyTitle');
      },
      fromMin: 420,
      stepMin: 15,
      points: [
        27, 42, 51, 56, 58, 60, 61, 61, 61, 62, 62, 62, 62, 62, 63, 63, 64, 64, 65, 65, 65, 65, 64, 63, 62, 61, 60, 60, 60,
        61, 63, 64, 66, 68, 70, 71, 72, 73, 73, 73, 73, 72, 71, 70, 69, 68, 67, 66, 64, 62, 61, 59, 57, 55, 53, 50, 48, 45,
        43, 40, 37, 35, 32, 29, 26,
      ],
      marks: [
        {
          min: 810,
          get label() {
            return t('oggi.sample.dip');
          },
        },
        {
          min: 975,
          get label() {
            return t('oggi.sample.peak');
          },
        },
      ],
      caption: null,
    },
    nowMin: 462,
  },
};
