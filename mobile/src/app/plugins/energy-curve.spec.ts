import { CurveCard, PluginView } from './plugin.model';
import { curveChart, curveEnd, curveValueAt, energyArc, energyCurveOf, energyLine, energyOpacity } from './energy-curve';

/** Dalle 07:00 alle 08:00, un punto ogni 15 minuti; calo alle 07:30, picco alle 07:45. */
const CURVE: CurveCard = {
  type: 'curve',
  title: 'Energia prevista di oggi',
  fromMin: 420,
  stepMin: 15,
  points: [40, 60, 50, 80, 70],
  marks: [
    { min: 465, label: 'Picco' },
    { min: 450, label: 'Calo' },
  ],
  caption: null,
};

const view = (cards: unknown[]): PluginView => ({
  manifest: { id: 'energy', name: 'Energia prevista', description: '', version: '1', requires: [], config: [] },
  enabled: true,
  config: {},
  result: { cards, insights: [] },
});

describe('energy curve', () => {
  it('reads the curve card of the plugin and ignores a broken one', () => {
    expect(energyCurveOf(view([{ type: 'text', body: 'x' }, CURVE]))?.points).toEqual([40, 60, 50, 80, 70]);
    expect(energyCurveOf(view([{ ...CURVE, points: [40, 120] }]))).toBeNull();
    expect(energyCurveOf(view([{ ...CURVE, stepMin: 0 }]))).toBeNull();
    expect(energyCurveOf({ ...view([]), result: null })).toBeNull();
  });

  it('gives the value at the nearest quarter hour, and nothing outside the curve', () => {
    expect(curveEnd(CURVE)).toBe(480);
    expect(curveValueAt(CURVE, 430)).toBe(60);
    expect(curveValueAt(CURVE, 426)).toBe(40);
    expect(curveValueAt(CURVE, 419)).toBe(40);
    expect(curveValueAt(CURVE, 400)).toBeNull();
    expect(curveValueAt(CURVE, 500)).toBeNull();
  });

  it('says the energy now and the next event, in the order of the day', () => {
    expect(energyLine(CURVE, 435)).toBe('Energia adesso 60\u00a0su\u00a0100 · calo verso le 07:30');
    expect(energyLine(CURVE, 460)).toBe('Energia adesso 80\u00a0su\u00a0100 · picco alle 07:45');
    expect(energyLine(CURVE, 475)).toBe('Energia adesso 70\u00a0su\u00a0100 · in discesa verso sera');
  });

  it('before waking up names the events of the day, after bedtime only the peak', () => {
    expect(energyLine(CURVE, 300)).toBe('Oggi: calo verso le 07:30, picco alle 07:45');
    expect(energyLine(CURVE, 600)).toBe('Energia di oggi: picco alle 07:45');
    expect(energyLine({ ...CURVE, marks: [] }, 300)).toBe('Energia prevista dal risveglio');
  });

  it('keeps counting after midnight when the curve goes past it', () => {
    const late: CurveCard = { ...CURVE, fromMin: 1380, points: [50, 50, 50, 50, 50, 50, 50, 50, 50], marks: [] };
    expect(energyLine(late, 30)).toBe('Energia adesso 50\u00a0su\u00a0100 · in discesa verso sera');
  });

  it('fills the stroke from 0.15 at 20 and below to full at 80 and above', () => {
    expect(energyOpacity(0)).toBe(0.15);
    expect(energyOpacity(20)).toBe(0.15);
    expect(energyOpacity(50)).toBe(0.57);
    expect(energyOpacity(95)).toBe(1);
  });

  it('draws one stroke per point on a regular arc, from wake-up to bedtime, with the marks on it', () => {
    const arc = energyArc(CURVE);
    expect(arc.segments).toHaveLength(5);
    expect(arc.segments.map((s) => s.opacity)).toEqual([0.43, 0.72, 0.57, 1, 0.86]);
    expect(arc.segments[0].color).toBe('color-mix(in srgb, var(--rl-text) 43%, var(--rl-bg))');
    // Tutti i tratti stanno sullo stesso cerchio di raggio 80.
    expect(arc.segments.every((s) => s.d.includes('A80 80 '))).toBe(true);
    expect(arc.marks.map((m) => m.min)).toEqual([465, 450]);
    expect(Math.hypot(arc.marks[0].x - 108, arc.marks[0].y - 108)).toBeCloseTo(80, 1);
    expect(energyArc({ ...CURVE, points: [50] }).segments).toHaveLength(0);
  });

  it('draws the card chart from left to right, higher values higher, with hours every four hours', () => {
    const day: CurveCard = { ...CURVE, points: Array.from({ length: 65 }, (_, i) => (i === 32 ? 100 : 0)) };
    const chart = curveChart(day);
    const points = chart.line.split(' ').map((p) => p.split(',').map(Number));
    expect(points[0]).toEqual([0, 120]);
    expect(points[32]).toEqual([160, 18]);
    expect(points[64][0]).toBe(320);
    expect(chart.hours.map((h) => h.label)).toEqual(['08', '12', '16', '20']);
    expect(chart.marks.map((m) => `${m.label} ${m.time}`)).toEqual(['Picco 07:45', 'Calo 07:30']);
  });
});
