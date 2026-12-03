import {
  arcPath,
  clockText,
  describeGiro,
  inRange,
  localMinutes,
  minutesAt,
  normalizeMinutes,
  pointAt,
  readingAt,
  tickLine,
} from './giro';
import { setLanguage } from '../i18n/language';

describe('normalizeMinutes', () => {
  it('riporta gli orari nelle 24 ore', () => {
    expect(normalizeMinutes(-20)).toBe(1420);
    expect(normalizeMinutes(1500)).toBe(60);
    expect(normalizeMinutes(0)).toBe(0);
  });
});

describe('pointAt', () => {
  it('mette mezzanotte in alto e le sei a destra', () => {
    expect(pointAt(0)).toEqual({ x: 108, y: 12 });
    expect(pointAt(360)).toEqual({ x: 204, y: 108 });
    expect(pointAt(720)).toEqual({ x: 108, y: 204 });
    expect(pointAt(1080)).toEqual({ x: 12, y: 108 });
  });

  it('riproduce l’adesso del disegno (07:42)', () => {
    expect(pointAt(7 * 60 + 42)).toEqual({ x: 194.65, y: 149.33 });
  });
});

describe('arcPath', () => {
  it('disegna il sonno abituale a cavallo della mezzanotte (23:40-07:00)', () => {
    expect(arcPath({ startMin: -20, endMin: 420 })).toBe('M99.63 12.37A96 96 0 0 1 200.73 132.85');
  });

  it('gira dall’altra parte quando l’arco supera mezzo giro', () => {
    expect(arcPath({ startMin: 0, endMin: 1000 })).toContain(' 0 1 1 ');
    expect(arcPath({ startMin: 0, endMin: 300 })).toContain(' 0 0 1 ');
  });

  it('accetta un inizio negativo e una fine oltre le 24 ore', () => {
    expect(arcPath({ startMin: -20, endMin: 420 })).toBe(arcPath({ startMin: 1420, endMin: 1860 }));
  });

  it('riproduce la finestra caffeina del disegno (9:00-14:30)', () => {
    expect(arcPath({ startMin: 540, endMin: 870 })).toBe('M175.88 175.88A96 96 0 0 1 49.56 184.16');
  });
});

describe('tickLine', () => {
  it('va dal raggio 88 al 104', () => {
    expect(tickLine(-20)).toEqual({ x1: 100.33, y1: 20.33, x2: 98.94, y2: 4.4 });
  });
});

describe('clockText', () => {
  it('scrive l’orario con due cifre, anche prima di mezzanotte', () => {
    expect(clockText(425)).toBe('07:05');
    expect(clockText(-20)).toBe('23:40');
  });
});

describe('describeGiro', () => {
  it('dice a parole sonno, orario abituale, caffeina e adesso', () => {
    const text = describeGiro(
      {
        usual: { startMin: -20, endMin: 420 },
        sleep: { startMin: 48, endMin: 425 },
        caffeine: { startMin: 540, endMin: 870 },
        nowMin: 462,
      },
      'Recupero 64, peggio del solito.',
    );
    expect(text).toContain('Sonno dalle 00:48 alle 07:05.');
    expect(text).toContain('Di solito dalle 23:40 alle 07:00.');
    expect(text).toContain('Finestra della caffeina dalle 09:00 alle 14:30.');
    expect(text).toContain('Adesso sono le 07:42.');
    expect(text.endsWith('Recupero 64, peggio del solito.')).toBe(true);
  });

  it('salta quello che non c’è', () => {
    const text = describeGiro({ usual: null, sleep: null, caffeine: null, nowMin: 60 }, 'In calibrazione.');
    expect(text).toBe('Giro delle 24 ore. Adesso sono le 01:00. In calibrazione.');
  });
});

describe('localMinutes', () => {
  it('conta i minuti dalla mezzanotte di Roma, ora legale compresa', () => {
    expect(localMinutes(new Date('2026-11-03T06:42:00Z'))).toBe(7 * 60 + 42);
    expect(localMinutes(new Date('2026-07-03T05:42:00Z'))).toBe(7 * 60 + 42);
    expect(localMinutes(new Date('2026-11-02T23:00:00Z'))).toBe(0);
  });
});

