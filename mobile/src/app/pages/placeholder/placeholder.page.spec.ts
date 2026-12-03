import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { setLanguage } from '../../i18n/language';
import { PlaceholderPage } from './placeholder.page';

describe('PlaceholderPage', () => {
  afterEach(() => setLanguage('it'));

  function render() {
    TestBed.configureTestingModule({
      imports: [PlaceholderPage],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { title: 'Prova', back: true } } } }],
    });
    const fixture = TestBed.createComponent(PlaceholderPage);
    fixture.detectChanges();
    return Object.assign(fixture.nativeElement as HTMLElement, { fixture });
  }

  it('says the screen is coming, with the title from the route', () => {
    const root = render();
    expect(root.querySelector('ion-title')?.textContent).toBe('Prova');
    expect(root.querySelector('p')?.textContent).toBe('Questa schermata arriva nelle prossime fasi.');
    expect(root.querySelector('ion-back-button')?.getAttribute('aria-label')).toBe('Indietro a Oggi');
  });

  it('switches to English live', () => {
    const root = render();
    setLanguage('en');
    root.fixture.detectChanges();
    expect(root.querySelector('p')?.textContent).toBe('This screen is coming in a later phase.');
    expect(root.querySelector('ion-back-button')?.getAttribute('aria-label')).toBe('Back to Today');
  });
});
