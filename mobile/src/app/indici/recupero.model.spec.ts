import {
  Contributor,
  RECOVERY_WEIGHTS,
  contributorPhrase,
  contributorWords,
  draggingContributors,
  recoveryScore,
  scoreFromDeviation,
  splitReading,
  verdictFor,
} from './recupero.model';
import { setLanguage } from '../i18n/language';
import { RECUPERO_SAMPLE } from './recupero.sample';
import { zoneForScore } from '../oggi/zone';

function signal(id: Contributor['id'], score: number): Contributor {
  return { id, label: id, weight: RECOVERY_WEIGHTS[id], score, zone: zoneForScore(score), help: '', valueText: '' };
}

describe('recupero model', () => {
  it('has weights that sum to one', () => {
    const total = Object.values(RECOVERY_WEIGHTS).reduce((sum, w) => sum + w, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it('maps a deviation to a score, with 75 on your average', () => {
    expect(scoreFromDeviation(0)).toBe(75);
    expect(scoreFromDeviation(2)).toBe(100);
    expect(scoreFromDeviation(-2)).toBe(50);
  });

  it('limits the deviation to [-3, 3] and the score to 0-100', () => {
    expect(scoreFromDeviation(10)).toBe(100);
    expect(scoreFromDeviation(-10)).toBe(38);
    expect(scoreFromDeviation(-3)).toBe(scoreFromDeviation(-10));
  });

  it('gives 75 when every signal is on your average', () => {
    const all = (['hrv', 'hr-riposo', 'temperatura', 'sonno', 'stress'] as const).map((id) => signal(id, 75));
    expect(recoveryScore(all)).toBe(75);
  });

  it('weights the signals: a low HRV costs more than a low stress', () => {
    const lowHrv = [signal('hrv', 40), signal('stress', 75)];
    const lowStress = [signal('hrv', 75), signal('stress', 40)];
    expect(recoveryScore(lowHrv)).toBeLessThan(recoveryScore(lowStress));
  });

  it('matches the Recupero tile on Oggi (64)', () => {
    expect(RECUPERO_SAMPLE.value).toBe(64);
    expect(RECUPERO_SAMPLE.zone).toBe('attenzione');
  });

  it('picks the verdict from the zone thresholds', () => {
    expect(verdictFor(90).title).toBe('Puoi spingere');
    expect(verdictFor(85).title).toBe('Puoi spingere');
    expect(verdictFor(84).title).toBe('Giornata nella norma');
    expect(verdictFor(70).title).toBe('Giornata nella norma');
    expect(verdictFor(69).title).toBe('Vai piano oggi');
  });

  it('names what drags the score down, most relevant first', () => {
    const names = draggingContributors(RECUPERO_SAMPLE.contributors).map((c) => c.id);
    expect(names).toEqual(['hrv', 'hr-riposo']);
  });

  it('names nothing when every signal is at or above your average', () => {
    const fine = [signal('hrv', 80), signal('hr-riposo', 75), signal('sonno', 90)];
    expect(draggingContributors(fine)).toEqual([]);
  });

  it('keeps at most two dragging signals', () => {
    const bad = (['hrv', 'hr-riposo', 'temperatura', 'sonno'] as const).map((id) => signal(id, 20));
    expect(draggingContributors(bad)).toHaveLength(2);
  });

  it('ends the 90-day history with the same week as the tile', () => {
    const history = RECUPERO_SAMPLE.history;
    expect(history).toHaveLength(90);
    expect(history.slice(-7)).toEqual([78, 82, 76, 72, 80, 69, 64]);
    expect(history.every((v) => v >= 0 && v <= 100)).toBe(true);
  });

  it('writes where a signal stands, with its weight, and spells out the units', () => {
    expect(contributorWords(-2, 'up', 0.35)).toEqual({ sub: 'Peggio del solito, peso 35%', tone: 'peggio' });
    expect(contributorWords(2, 'neutral', 0.15)).toEqual({ sub: 'Più alta del solito, peso 15%', tone: null });
    expect(contributorWords(null, 'up', 0.1).sub).toBe('In calibrazione, peso 10%');
    expect(splitReading('38 ms')).toEqual({ value: '38', unit: 'millisecondi' });
    expect(contributorPhrase('hrv')).toBe('la variabilità della frequenza cardiaca (HRV)');
  });

  describe('in English', () => {
    beforeEach(() => setLanguage('en'));
    afterEach(() => setLanguage('it'));

    it('gives the verdict and the words under each signal', () => {
      expect(verdictFor(90).title).toBe('You can push');
      expect(verdictFor(75).title).toBe('A normal day');
      expect(verdictFor(60).title).toBe('Take it easy today');
      expect(contributorWords(-2, 'up', 0.35).sub).toBe('Worse than usual, weight 35%');
      expect(contributorWords(2, 'down', 0.25).sub).toBe('Worse than usual, weight 25%');
      expect(contributorWords(0.3, 'up', 0.25).sub).toBe('As usual, weight 25%');
      expect(contributorWords(-2, 'neutral', 0.15).sub).toBe('Lower than usual, weight 15%');
      expect(splitReading('56 bpm')).toEqual({ value: '56', unit: 'beats per minute' });
      expect(contributorPhrase('stress')).toBe("yesterday's stress");
    });

    it('translates the sample signals when the language changes', () => {
      const [hrv, rhr, temp, sonno] = RECUPERO_SAMPLE.contributors;
      expect(hrv.fullName).toBe('Heart rate variability');
      expect(rhr.label).toBe('Resting heart rate');
      expect(rhr.baselineText).toBe('Your average: 54 bpm');
      expect(temp.valueText).toBe('+0.0 °C');
      expect(sonno.valueText).toBe('62 out of 100');
    });
  });
});