describe('reading the dial', () => {
  it('turns a point of the dial into the time, to the quarter hour', () => {
    expect(minutesAt(108, 12)).toBe(0);
    expect(minutesAt(204, 108)).toBe(360);
    expect(minutesAt(108, 204)).toBe(720);
    expect(minutesAt(12, 108)).toBe(1080);
    const p = pointAt(14 * 60 + 10);
    expect(minutesAt(p.x, p.y)).toBe(14 * 60 + 15);
    // Poco prima di mezzanotte torna a 0, non 1440.
    const late = pointAt(1435);
    expect(minutesAt(late.x, late.y)).toBe(0);
  });

  it('knows a range across midnight', () => {
    expect(inRange({ startMin: -20, endMin: 420 }, 1430)).toBe(true);
    expect(inRange({ startMin: -20, endMin: 420 }, 300)).toBe(true);
    expect(inRange({ startMin: -20, endMin: 420 }, 600)).toBe(false);
    expect(inRange({ startMin: 540, endMin: 870 }, 600)).toBe(true);
  });

  it('says the energy, the night, your usual sleep and the caffeine window at a time', () => {
    const data = {
      usual: { startMin: -20, endMin: 420 },
      sleep: { startMin: 48, endMin: 425 },
      caffeine: { startMin: 540, endMin: 870 },
      energy: {
        type: 'curve' as const,
        title: 'Energia',
        fromMin: 420,
        stepMin: 15,
        points: Array.from({ length: 65 }, (_, i) => 30 + i),
        marks: [],
        caption: null,
      },
      nowMin: 462,
    };
    expect(readingAt(data, 600)).toEqual({ minutes: 600, time: '10:00', lines: ['Energia 42\u00a0su\u00a0100', 'Finestra caffeina'] });
    expect(readingAt(data, 120).lines).toEqual(['Sonno di stanotte']);
    expect(readingAt(data, 15).lines).toEqual(['Di solito dormi']);
    expect(readingAt({ ...data, usual: null, sleep: null }, 30).lines).toEqual(['Niente da segnare']);
  });

  it('follows a curve past midnight into the small hours', () => {
    const late = { usual: null, sleep: null, caffeine: null, nowMin: 0,
      energy: { type: 'curve' as const, title: 'E', fromMin: 1380, stepMin: 15, points: [50, 50, 50, 50, 50, 40, 40, 40, 40], marks: [], caption: null } };
    expect(readingAt(late, 30).lines).toEqual(['Energia 40\u00a0su\u00a0100']);
  });
});

describe('the dial in English', () => {
  afterEach(() => setLanguage('it'));

  const curve = {
    type: 'curve' as const,
    title: 'Energy',
    fromMin: 420,
    stepMin: 15,
    points: Array.from({ length: 65 }, (_, i) => 30 + i),
    marks: [
      { min: 975, label: 'Peak' },
      { min: 810, label: 'Dip' },
    ],
    caption: null,
  };

  it('describes the dial in English', () => {
    setLanguage('en');
    const text = describeGiro(
      { usual: { startMin: -20, endMin: 420 }, sleep: { startMin: 48, endMin: 425 }, caffeine: { startMin: 540, endMin: 870 }, energy: curve, nowMin: 462 },
      'Recovery 64 out of 100, worse than usual.',
    );
    expect(text).toBe(
      '24-hour dial. Sleep from 00:48 to 07:05. You usually sleep from 23:40 to 07:00. Caffeine window from 09:00 to 14:30. ' +
        'Predicted energy from 07:00 to 23:00: dip around 13:30, peak at 16:15. It is now 07:42. Recovery 64 out of 100, worse than usual.',
    );
  });

  it('reads the dial at a time in English', () => {
    setLanguage('en');
    const data = { usual: { startMin: -20, endMin: 420 }, sleep: { startMin: 48, endMin: 425 }, caffeine: { startMin: 540, endMin: 870 }, energy: curve, nowMin: 462 };
    expect(readingAt(data, 600).lines).toEqual(['Energy 42\u00a0out\u00a0of\u00a0100', 'Caffeine window']);
    expect(readingAt({ ...data, energy: null }, 120).lines).toEqual(["Last night's sleep"]);
    expect(readingAt({ ...data, energy: null }, 15).lines).toEqual(['You usually sleep']);
    expect(readingAt({ ...data, energy: null, usual: null, sleep: null }, 30).lines).toEqual(['Nothing to note']);
  });
});
