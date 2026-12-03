import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { GUIDE_GROUPS, GuideGroupId, guideGroup, guideTopic } from './guide';
import { t } from '../i18n/i18n';

/**
 * La Guida (docs/adr/0040). Senza argomento (`/guida`) è l'elenco di tutte le pagine, per gruppo; con un argomento
 * (`/guida/<id>`) è la pagina che lo spiega, con i rimandi alle pagine vicine. Si apre dai pulsanti «i» e da
 * Impostazioni. L'id arriva dall'indirizzo come input del componente.
 */
@Component({
  selector: 'app-guida',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, RouterLink],
  styleUrl: './guida.page.scss',
  template: `
    <ion-header [translucent]="false">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            [defaultHref]="topic() ? '/guida' : '/tabs/oggi'"
            text=""
            [attr.aria-label]="topic() ? t('guida.back') : t('guida.backToToday')"
          ></ion-back-button>
        </ion-buttons>
        <ion-title>{{ t('guida.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main class="page">
        @if (topic(); as id) {
          @if (page(); as p) {
            <h1>{{ p.title }}</h1>
            <p class="lead">{{ p.lead }}</p>
            @for (section of p.sections; track $index) {
              <section>
                @if (section.heading) {
                  <h2>{{ section.heading }}</h2>
                }
                @for (paragraph of section.paragraphs; track $index) {
                  <p>{{ paragraph }}</p>
                }
              </section>
            }
            @if (related().length > 0) {
              <section aria-labelledby="vedi-anche">
                <h2 id="vedi-anche" class="group-title">{{ t('guida.seeAlso') }}</h2>
                <ul class="topics">
                  @for (item of related(); track item.id) {
                    <li>
                      <a class="topic-link" [routerLink]="['/guida', item.id]">
                        <span class="topic-text">
                          <span class="topic-title">{{ item.title }}</span>
                        </span>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M9 6l6 6-6 6"></path>
                        </svg>
                      </a>
                    </li>
                  }
                </ul>
              </section>
            }
            <a class="all" routerLink="/guida">{{ t('guida.all') }}</a>
          } @else {
            <h1>{{ t('guida.notFound.title') }}</h1>
            <p>{{ t('guida.notFound.text') }}</p>
            <a class="all" routerLink="/guida">{{ t('guida.all') }}</a>
          }
        } @else {
          <p class="intro">{{ t('guida.intro') }}</p>
          @for (group of groups(); track group.id) {
            <section [attr.aria-labelledby]="'gruppo-' + group.id">
              <h2 class="group-title" [id]="'gruppo-' + group.id">{{ groupTitle(group.id) }}</h2>
              <ul class="topics">
                @for (item of group.topics; track item.id) {
                  <li>
                    <a class="topic-link" [routerLink]="['/guida', item.id]">
                      <span class="topic-text">
                        <span class="topic-title">{{ item.title }}</span>
                        <span class="topic-lead">{{ item.lead }}</span>
                      </span>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 6l6 6-6 6"></path>
                      </svg>
                    </a>
                  </li>
                }
              </ul>
            </section>
          }
        }
        <p class="disclaimer">{{ t('guida.disclaimer') }}</p>
      </main>
    </ion-content>
  `,
})
export class GuidaPage {
  /** L'argomento, dall'indirizzo `/guida/<id>`. Senza, si vede l'elenco. */
  readonly topic = input<string | undefined>(undefined);
  protected readonly t = t;

  protected readonly page = computed(() => {
    const id = this.topic();
    return id ? guideTopic(id) : null;
  });

  protected readonly related = computed(() =>
    (this.page()?.related ?? [])
      .map((id) => guideTopic(id))
      .filter((item): item is NonNullable<typeof item> => item !== null),
  );

  /** The groups with their pages in the current language: a `computed`, so a language change redraws the list. */
  protected readonly groups = computed(() =>
    GUIDE_GROUPS.map((group) => ({
      ...group,
      topics: guideGroup(group.id),
    })),
  );

  /** The group heading in the current language (docs/adr/0054). */
  protected groupTitle(id: GuideGroupId): string {
    return t(`guida.group.${id}`);
  }
}
