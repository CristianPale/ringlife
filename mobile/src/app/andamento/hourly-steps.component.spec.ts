import { TestBed } from '@angular/core/testing';
import { setLanguage } from '../i18n/language';
import { HourlyStepsComponent } from './hourly-steps.component';

const STEPS = [0, 0, 0, 0, 0, 0, 0, 180, 640, 420, 310, 120, 380, 520, 260, 140, 90, 410, 720, 480, 300, 150, 70, 280];

function render() {
  const fixture = TestBed.createComponent(HourlyStepsComponent);
  fixture.componentRef.setInput('steps', STEPS);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('HourlyStepsComponent', () => {
  afterEach(() => setLanguage('it'));

  it('draws one bar per hour and marks the active ones', () => {
    const root = render();
    expect(root.querySelectorAll('.bar')).toHaveLength(24);
    expect(root.querySelectorAll('.bar.is-active')).toHaveLength(11);
  });

  it('describes the hours in words', () => {
    expect(render().querySelector('svg')?.getAttribute('aria-label')).toBe('Passi ora per ora: 11 ore con almeno 250 passi su 24');
  });

  it('describes the hours in English', () => {
    setLanguage('en');
    expect(render().querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Steps hour by hour: 11 hours with at least 250 steps out of 24',
    );
  });
});
