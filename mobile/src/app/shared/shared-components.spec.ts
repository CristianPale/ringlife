import { TestBed } from '@angular/core/testing';
import { setLanguage } from '../i18n/language';
import { NoDataComponent } from './no-data.component';
import { SignalRowComponent } from './signal-row.component';
import { SwitchRowComponent } from './switch-row.component';

describe('shared components', () => {
  afterEach(() => setLanguage('it'));

  function switchRow(checked: boolean): HTMLElement {
    const fixture = TestBed.createComponent(SwitchRowComponent);
    fixture.componentRef.setInput('label', 'Stress');
    fixture.componentRef.setInput('checked', checked);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('says whether a switch is on, in Italian and in English', () => {
    expect(switchRow(true).querySelector('.state')?.textContent).toBe('Acceso');
    setLanguage('en');
    expect(switchRow(true).querySelector('.state')?.textContent).toBe('On');
    expect(switchRow(false).querySelector('.state')?.textContent).toBe('Off');
  });

  it('says there is no data yet, with the default texts in the current language', () => {
    const it = TestBed.createComponent(NoDataComponent);
    it.detectChanges();
    expect((it.nativeElement as HTMLElement).querySelector('p')?.textContent).toBe('Nessun dato ancora.');
    setLanguage('en');
    it.detectChanges();
    const texts = Array.from((it.nativeElement as HTMLElement).querySelectorAll('p')).map((p) => p.textContent);
    expect(texts).toEqual(['No data yet.', 'It shows up after the next ring sync, once the server has calculated the result.']);
  });

  it('writes the weight and the score of a signal in English', () => {
    setLanguage('en');
    const fixture = TestBed.createComponent(SignalRowComponent);
    fixture.componentRef.setInput('signal', {
      id: 'hrv',
      label: 'HRV',
      help: '',
      weight: 0.35,
      score: 80,
      zone: 'ottimo',
      valueText: '48 ms',
    });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.signal-weight')?.textContent).toBe('weighs 35%');
    expect(root.querySelector('.bar')?.getAttribute('aria-label')).toBe('HRV: 80 out of 100');
  });
});
