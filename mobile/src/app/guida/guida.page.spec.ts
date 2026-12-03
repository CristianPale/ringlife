import { ComponentRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GUIDE } from './guide';
import { GuidaPage } from './guida.page';
import { InfoLinkComponent } from './info-link.component';
import { setLanguage } from '../i18n/language';

describe('GuidaPage', () => {
  async function render(topic?: string) {
    await TestBed.configureTestingModule({
      imports: [GuidaPage],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(GuidaPage);
    (fixture.componentRef as ComponentRef<GuidaPage>).setInput('topic', topic);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('lists every page by group when there is no topic', async () => {
    const root = await render();
    const groups = Array.from(root.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(groups).toEqual([
      'Gli indici',
      "Le misure dell'anello",
      'Il sonno',
      'I plugin',
      "Usare l'app",
    ]);
    expect(root.querySelectorAll('.topic-link')).toHaveLength(Object.keys(GUIDE).length);
    expect(root.querySelector('a[href="/guida/jet-lag-sociale"]')?.textContent).toContain(
      'Jet lag sociale',
    );
  });

  it('shows one page with its sections and links to the related ones', async () => {
    const root = await render('jet-lag-sociale');
    expect(root.querySelector('h1')?.textContent).toBe('Jet lag sociale');
    expect(root.querySelector('.lead')?.textContent).toContain('fine settimana');
    expect(root.textContent).toContain('Come lo calcola RingLife');
    const related = Array.from(root.querySelectorAll('.topic-link')).map((a) =>
      a.getAttribute('href'),
    );
    expect(related).toEqual(['/guida/punto-medio', '/guida/regolarita', '/guida/ritmo-circadiano']);
    expect(root.textContent).toContain('RingLife non è un dispositivo medico');
  });

  describe('in English', () => {
    afterEach(() => setLanguage('it'));

    it('writes the chrome of the guide in English', async () => {
      setLanguage('en');
      const root = await render();
      expect(root.querySelector('ion-title')?.textContent).toBe('Guide');
      expect(Array.from(root.querySelectorAll('h2')).map((h) => h.textContent?.trim())[0]).toBe('The indices');
      expect(root.querySelector('.disclaimer')?.textContent).toBe(
        'RingLife is not a medical device. Estimates and suggestions are not diagnoses.',
      );
    });

    it('writes the list and the pages of the guide in English', async () => {
      setLanguage('en');
      const list = await render();
      expect(list.querySelector('a[href="/guida/jet-lag-sociale"]')?.textContent).toContain('Social jet lag');
      expect(list.querySelectorAll('.topic-link')).toHaveLength(Object.keys(GUIDE).length);
      TestBed.resetTestingModule();
      const root = await render('jet-lag-sociale');
      expect(root.querySelector('h1')?.textContent).toBe('Social jet lag');
      expect(root.querySelector('.lead')?.textContent).toContain('weekend');
      expect(root.textContent).toContain('How RingLife calculates it');
      expect(Array.from(root.querySelectorAll('.topic-link .topic-title')).map((a) => a.textContent)).toEqual([
        'Sleep midpoint',
        'Sleep regularity',
        'Circadian rhythm',
      ]);
    });

    it('redraws the open page when the language changes', async () => {
      await TestBed.configureTestingModule({
        imports: [GuidaPage],
        providers: [provideRouter([])],
      }).compileComponents();
      const fixture = TestBed.createComponent(GuidaPage);
      fixture.componentRef.setInput('topic', 'recupero');
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('h1')?.textContent).toBe('Recupero');
      setLanguage('en');
      fixture.detectChanges();
      expect(root.querySelector('h1')?.textContent).toBe('Recovery');
    });

    it('says in English when a page does not exist', async () => {
      setLanguage('en');
      const root = await render('nessuna');
      expect(root.querySelector('h1')?.textContent).toBe('Page not found');
    });
  });

  it('says when a page does not exist', async () => {
    const root = await render('nessuna');
    expect(root.querySelector('h1')?.textContent).toBe('Pagina non trovata');
    expect(root.querySelector('a[href="/guida"]')).not.toBeNull();
  });
});

describe('InfoLinkComponent', () => {
  it('links to the guide page and names it for screen readers', async () => {
    await TestBed.configureTestingModule({
      imports: [InfoLinkComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(InfoLinkComponent);
    fixture.componentRef.setInput('topic', 'hrv');
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/guida/hrv');
    expect(link.getAttribute('aria-label')).toBe('Guida: Variabilità del battito (HRV)');
  });

  it('names the guide page in English for screen readers', async () => {
    setLanguage('en');
    try {
      await TestBed.configureTestingModule({
        imports: [InfoLinkComponent],
        providers: [provideRouter([])],
      }).compileComponents();
      const fixture = TestBed.createComponent(InfoLinkComponent);
      fixture.componentRef.setInput('topic', 'hrv');
      fixture.detectChanges();
      const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
      expect(link.getAttribute('aria-label')).toBe('Guide: Heart rate variability (HRV)');
    } finally {
      setLanguage('it');
    }
  });
});
