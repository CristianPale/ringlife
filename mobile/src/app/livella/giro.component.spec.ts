import { TestBed } from '@angular/core/testing';
import { GiroData, pointAt } from './giro';
import { GiroCenter, GiroComponent } from './giro.component';
import { setLanguage } from '../i18n/language';

const FULL: GiroData = {
  usual: { startMin: -20, endMin: 420 },
  sleep: { startMin: 48, endMin: 425 },
  caffeine: { startMin: 540, endMin: 870 },
  nowMin: 462,
};
const CENTER: GiroCenter = { label: 'Recupero', value: 64, deviation: -1.9 };

function render(giro: GiroData, center: GiroCenter = CENTER) {
  const fixture = TestBed.createComponent(GiroComponent);
  fixture.componentRef.setInput('giro', giro);
  fixture.componentRef.setInput('center', center);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('GiroComponent', () => {
  beforeEach(() => GiroComponent.resetForTests());

  it('draws the usual sleep, last night, the caffeine window and now', () => {
    const root = render(FULL);
    expect(root.querySelector('.usual-arc')?.getAttribute('d')).toBe('M99.63 12.37A96 96 0 0 1 200.73 132.85');
    expect(root.querySelector('.sleep-arc')).not.toBeNull();
    expect(root.querySelector('.caffeine-arc')?.getAttribute('d')).toBe('M175.88 175.88A96 96 0 0 1 49.56 184.16');
    expect(root.querySelectorAll('.tick')).toHaveLength(2);
    expect(root.querySelector('.now')?.getAttribute('cx')).toBe('194.65');
  });

  it('draws the energy as a regular arc inside the tube and moves the hours inwards', () => {
    const without = render(FULL);
    expect(without.querySelector('.energy')).toBeNull();
    expect(Array.from(without.querySelectorAll('.hour')).map((h) => h.getAttribute('y'))).toEqual(['38', '112', '188', '112']);
    GiroComponent.resetForTests();
    const root = render({
      ...FULL,
      energy: {
        type: 'curve',
        title: 'Energia',
        fromMin: 420,
        stepMin: 15,
        points: [30, 60, 70, 50, 80],
        marks: [{ min: 465, label: 'Calo' }],
        caption: null,
      },
    });
    expect(root.querySelectorAll('.energy')).toHaveLength(5);
    expect(root.querySelector<SVGPathElement>('.energy')?.style.stroke).toContain('29%');
    expect(root.querySelectorAll('.energy-mark')).toHaveLength(1);
    expect(Array.from(root.querySelectorAll('.hour')).map((h) => h.getAttribute('y'))).toEqual(['50', '112', '174', '112']);
    expect(root.querySelector('svg')?.getAttribute('aria-label')).toContain('Energia prevista dalle 07:00 alle 08:00: calo verso le 07:45.');
  });

  it('skips what it does not have', () => {
    const root = render({ usual: null, sleep: null, caffeine: null, nowMin: 60 });
    expect(root.querySelector('.usual-arc')).toBeNull();
    expect(root.querySelector('.sleep-arc')).toBeNull();
    expect(root.querySelector('.caffeine-arc')).toBeNull();
    expect(root.querySelectorAll('.tick')).toHaveLength(0);
    expect(root.querySelector('.now')).not.toBeNull();
  });

  it('shows the index at the centre with its livella and standing in words', () => {
    const root = render(FULL);
    expect(root.querySelector('.name')?.textContent).toBe('Recupero, su 100');
    expect(root.querySelector('.value')?.textContent).toBe('64');
    expect(root.querySelector('.bubble')?.getAttribute('cx')).toBe('77.6');
    expect(root.querySelector('.standing')?.textContent).toBe('Peggio del solito');
    expect(root.querySelector('.standing')?.classList.contains('peggio')).toBe(true);
  });

  it('shows an empty tube and says it is calibrating without a deviation', () => {
    const root = render(FULL, { ...CENTER, deviation: null });
    expect(root.querySelector('.bubble')).toBeNull();
    expect(root.querySelector('.standing')?.textContent).toBe('In calibrazione');
  });

  it('describes the whole dial in words for VoiceOver', () => {
    const label = render(FULL).querySelector('svg')?.getAttribute('aria-label') ?? '';
    expect(label).toContain('Sonno dalle 00:48 alle 07:05.');
    expect(label).toContain('Adesso sono le 07:42.');
    expect(label).toContain('Recupero 64 su 100, peggio del solito.');
  });

  describe('in English', () => {
    afterEach(() => setLanguage('it'));

    it('writes the centre and the description in English, and follows a live switch', () => {
      const fixture = TestBed.createComponent(GiroComponent);
      fixture.componentRef.setInput('giro', FULL);
      fixture.componentRef.setInput('center', { ...CENTER, label: 'Recovery' });
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('.standing')?.textContent).toBe('Peggio del solito');
      setLanguage('en');
      fixture.detectChanges();
      expect(root.querySelector('.name')?.textContent).toBe('Recovery, out of 100');
      expect(root.querySelector('.standing')?.textContent).toBe('Worse than usual');
      const label = root.querySelector('svg')?.getAttribute('aria-label') ?? '';
      expect(label).toContain('It is now 07:42.');
      expect(label).toContain('Recovery 64 out of 100, worse than usual.');
      fixture.componentRef.setInput('center', { label: 'Recovery', value: null, deviation: null });
      fixture.detectChanges();
      expect(root.querySelector('.standing')?.textContent).toBe('Calibrating');
      expect(root.querySelector('svg')?.getAttribute('aria-label')).toContain('Recovery: no data yet.');
    });
  });

  it('starts the opening animation only when told to, so it can wait for the startup loader', () => {
    const fixture = TestBed.createComponent(GiroComponent);
    fixture.componentRef.setInput('giro', FULL);
    fixture.componentRef.setInput('center', CENTER);
    fixture.componentRef.setInput('play', false);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList.contains('play')).toBe(false);
    fixture.componentRef.setInput('play', true);
    fixture.detectChanges();
    expect(host.classList.contains('play')).toBe(true);
    expect(host.classList.contains('wait')).toBe(false);
  });

  it('waits hidden until the go, and only the first dial of the session animates', () => {
    const create = (play: boolean) => {
      const fixture = TestBed.createComponent(GiroComponent);
      fixture.componentRef.setInput('giro', FULL);
      fixture.componentRef.setInput('center', CENTER);
      fixture.componentRef.setInput('play', play);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };
    const first = create(false);
    expect(first.classList.contains('wait')).toBe(true);
    // Un secondo giro (la pagina ricreata) nasce già completo: né attesa né animazione.
    const second = create(true);
    expect(second.classList.contains('wait')).toBe(false);
    expect(second.classList.contains('play')).toBe(false);
  });

  it('drops the play class when the opening is over, so later changes do not replay it', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(GiroComponent);
      fixture.componentRef.setInput('giro', FULL);
      fixture.componentRef.setInput('center', CENTER);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.classList.contains('play')).toBe(true);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
      expect(host.classList.contains('play')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  describe('reading the ring with a finger', () => {
    /** Il giro disegnato in un quadrato di 216 pixel dall'angolo in alto a sinistra: pixel e griglia coincidono. */
    function renderSized() {
      const fixture = TestBed.createComponent(GiroComponent);
      fixture.componentRef.setInput('giro', FULL);
      fixture.componentRef.setInput('center', CENTER);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      const svg = host.querySelector('svg')!;
      svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 216, height: 216, right: 216, bottom: 216, x: 0, y: 0, toJSON: () => ({}) });
      const fire = (type: string, x: number, y: number) =>
        svg.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, buttons: 1 }));
      return { fixture, host, svg, fire };
    }

    it('shows the time and what is there where the finger is, and follows it', () => {
      const { fixture, host, fire } = renderSized();
      const at10 = pointAt(600);
      fire('pointerdown', at10.x, at10.y);
      fixture.detectChanges();
      expect(host.classList.contains('reading')).toBe(true);
      expect(host.querySelector('.read-time')?.textContent).toBe('10:00');
      expect(Array.from(host.querySelectorAll('.read-line')).map((l) => l.textContent)).toEqual(['Finestra caffeina']);
      expect(host.querySelector('.cursor-dot')).not.toBeNull();
      const at3 = pointAt(180);
      fire('pointermove', at3.x, at3.y);
      fixture.detectChanges();
      expect(host.querySelector('.read-time')?.textContent).toBe('03:00');
      expect(Array.from(host.querySelectorAll('.read-line')).map((l) => l.textContent)).toEqual(['Sonno di stanotte']);
    });

    it('keeps a touch that starts on the ring away from the page, so it cannot pull to refresh', () => {
      const { fixture, host } = renderSized();
      const states: boolean[] = [];
      fixture.componentInstance.readingChange.subscribe((v) => states.push(v));
      const outer = vi.fn();
      document.body.appendChild(host);
      document.body.addEventListener('touchstart', outer);
      try {
        const touchAt = (x: number, y: number) => {
          const event = new Event('touchstart', { bubbles: true, cancelable: true });
          Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: y }] });
          host.querySelector('svg')!.dispatchEvent(event);
          return event;
        };
        const p = pointAt(600);
        const onRing = touchAt(p.x, p.y);
        expect(onRing.defaultPrevented).toBe(true);
        expect(outer).not.toHaveBeenCalled();
        const onCentre = touchAt(108, 108);
        expect(onCentre.defaultPrevented).toBe(false);
        expect(outer).toHaveBeenCalledTimes(1);

        host.querySelector('svg')!.dispatchEvent(new MouseEvent('pointerdown', { clientX: p.x, clientY: p.y, bubbles: true }));
        fixture.detectChanges();
        expect(states.at(-1)).toBe(true);
      } finally {
        document.body.removeEventListener('touchstart', outer);
        host.remove();
      }
    });

    it('lets the reading go 3 seconds after the finger leaves', () => {
      vi.useFakeTimers();
      try {
        const { fixture, host, fire } = renderSized();
        const p = pointAt(600);
        fire('pointerdown', p.x, p.y);
        fire('pointerup', p.x, p.y);
        fixture.detectChanges();
        expect(host.querySelector('.read-time')).not.toBeNull();
        vi.advanceTimersByTime(3000);
        fixture.detectChanges();
        expect(host.querySelector('.read-time')).toBeNull();
        expect(host.classList.contains('reading')).toBe(false);
      } finally {
        vi.useRealTimers();
      }
    });

    it('leaves the centre to the Recovery link, and swallows the click after a reading', () => {
      const { fixture, host, svg, fire } = renderSized();
      const outer = vi.fn();
      host.addEventListener('click', outer);
      document.body.appendChild(host);
      document.body.addEventListener('click', outer);
      try {
        fire('pointerdown', 108, 108);
        fixture.detectChanges();
        expect(host.querySelector('.read-time')).toBeNull();
        svg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(outer).toHaveBeenCalledTimes(2);

        const p = pointAt(600);
        fire('pointerdown', p.x, p.y);
        const click = new MouseEvent('click', { bubbles: true, cancelable: true });
        svg.dispatchEvent(click);
        expect(click.defaultPrevented).toBe(true);
        // Il clic si ferma al giro: il collegamento intorno non lo riceve.
        expect(outer).toHaveBeenCalledTimes(3);
      } finally {
        document.body.removeEventListener('click', outer);
        host.remove();
      }
    });
  });
});
