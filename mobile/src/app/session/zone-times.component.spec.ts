import { TestBed } from '@angular/core/testing';
import { ZoneTimesComponent } from './zone-times.component';
import { setLanguage } from '../i18n/language';

describe('ZoneTimesComponent', () => {
  it('lists the five zones from the hardest, with their range and time', () => {
    const fixture = TestBed.createComponent(ZoneTimesComponent);
    fixture.componentRef.setInput('maxHr', 200);
    fixture.componentRef.setInput('samples', [
      { t: 0, bpm: 150 },
      { t: 61_000, bpm: 150 },
    ]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const rows = Array.from(root.querySelectorAll('li'));
    expect(rows.map((li) => li.querySelector('.name')?.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Zona 5 · massima da 180',
      'Zona 4 · intensa 160-179',
      'Zona 3 · moderata 140-159',
      'Zona 2 · leggera 120-139',
      'Zona 1 · molto leggera 100-119',
    ]);
    // 5 secondi dal primo battito (il buco si ferma lì) più 1 s dell'ultimo.
    expect(rows[2].querySelector('.time')?.textContent).toBe('0:06');
    expect(root.textContent).toContain('Battito massimo stimato dall\'età: 200');
  });

  describe('in English', () => {
    afterEach(() => setLanguage('it'));

    it('names the zones and the maximum in English', () => {
      setLanguage('en');
      const fixture = TestBed.createComponent(ZoneTimesComponent);
      fixture.componentRef.setInput('maxHr', 200);
      fixture.componentRef.setInput('samples', [{ t: 0, bpm: 150 }]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const names = Array.from(root.querySelectorAll('li .name')).map((n) => n.textContent?.replace(/\s+/g, ' ').trim());
      expect(names[0]).toBe('Zone 5 · maximum from 180');
      expect(names[4]).toBe('Zone 1 · very light 100-119');
      expect(root.querySelector('.note')?.textContent).toBe(
        'Maximum heart rate estimated from age: 200 beats per minute (208 − 0.7 × age). Below zone 1: 0:00.',
      );
    });
  });
});
