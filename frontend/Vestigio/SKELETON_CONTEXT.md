# Contexto do projeto Vestígio para criação de skeletons

Use este material para projetar estados de carregamento (skeleton screens) personalizados para o Vestígio. Preserve o estilo visual existente: leve, acolhedor, minimalista, com tons claros, espaços generosos e animações suaves. Evite skeletons chamativos ou com excesso de blocos. Sugira implementação compatível com Angular/Ionic usando módulos (NgModules), sem migrar componentes para standalone.

## Versões e arquitetura
- Angular: 22.2.3.
- Ionic Angular: 9.0.0.
- RxJS: 7.8.x.
- Os componentes usam NgModules; `standalone: false`. A aplicação tem módulos lazy-loaded.
- O código usa Observables com `subscribe` manual na maioria das telas analisadas. Não encontrei uso de `async` pipe nelas.
- Lista de diários e editor não possuem atualmente flags `loading` explícitas; o carregamento fica visualmente sem indicação. A tela de configurações usa `loadingConfig` e `configLoadError`. A listagem tem `savingDiary` apenas durante criação/edição.
- Para os skeletons, proponha flags e locais de exibição, mas não altere a lógica de negócio nem as chamadas API sem necessidade.

## Telas incluídas
1. Listagem de diários e páginas: o componente visual recebe os dados por `@Input` e emite ações; o componente pai carrega e altera os dados.
2. Editor de página: editor rico Tiptap, barra de ferramentas, marcações de hábitos e salvamento com debounce.
3. Configurações: formulário de perfil, avatar, preferências de leitura e estados existentes de carregamento/erro.

## Paleta e tema
- Fundo principal: `#f4f1ec` (creme quente).
- Superfície/papel: `#fffefa`.
- Verde principal: `#8FAF92`; verdes de apoio incluem `#718d75`, `#78917a`, `#e8efe5` e `#edf2eb`.
- Tons de texto: `#303832`, `#55564f`, `#777d76`; detalhes terrosos como `#c2897c` e `#b7836b`.
- `src/theme/variables.scss` ainda contém apenas os comentários padrão do Ionic, sem variáveis customizadas. As cores existentes estão declaradas diretamente nos SCSS das telas e em `src/global.scss`; este último está anexado abaixo.

## Pedido de implementação
Crie estados skeleton específicos para essas telas, respeitando a geometria real dos cards, do papel/editor e dos painéis de configuração. Considere acessibilidade (`aria-busy`, status apropriado), redução de movimento e responsividade. Mostre claramente quais flags devem ser adicionadas e onde, sem substituir conteúdo por um spinner genérico. Inclua os arquivos completos sugeridos e explique brevemente como ligar cada skeleton ao estado de carregamento.

## Listagem — componente da página de diários
Arquivo: `src/app/diario/diarios/diarios.page.ts`

```typescript
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { addIcons } from 'ionicons';
import { addOutline, arrowBackOutline, bookOutline, createOutline } from 'ionicons/icons';
import { Diary, DiaryPageCard } from '../diario.models';

@Component({
  selector: 'app-diarios-list',
  templateUrl: './diarios.page.html',
  styleUrls: ['./diarios.page.scss'],
  standalone: false,
})
export class DiariosPage {
  @Input() mode: 'diaries' | 'pages' = 'diaries';
  @Input() diaries: Diary[] = [];
  @Input() pages: DiaryPageCard[] = [];
  @Input() selectedDiary: Diary | null = null;
  @Input() currentStreak = 0;

  @Output() diarySelected = new EventEmitter<Diary>();
  @Output() addDiary = new EventEmitter<void>();
  @Output() editDiary = new EventEmitter<Diary>();
  @Output() pageSelected = new EventEmitter<DiaryPageCard>();
  @Output() addPage = new EventEmitter<void>();
  @Output() backToDiaries = new EventEmitter<void>();

  constructor() {
    addIcons({ addOutline, arrowBackOutline, bookOutline, createOutline });
  }
}
```

## Listagem — template de diários e páginas
Arquivo: `src/app/diario/diarios/diarios.page.html`

```html
<ng-container *ngIf="mode === 'diaries'; else pagesView">
  <section class="diarios-view" aria-label="Seus diários">
    <header class="diary-intro">
      <div class="intro-copy">
        <span class="eyebrow"><ion-icon name="book-outline"></ion-icon> SEU ESPAÇO DE ESCRITA</span>
        <h1>Seus diários, suas histórias.</h1>
        <p>Cada diário guarda um mundo. Escolha por onde quer continuar.</p>
      </div>
      <div class="journal-count" aria-label="Quantidade de diários">
        <span>{{ diaries.length }}</span>
        <small>{{ diaries.length === 1 ? 'diário' : 'diários' }}</small>
      </div>
    </header>

    <section class="diary-grid" aria-label="Lista de diários">
      <article class="diary-card" *ngFor="let diary of diaries"
               [style.--diary-accent]="diary.color || '#8FAF92'">
        <button class="diary-card-main" type="button" (click)="diarySelected.emit(diary)"
                [attr.aria-label]="'Abrir o diário ' + diary.title">
          <span class="diary-card-top">
            <span class="diary-icon"><ion-icon [name]="diary.icon || 'book-outline'"></ion-icon></span>
            <span class="diary-card-count">{{ diary.pages_count || 0 }} {{ diary.pages_count === 1 ? 'página' : 'páginas' }}</span>
          </span>
          <strong>{{ diary.title }}</strong>
          <span class="diary-description">{{ diary.description || 'Um espaço para guardar seus momentos.' }}</span>
          <span class="diary-card-open">Abrir diário <span aria-hidden="true">↗</span></span>
        </button>
        <button class="diary-edit-button" type="button" (click)="$event.stopPropagation(); editDiary.emit(diary)"
                [attr.aria-label]="'Editar ou excluir ' + diary.title" title="Editar diário">
          <ion-icon name="create-outline"></ion-icon>
        </button>
      </article>

      <button class="add-diary-card" type="button" (click)="addDiary.emit()">
        <span class="add-mark"><ion-icon name="add-outline"></ion-icon></span>
        <span class="add-copy">
          <strong>Criar um diário</strong>
          <small>Comece uma nova coleção de páginas.</small>
        </span>
      </button>
    </section>
  </section>
</ng-container>

<ng-template #pagesView>
  <section class="diarios-view pages-view" aria-label="Páginas do diário selecionado">
    <header class="diary-intro pages-intro">
      <div class="intro-copy">
        <button class="diary-back-button" type="button" (click)="backToDiaries.emit()">
          <ion-icon name="arrow-back-outline"></ion-icon>
          <span>Todos os diários</span>
        </button>
        <span class="eyebrow"><ion-icon name="book-outline"></ion-icon> DIÁRIO</span>
        <h1>{{ selectedDiary?.title || 'Seu diário' }}</h1>
        <p>{{ selectedDiary?.description || 'Uma coleção de momentos, página após página.' }}</p>
      </div>
      <div class="journal-count" aria-label="Quantidade de páginas">
        <span>{{ pages.length }}</span>
        <small>{{ pages.length === 1 ? 'página' : 'páginas' }}</small>
        <span class="streak-summary" *ngIf="currentStreak > 1" aria-label="Sequência recente de escrita">
          <span aria-hidden="true">✦</span> {{ currentStreak }} dias seguidos
        </span>
      </div>
    </header>

    <section class="roadmap-section" aria-label="Páginas da mais antiga à mais recente">
      <div class="roadmap-track">
        <article class="roadmap-node" *ngFor="let page of pages"
                 [class.streak-page]="page.isInStreak">
          <svg *ngIf="page.hasConsecutiveNextPage" class="streak-bridge" viewBox="0 0 54 100"
               preserveAspectRatio="none" aria-hidden="true">
            <path class="streak-bridge-glow" d="M27 0 C4 22, 49 34, 27 51 S5 78, 27 100"></path>
            <path class="streak-bridge-line" d="M27 0 C4 22, 49 34, 27 51 S5 78, 27 100"></path>
          </svg>
          <span class="path-dot" aria-hidden="true"></span>
          <button class="page-card" type="button" (click)="pageSelected.emit(page)"
                  [attr.aria-label]="'Abrir a página ' + page.pageNumber + ': ' + (page.page.title || 'Sem título')">
            <span class="page-card-top">
              <span class="page-card-number">FOLHA {{ page.pageNumber | number:'2.0-0' }}</span>
              <span class="page-card-date">
                <span class="page-streak-mark" *ngIf="page.isInStreak"
                      title="Você escreveu em dias seguidos" aria-label="Parte de uma sequência de dias">✦</span>
                <time *ngIf="page.dateLabel">{{ page.dateLabel }}</time>
              </span>
            </span>
            <strong>{{ page.page.title || 'Página sem título' }}</strong>
            <span class="page-card-excerpt">{{ page.excerpt || 'Esta página ainda está em branco.' }}</span>
            <span class="page-card-open">Ler página <span aria-hidden="true">↗</span></span>
            <span class="page-fold" aria-hidden="true"></span>
          </button>
        </article>

        <article class="roadmap-node add-node">
          <span class="path-dot add-dot" aria-hidden="true"><ion-icon name="add-outline"></ion-icon></span>
          <button class="add-page" type="button" (click)="addPage.emit()">
            <span class="add-mark"><ion-icon name="add-outline"></ion-icon></span>
            <span class="add-copy">
              <strong>Escrever uma nova página</strong>
              <small>Continue este diário no seu tempo.</small>
            </span>
          </button>
        </article>
      </div>
    </section>

    <footer class="roadmap-note">
      <span class="note-sparkle">✳</span>
      <span>Um diário inteiro, feito de momentos seus.</span>
    </footer>
  </section>
</ng-template>
```

## Listagem — estilos de diários e páginas
Arquivo: `src/app/diario/diarios/diarios.page.scss`

```scss
.diarios-view {
  width: 100%;
  color: #232832;
}

.diary-grid {
  display: grid;
  width: min(900px, 100%);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin: 0 auto;
}

.diary-card,
.add-diary-card {
  display: flex;
  min-height: 205px;
  flex-direction: column;
  align-items: stretch;
  padding: 21px 23px 19px;
  text-align: left;
  border-radius: 17px;
  cursor: pointer;
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}

.diary-card {
  position: relative;
  overflow: hidden;
  min-width: 0;
  padding: 0;
  color: #38423b;
  background: rgba(255, 254, 250, 0.91);
  border: 1px solid rgba(87, 105, 90, 0.12);
  border-top: 3px solid var(--diary-accent, #8faf92);
  box-shadow: 0 8px 22px rgba(54, 68, 56, 0.06), 0 2px 5px rgba(54, 68, 56, 0.025);
}

.diary-card-main {
  position: relative;
  z-index: 1;
  display: flex;
  width: 100%;
  min-height: inherit;
  flex: 1;
  flex-direction: column;
  align-items: stretch;
  padding: 21px 23px 19px;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.diary-edit-button {
  position: absolute;
  z-index: 2;
  top: 13px;
  right: 13px;
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  color: #66796a;
  background: rgba(255, 254, 250, 0.96);
  border: 1px solid rgba(87, 105, 90, 0.13);
  border-radius: 11px;
  box-shadow: 0 3px 9px rgba(54, 68, 56, 0.08);
  cursor: pointer;
  opacity: 0;
  transform: translateY(-3px);
  transition: opacity 160ms ease, transform 160ms ease, background 160ms ease;
}

.diary-card:hover .diary-edit-button,
.diary-card:focus-within .diary-edit-button {
  opacity: 1;
  transform: translateY(0);
}

.diary-edit-button:hover {
  color: #435b48;
  background: #edf2eb;
}

.diary-edit-button ion-icon {
  font-size: 17px;
}

.diary-card::after {
  position: absolute;
  top: -37px;
  right: -35px;
  width: 112px;
  height: 112px;
  background: var(--diary-accent, #8faf92);
  border-radius: 50%;
  content: '';
  opacity: 0.07;
  pointer-events: none;
}

.diary-card:hover {
  border-color: rgba(111, 137, 119, 0.3);
  box-shadow: 0 14px 30px rgba(54, 68, 56, 0.1), 0 3px 7px rgba(54, 68, 56, 0.04);
  transform: translateY(-3px);
}

.diary-card-main:focus-visible,
.diary-edit-button:focus-visible,
.add-diary-card:focus-visible,
.diary-back-button:focus-visible {
  outline: 3px solid rgba(112, 146, 119, 0.42);
  outline-offset: 4px;
}

.diary-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 23px;
}

.diary-icon {
  display: grid;
  width: 43px;
  height: 43px;
  place-items: center;
  color: var(--diary-accent, #78937b);
  font-size: 22px;
  background: #edf2eb;
  border: 1px solid rgba(111, 137, 119, 0.12);
  border-radius: 14px;
}

.diary-card-count {
  color: #8b918b;
  font-size: 10px;
  font-weight: 650;
}

.diary-card-main > strong {
  overflow: hidden;
  color: #353e38;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 21px;
  font-weight: 550;
  letter-spacing: -0.025em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.diary-description {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 7px;
  color: #7c837d;
  font-size: 11px;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.diary-card-open {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  align-self: flex-end;
  margin-top: auto;
  padding-top: 14px;
  color: var(--diary-accent, #6f8977);
  font-size: 10px;
  font-weight: 750;
  opacity: 0;
  transform: translateY(3px);
  transition: opacity 150ms ease, transform 150ms ease;
}

.diary-card:hover .diary-card-open,
.diary-card-main:focus-visible .diary-card-open {
  opacity: 1;
  transform: translateY(0);
}

.add-diary-card {
  min-height: 205px;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #4e6253;
  text-align: center;
  background: rgba(237, 242, 235, 0.5);
  border: 1px dashed #b7c9b8;
}

.add-diary-card:hover {
  background: #edf2eb;
  border-color: #8da791;
  box-shadow: 0 10px 22px rgba(54, 68, 56, 0.055);
  transform: translateY(-2px);
}

.add-diary-card .add-mark {
  width: 44px;
  height: 44px;
  flex-basis: 44px;
  color: #617d68;
  background: #dfe9dd;
  border-radius: 15px;
}

.add-diary-card .add-copy {
  align-items: center;
}

.add-diary-card .add-copy strong {
  font-size: 13px;
}

.add-diary-card .add-copy small {
  color: #7d8c7f;
  font-size: 10px;
}

.pages-intro .intro-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.diary-back-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 20px;
  padding: 8px 10px;
  color: #6f7e72;
  font-size: 11px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(111, 137, 119, 0.12);
  border-radius: 10px;
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;
}

.diary-back-button:hover {
  color: #4d6854;
  background: rgba(255, 255, 255, 0.88);
}

.diary-back-button ion-icon {
  font-size: 15px;
}

.diary-intro {
  display: flex;
  width: min(900px, 100%);
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin: 0 auto 36px;
}

.intro-copy {
  max-width: 620px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #9a7564;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.15em;
}

.eyebrow ion-icon {
  font-size: 15px;
}

.intro-copy h1 {
  margin: 13px 0 10px;
  color: #252a33;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(30px, 4vw, 43px);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1.12;
}

.intro-copy p {
  margin: 0;
  color: #737a83;
  font-size: 14px;
  line-height: 1.7;
}

.journal-count {
  display: flex;
  min-width: 84px;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  margin-bottom: 4px;
  padding: 11px 16px 10px;
  color: #647a6c;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(111, 137, 119, 0.16);
  border-radius: 18px;
  box-shadow: 0 5px 18px rgba(57, 70, 59, 0.045);
}

.journal-count > span:first-child {
  color: #536d5c;
  font-size: 19px;
  font-weight: 650;
}

.journal-count small {
  color: #89817e;
  font-size: 10px;
}

.journal-count .streak-summary {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 5px;
  color: #6e8b72;
  font-size: 9px;
  font-weight: 750;
  white-space: nowrap;
}

.journal-count .streak-summary span {
  color: #9aab75;
  font-size: 10px;
}

.roadmap-section {
  width: min(760px, 100%);
  margin: 0 auto;
}

.roadmap-track {
  position: relative;
  padding: 4px 8px 18px 49px;
}

.roadmap-track::before {
  position: absolute;
  top: 12px;
  bottom: 32px;
  left: 17px;
  width: 2px;
  background: repeating-linear-gradient(to bottom, #cbd7cc 0 4px, transparent 4px 10px);
  content: '';
}

.roadmap-node {
  position: relative;
  display: flex;
  width: 100%;
  align-items: stretch;
  margin: 0 0 19px;
  padding: 0;
}

.path-dot {
  position: absolute;
  z-index: 2;
  top: 27px;
  left: -40px;
  display: grid;
  width: 12px;
  height: 12px;
  place-items: center;
  background: #f4f1ec;
  border: 2px solid #94ab98;
  border-radius: 50%;
  box-shadow: 0 0 0 5px #f4f1ec;
}

.roadmap-node.streak-page .path-dot {
  background: #dcebdd;
  border-color: #83a789;
  box-shadow: 0 0 0 5px #f4f1ec, 0 0 13px rgba(126, 164, 131, 0.28);
}

.streak-bridge {
  position: absolute;
  z-index: 0;
  top: 27px;
  left: -61px;
  width: 54px;
  height: calc(100% + 19px);
  overflow: visible;
  pointer-events: none;
}

.streak-bridge-glow,
.streak-bridge-line {
  fill: none;
  stroke-linecap: round;
}

.streak-bridge-glow {
  stroke: #a9c5a7;
  stroke-width: 10px;
  opacity: 0.2;
  filter: blur(3px);
}

.streak-bridge-line {
  stroke: #8eae91;
  stroke-width: 1.5px;
  stroke-dasharray: 1 6;
  opacity: 0.68;
}

.page-card {
  position: relative;
  z-index: 1;
  isolation: isolate;
  display: flex;
  width: 100%;
  min-height: 166px;
  flex-direction: column;
  align-items: stretch;
  overflow: visible;
  padding: 20px 30px 17px 58px;
  color: #353c39;
  text-align: left;
  background:
    linear-gradient(90deg, transparent 43px, rgba(194, 137, 124, 0.22) 43px 44px, transparent 44px),
    #fffefa;
  border: 1px solid rgba(87, 105, 90, 0.12);
  border-radius: 5px 13px 12px 5px;
  box-shadow: 0 9px 23px rgba(54, 68, 56, 0.075), 0 2px 5px rgba(54, 68, 56, 0.035);
  cursor: pointer;
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}

.page-card::before {
  position: absolute;
  z-index: -1;
  inset: 4px -5px -5px 5px;
  background: #e8e4d9;
  border: 1px solid rgba(87, 105, 90, 0.1);
  border-radius: 5px 12px 11px 5px;
  content: '';
  transform: rotate(0.35deg);
  transition: transform 180ms ease;
}

.page-card:hover {
  border-color: rgba(111, 137, 119, 0.27);
  box-shadow: 0 15px 30px rgba(54, 68, 56, 0.11), 0 3px 7px rgba(54, 68, 56, 0.045);
  transform: translateY(-2px);
}

.page-card:hover::before {
  transform: rotate(0.9deg) translateY(2px);
}

.page-card:active {
  transform: translateY(0) scale(0.995);
}

.page-card:focus-visible,
.add-page:focus-visible {
  outline: 3px solid rgba(112, 146, 119, 0.42);
  outline-offset: 4px;
}

.roadmap-node.streak-page .page-card {
  background:
    radial-gradient(ellipse at 3% 8%, rgba(196, 220, 196, 0.23), transparent 43%),
    linear-gradient(90deg, transparent 43px, rgba(194, 137, 124, 0.19) 43px 44px, transparent 44px),
    #fffefa;
}

.page-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.page-card-number {
  color: #718777;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.15em;
}

.roadmap-node:nth-child(4n + 2) .page-card-number { color: #b27d68; }
.roadmap-node:nth-child(4n + 3) .page-card-number { color: #887d9b; }
.roadmap-node:nth-child(4n + 4) .page-card-number { color: #a58a56; }

.page-card-date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.page-card-date time {
  color: #aaa39a;
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.07em;
}

.page-streak-mark {
  display: grid;
  width: 17px;
  height: 17px;
  place-items: center;
  color: #779479;
  font-size: 10px;
  background: #e9f0e6;
  border: 1px solid rgba(129, 162, 132, 0.17);
  border-radius: 50%;
}

.page-card > strong {
  max-width: 100%;
  overflow: hidden;
  color: #343b37;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(18px, 2.5vw, 22px);
  font-weight: 550;
  letter-spacing: -0.025em;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-card-excerpt {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 7px;
  color: #777d76;
  font-size: 11px;
  line-height: 1.65;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.page-card-open {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  align-self: flex-end;
  margin-top: auto;
  padding-top: 12px;
  color: #6f8977;
  font-size: 10px;
  font-weight: 750;
  opacity: 0;
  transform: translateY(3px);
  transition: opacity 150ms ease, transform 150ms ease;
}

.page-card:hover .page-card-open,
.page-card:focus-visible .page-card-open {
  opacity: 1;
  transform: translateY(0);
}

.page-fold {
  position: absolute;
  top: 0;
  right: 0;
  width: 20px;
  height: 20px;
  background: linear-gradient(225deg, #eee9dd 0 49%, #ded9cd 50% 52%, transparent 53%);
  border-top-right-radius: 11px;
}

.add-node {
  margin-top: 9px;
}

.add-dot {
  top: 22px;
  left: -46px;
  width: 26px;
  height: 26px;
  color: #68816f;
  font-size: 16px;
  background: #edf2eb;
  border: 1px solid #c5d3c5;
  box-shadow: 0 0 0 4px #f4f1ec;
}

.add-page {
  display: flex;
  width: 100%;
  min-height: 78px;
  align-items: center;
  gap: 14px;
  padding: 15px 19px;
  color: #4e6253;
  text-align: left;
  background: rgba(237, 242, 235, 0.68);
  border: 1px dashed #b7c9b8;
  border-radius: 14px;
  cursor: pointer;
  transition: background 160ms ease, border-color 160ms ease, transform 160ms ease;
}

.add-page:hover {
  background: #edf2eb;
  border-color: #8da791;
  transform: translateY(-2px);
}

.add-mark {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  color: #617d68;
  font-size: 20px;
  background: #dfe9dd;
  border-radius: 13px;
}

.add-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.add-copy strong {
  font-size: 12px;
  font-weight: 650;
}

.add-copy small {
  color: #7d8c7f;
  font-size: 10px;
}

.roadmap-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 24px auto 0;
  color: #93877f;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 12px;
  font-style: italic;
}

.note-sparkle {
  color: #bd927b;
  font-size: 15px;
}

@media (max-width: 680px) {
  .diary-intro {
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 30px;
  }

  .journal-count {
    min-width: 63px;
    padding: 9px 10px;
  }

  .diary-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 13px;
  }

  .diary-card,
  .add-diary-card {
    min-height: 182px;
    padding: 18px 19px 16px;
  }

  .diary-card {
    padding: 0;
  }

  .diary-card-main {
    min-height: 182px;
    padding: 18px 19px 16px;
  }

  .diary-card-open {
    opacity: 1;
    transform: none;
  }

  .diary-edit-button {
    width: 34px;
    height: 34px;
    min-height: 0;
    padding: 0;
    opacity: 1;
    transform: none;
  }

  .pages-intro .diary-back-button {
    margin-bottom: 15px;
  }

  .roadmap-track {
    padding: 3px 0 18px 38px;
  }

  .roadmap-track::before {
    top: 11px;
    bottom: 31px;
    left: 12px;
  }

  .path-dot {
    top: 25px;
    left: -32px;
  }

  .add-dot {
    top: 24px;
    left: -43px;
  }

  .streak-bridge {
    left: -53px;
  }

  .page-card {
    min-height: 158px;
    padding: 18px 19px 16px 47px;
    background:
      linear-gradient(90deg, transparent 34px, rgba(194, 137, 124, 0.2) 34px 35px, transparent 35px),
      #fffefa;
  }

  .roadmap-node.streak-page .page-card {
    background:
      radial-gradient(ellipse at 3% 8%, rgba(196, 220, 196, 0.23), transparent 43%),
      linear-gradient(90deg, transparent 34px, rgba(194, 137, 124, 0.18) 34px 35px, transparent 35px),
      #fffefa;
  }

  .page-card-top {
    margin-bottom: 10px;
  }

  .page-card-date time {
    font-size: 8px;
  }

  .page-card-open {
    opacity: 1;
    transform: none;
  }

  .add-page {
    min-height: 74px;
    padding: 13px 15px;
  }

  .roadmap-note {
    justify-content: flex-start;
    margin-left: 38px;
    font-size: 11px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .diary-card,
  .diary-card-open,
  .add-diary-card,
  .diary-back-button,
  .page-card,
  .page-card::before,
  .page-card-open,
  .add-page {
    transition-duration: 0.01ms;
  }
}
```

## Listagem — componente pai e carregamento
Arquivo: `src/app/diario/diario.page.ts`

```typescript
import { ChangeDetectorRef, Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { HelpingService } from '../services/HelpingServices/helpingService';
import { DiarioService } from './diario.service';
import { Diary, DiaryInput } from './diario.models';

@Component({
  selector: 'app-diario',
  templateUrl: './diario.page.html',
  styleUrls: ['./diario.page.scss'],
  standalone: false,
})
export class DiarioPage {
  diaries: Diary[] = [];
  user: any;
  showDiaryDialog = false;
  editingDiary: Diary | null = null;
  pendingDiaryDelete: Diary | null = null;
  diaryTitle = '';
  diaryDescription = '';
  savingDiary = false;

  private readonly diaryColors = ['#8FAF92', '#B7836B', '#8C7D9C', '#B7985F'];

  constructor(
    private authService: AuthService,
    private diarioService: DiarioService,
    private helperService: HelpingService,
    private changeDetector: ChangeDetectorRef,
    private router: Router,
  ) {}

  ionViewWillEnter(): void {
    this.user = this.authService.getCurrentUser();
    if (this.user?.id) {
      this.listDiaries();
      return;
    }

    this.authService.me().subscribe({
      next: user => {
        this.user = user;
        this.listDiaries();
      },
      error: error => this.helperService.showToast(error.message),
    });
  }

  listDiaries(): void {
    this.diarioService.listDiaries().subscribe({
      next: diaries => {
        this.diaries = [...diaries].sort((first, second) =>
          new Date(second.created_at || 0).getTime() - new Date(first.created_at || 0).getTime(),
        );
        this.changeDetector.markForCheck();
      },
      error: error => {
        console.error(error);
        this.helperService.showToast(error.message);
      },
    });
  }

  async addDiary(): Promise<void> {
    this.editingDiary = null;
    this.diaryTitle = '';
    this.diaryDescription = '';
    this.showDiaryDialog = true;
  }

  async editDiary(diary: Diary): Promise<void> {
    this.editingDiary = diary;
    this.diaryTitle = diary.title;
    this.diaryDescription = diary.description ?? '';
    this.showDiaryDialog = true;
  }

  closeDiaryDialog(): void {
    this.showDiaryDialog = false;
    this.editingDiary = null;
  }

  saveDiary(): void {
    if (this.savingDiary) return;

    const title = this.diaryTitle.trim();
    if (!title) {
      this.helperService.showToast('Informe um nome para o diário.');
      return;
    }

    const diary = this.editingDiary;
    this.savingDiary = true;
    const input: DiaryInput = {
      title,
      description: this.diaryDescription.trim(),
      icon: diary?.icon || 'book-outline',
      color: diary?.color || this.diaryColors[this.diaries.length % this.diaryColors.length],
    };

    if (diary) {
      this.diarioService.updateDiary({ title: input.title, description: input.description }, diary.id).subscribe({
        next: updated => {
          this.savingDiary = false;
          this.diaries = this.diaries.map(item => item.id === updated.id ? { ...item, ...updated } : item);
          this.closeDiaryDialog();
          this.changeDetector.markForCheck();
        },
        error: error => {
          this.savingDiary = false;
          console.error(error);
          this.helperService.showToast(error.message);
        },
      });
      return;
    }

    this.diarioService.createDiary(input).subscribe({
      next: createdDiary => {
        this.savingDiary = false;
        this.diaries = [createdDiary, ...this.diaries];
        this.closeDiaryDialog();
        this.changeDetector.markForCheck();
        void this.router.navigate(['/diario', createdDiary.id]);
      },
      error: error => {
        this.savingDiary = false;
        console.error(error);
        this.helperService.showToast(error.message);
      },
    });
  }

  requestDiaryDelete(): void {
    this.pendingDiaryDelete = this.editingDiary;
    this.closeDiaryDialog();
  }

  cancelDiaryDelete(): void {
    this.pendingDiaryDelete = null;
  }

  confirmDeleteDiary(): void {
    const diary = this.pendingDiaryDelete;
    if (!diary) return;

    this.diarioService.deleteDiary(diary.id).subscribe({
      next: () => {
        this.diaries = this.diaries.filter(item => item.id !== diary.id);
        this.pendingDiaryDelete = null;
        this.changeDetector.markForCheck();
      },
      error: error => {
        console.error(error);
        this.helperService.showToast(error.message);
      },
    });
  }

  openDiary(diary: Diary): void {
    void this.router.navigate(['/diario', diary.id]);
  }
}
```

## Listagem — template do componente pai
Arquivo: `src/app/diario/diario.page.html`

```html
<ion-content class="diary-content" [fullscreen]="true">
  <main class="diary-page">
    <app-diarios-list
      mode="diaries"
      [diaries]="diaries"
      (diarySelected)="openDiary($event)"
      (addDiary)="addDiary()"
      (editDiary)="editDiary($event)">
    </app-diarios-list>
  </main>

  <div class="diary-dialog-backdrop" *ngIf="showDiaryDialog" (click)="$event.target === $event.currentTarget && closeDiaryDialog()">
    <section class="diary-dialog" role="dialog" aria-modal="true" aria-labelledby="diary-dialog-title">
      <button class="dialog-close" type="button" (click)="closeDiaryDialog()" aria-label="Fechar">×</button>
      <span class="dialog-eyebrow">SEU ESPAÇO DE ESCRITA</span>
      <h2 id="diary-dialog-title">{{ editingDiary ? 'Editar diário' : 'Criar um diário' }}</h2>
      <p class="dialog-description">{{ editingDiary ? 'Ajuste o nome e a descrição desta coleção.' : 'Dê um nome para sua nova coleção de páginas.' }}</p>

      <form class="diary-form" (ngSubmit)="saveDiary()">
        <label for="diary-title">Nome do diário</label>
        <input id="diary-title" name="diaryTitle" type="text" maxlength="255" required
               [(ngModel)]="diaryTitle" placeholder="Ex.: Pequenos momentos">

        <label for="diary-description">Descrição <span>opcional</span></label>
        <textarea id="diary-description" name="diaryDescription" maxlength="1000" rows="4"
                  [(ngModel)]="diaryDescription" placeholder="O que você quer guardar neste diário?"></textarea>

        <div class="diary-dialog-actions">
          <button *ngIf="editingDiary" class="dialog-delete" type="button" (click)="requestDiaryDelete()">Excluir diário</button>
          <span class="dialog-action-spacer" *ngIf="editingDiary"></span>
          <button class="dialog-cancel" type="button" (click)="closeDiaryDialog()">Cancelar</button>
          <button class="dialog-save" type="button" [disabled]="savingDiary" (click)="saveDiary()">
            {{ savingDiary ? 'Salvando…' : (editingDiary ? 'Salvar alterações' : 'Criar diário') }}
          </button>
        </div>
      </form>
    </section>
  </div>

  <div class="diary-dialog-backdrop" *ngIf="pendingDiaryDelete" (click)="$event.target === $event.currentTarget && cancelDiaryDelete()">
    <section class="diary-dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-diary-title">
      <span class="dialog-eyebrow danger-eyebrow">EXCLUSÃO PERMANENTE</span>
      <h2 id="delete-diary-title">Excluir este diário?</h2>
      <p class="dialog-description">“{{ pendingDiaryDelete.title }}” e todas as páginas dentro dele serão excluídos permanentemente. Esta ação não pode ser desfeita.</p>
      <div class="diary-dialog-actions">
        <button class="dialog-cancel" type="button" (click)="cancelDiaryDelete()">Manter diário</button>
        <button class="dialog-danger" type="button" (click)="confirmDeleteDiary()">Excluir diário e páginas</button>
      </div>
    </section>
  </div>
</ion-content>
```

## Listagem — estilos do componente pai
Arquivo: `src/app/diario/diario.page.scss`

```scss
ion-content.diary-content {
  --background: #f4f1ec;
  --padding-bottom: 35px;
}

.diary-page {
  min-height: 100%;
  box-sizing: border-box;
  padding: clamp(28px, 5vw, 58px) clamp(20px, 5vw, 64px) 35px;
  color: #232832;
  background:
    radial-gradient(ellipse at 86% 7%, rgba(224, 211, 197, 0.28), transparent 29%),
    #f4f1ec;
}

.writer-mode {
  padding-top: 20px;
}

.diary-dialog-backdrop {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 22px;
  background: rgba(40, 49, 42, 0.32);
  backdrop-filter: blur(7px);
  animation: dialog-backdrop-in 180ms ease-out both;
}

.diary-dialog {
  position: relative;
  width: min(470px, 100%);
  box-sizing: border-box;
  padding: clamp(26px, 6vw, 38px);
  color: #3e4840;
  background: #fffefa;
  border: 1px solid rgba(111, 137, 119, 0.16);
  border-radius: 23px;
  box-shadow: 0 28px 90px rgba(38, 49, 40, 0.2), 0 4px 16px rgba(38, 49, 40, 0.08);
  animation: dialog-card-in 220ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
}

.dialog-close {
  position: absolute;
  top: 16px;
  right: 17px;
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  color: #829084;
  font-size: 24px;
  line-height: 1;
  background: #f2f4ef;
  border: 0;
  border-radius: 11px;
  cursor: pointer;
  transition: color 150ms ease, background 150ms ease;
}

.dialog-close:hover {
  color: #4f6855;
  background: #e7eee4;
}

.dialog-eyebrow {
  display: block;
  margin-bottom: 10px;
  color: #899a89;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.16em;
}

.diary-dialog h2 {
  margin: 0;
  color: #354039;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(25px, 5vw, 30px);
  font-weight: 550;
  letter-spacing: -0.035em;
}

.dialog-description {
  margin: 9px 0 24px;
  color: #858a81;
  font-size: 12px;
  line-height: 1.65;
}

.diary-form {
  display: grid;
  gap: 9px;
}

.diary-form label {
  margin-top: 7px;
  color: #657166;
  font-size: 10px;
  font-weight: 700;
}

.diary-form label span {
  color: #a5a79f;
  font-size: 9px;
  font-weight: 450;
}

.diary-form input,
.diary-form textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 13px 14px;
  color: #414a42;
  font: inherit;
  font-size: 12px;
  line-height: 1.6;
  background: #fbfaf6;
  border: 1px solid #e7e9e1;
  border-radius: 12px;
  outline: none;
  transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
}

.diary-form textarea {
  min-height: 92px;
  resize: vertical;
}

.diary-form input::placeholder,
.diary-form textarea::placeholder {
  color: #b0b2a9;
}

.diary-form input:focus,
.diary-form textarea:focus {
  background: #fffefa;
  border-color: #9eb49e;
  box-shadow: 0 0 0 3px rgba(142, 175, 146, 0.16);
}

.diary-dialog-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 22px;
}

.dialog-action-spacer {
  flex: 1;
}

.diary-dialog-actions button {
  min-height: 40px;
  padding: 0 15px;
  font: inherit;
  font-size: 10px;
  font-weight: 700;
  border: 1px solid transparent;
  border-radius: 11px;
  cursor: pointer;
  transition: transform 150ms ease, background 150ms ease, box-shadow 150ms ease;
}

.diary-dialog-actions button:hover {
  transform: translateY(-1px);
}

.dialog-cancel {
  color: #6c786d;
  background: #f2f4ef;
  border-color: #e8ece5 !important;
}

.dialog-cancel:hover {
  background: #e9eee6;
}

.dialog-save {
  color: #fffefa;
  background: #718d75;
  box-shadow: 0 5px 12px rgba(91, 119, 96, 0.18);
}

.dialog-save:hover {
  background: #627e67;
}

.dialog-delete {
  color: #a66b64;
  background: transparent;
}

.dialog-delete:hover {
  color: #8b504a;
  background: #fbefed;
}

.danger-eyebrow {
  color: #ae7770;
}

.confirm-dialog .dialog-description {
  margin-bottom: 25px;
}

.confirm-dialog .diary-dialog-actions {
  justify-content: flex-end;
}

.dialog-danger {
  color: white;
  background: #a96860;
  box-shadow: 0 5px 12px rgba(169, 104, 96, 0.18);
}

.dialog-danger:hover {
  background: #94564f;
}

@keyframes dialog-backdrop-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes dialog-card-in {
  from { opacity: 0; transform: translateY(8px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 680px) {
  .diary-page {
    padding: 27px 20px 32px;
  }

  .writer-mode {
    padding: 15px 0 25px;
  }

  .diary-dialog-backdrop {
    padding: 14px;
  }

  .diary-dialog-actions button {
    flex: 1 1 auto;
  }

  .dialog-action-spacer {
    display: none;
  }
}
```

## Editor — componente de página
Arquivo: `src/app/diario/pagina/pagina.page.ts`

```typescript
import { ChangeDetectorRef, Component, HostListener, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Editor, Mark, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { addIcons } from 'ionicons';
import {
  addOutline,
  alarmOutline,
  arrowBackOutline,
  bonfireOutline,
  bookOutline,
  cafeOutline,
  chatbubbleEllipsesOutline,
  fitnessOutline,
  heartOutline,
  leafOutline,
  listOutline,
  moonOutline,
  musicalNotesOutline,
  pizzaOutline,
  sparklesOutline,
  sunnyOutline,
  trashOutline,
  walkOutline,
  waterOutline,
} from 'ionicons/icons';
import { Subject, debounceTime, finalize } from 'rxjs';
import { HelpingService } from '../../services/HelpingServices/helpingService';
import { UserConfigService } from '../../user-config/user-config.service';
import { DiaryPageEntry, DiaryTypography, HabitRegisterInput } from '../diario.models';
import { DiarioService } from '../diario.service';

interface HabitTypeOption {
  id: number;
  name: string;
  is_default?: boolean;
}

function validHabitColor(color: string): string {
  return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color) ? color : '#8FAF92';
}

function habitHighlightTints(color: string): { tint: string; alternate: string } {
  const normalized = validHabitColor(color).slice(1);
  const expanded = normalized.length === 3
    ? normalized.split('').map(character => character + character).join('')
    : normalized;
  const channels = [0, 2, 4].map(index => parseInt(expanded.slice(index, index + 2), 16));
  const blendWithWhite = (amount: number) => `#${channels
    .map(channel => Math.round(channel + (255 - channel) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
  return { tint: blendWithWhite(0.84), alternate: blendWithWhite(0.91) };
}

const HabitHighlight = Mark.create({
  name: 'habitHighlight',
  inclusive: true,
  addAttributes() {
    return {
      habitId: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-habit-id'),
        renderHTML: (attributes: Record<string, any>) => ({ 'data-habit-id': attributes['habitId'] }),
      },
      habitKey: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-habit-key'),
        renderHTML: (attributes: Record<string, any>) => ({ 'data-habit-key': attributes['habitKey'] }),
      },
      rawHabitId: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-habit-raw-id'),
        renderHTML: (attributes: Record<string, any>) => ({ 'data-habit-raw-id': attributes['rawHabitId'] }),
      },
      habitName: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-habit-name'),
        renderHTML: (attributes: Record<string, any>) => ({ 'data-habit-name': attributes['habitName'] }),
      },
      habitColor: {
        default: '#8FAF92',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-habit-color'),
        renderHTML: (attributes: Record<string, any>) => ({ 'data-habit-color': attributes['habitColor'] }),
      },
    };
  },
  parseHTML() {
    return [{
      tag: 'span[data-habit-mark]',
      contentElement: (node: HTMLElement) => node.querySelector('[data-habit-content]') ?? node,
    }];
  },
  renderHTML({ HTMLAttributes }) {
    const color = validHabitColor(HTMLAttributes['data-habit-color'] || '#8FAF92');
    const tints = habitHighlightTints(color);
    const name = HTMLAttributes['data-habit-name'] || 'Hábito';
    return ['span', mergeAttributes(HTMLAttributes, {
      class: 'habit-highlight',
      'data-habit-mark': '',
      style: `--habit-color:${color};--habit-tint:${tints.tint};--habit-tint-alternate:${tints.alternate}`,
    }),
    ['span', { 'data-habit-content': '', class: 'habit-highlight-content' }, 0],
    ['span', { 'data-habit-popover': '', contenteditable: 'false' },
      ['span', { 'data-habit-dot': '', 'aria-hidden': 'true' }],
      ['span', { 'data-habit-label': '', 'aria-hidden': 'true' }, name],
      ['button', {
        type: 'button',
        'data-habit-remove': '',
        'aria-label': `Remover marcação de ${name}`,
        title: 'Remover marcação',
      }, '×']]];
  },
});

@Component({
  selector: 'app-diario-pagina',
  templateUrl: './pagina.page.html',
  styleUrls: ['./pagina.page.scss'],
  standalone: false
})
export class PaginaPage implements OnDestroy {
  page: DiaryPageEntry = { id: 0, diary_id: 0, user_id: 0, title: '', content: '' };
  editor: Editor | null = null;
  pageNumber = 1;
  typography: DiaryTypography | null = null;
  readonly caption = 'PÁGINA DO DIÁRIO';
  formattedDate = '';
  canDelete = false;
  showDeleteConfirmation = false;

  private diaryId = 0;
  private pageId = 0;
  private readonly updateSubject = new Subject<DiaryPageEntry>();

  habitToggle: boolean = false;
  habit_list: { id?: number; name: string; icon: string; color: string; habit_type_id?: number | null }[] = [
    
  ];
  habitDialogOpen = false;
  habitTypes: HabitTypeOption[] = [];
  habitTypesLoading = false;
  habitDraft = { name: '', icon: 'sparkles-outline', color: '#8FAF92', habit_type_id: null as number | null };
  habitSelections: { habit_name: string; habit_color: string; text: string; habit_id: number | null; trigger_content: HabitRegisterInput['trigger_content'] }[] = [];
  activeTypingHabit: { key: string; name: string; color: string } | null = null;
  private selectedHabitKey: string | null = null;
  private habitSelectionSequence = 0;
  private activeHabitPopover: HTMLElement | null = null;
  private habitPopoverAnchorNode: Node | null = null;
  private habitPopoverAnchorOffset = -1;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private diarioService: DiarioService,
    private userConfigService: UserConfigService,
    private helperService: HelpingService,
    private changeDetector: ChangeDetectorRef,
  ) {
    addIcons({
      addOutline,
      alarmOutline,
      arrowBackOutline,
      bonfireOutline,
      bookOutline,
      cafeOutline,
      chatbubbleEllipsesOutline,
      fitnessOutline,
      heartOutline,
      leafOutline,
      listOutline,
      moonOutline,
      musicalNotesOutline,
      pizzaOutline,
      sparklesOutline,
      sunnyOutline,
      trashOutline,
      walkOutline,
      waterOutline,
    });
    this.updateSubject.pipe(debounceTime(1000)).subscribe(page => this.update(page));
  }

  ionViewWillEnter(): void {
    let user_id;
    this.diaryId = Number(this.route.snapshot.paramMap.get('diaryId'));
    this.pageId = Number(this.route.snapshot.paramMap.get('pageId'));
    if (!Number.isInteger(this.diaryId) || this.diaryId < 1 || !Number.isInteger(this.pageId) || this.pageId < 1) {
      this.backToPages();
      return;
    }

    this.diarioService.getPage(this.pageId).subscribe({
      next: page => {
        if (page.diary_id !== this.diaryId) {
          this.backToPages();
          return;
        }
        this.page = page;
        user_id = page.user_id;
        this.canDelete = true;
        this.formattedDate = page.created_at ? this.formatDate(page.created_at) : '';
        this.initializeEditor(page.content || '<p></p>');
        this.changeDetector.markForCheck();
        this.loadTypography(page.user_id);
        
        this.diarioService.listPages(this.diaryId).subscribe({
          next: pages => {
            const index = pages.findIndex(entry => entry.id === page.id);
            this.pageNumber = index >= 0 ? index + 1 : 1;
            this.changeDetector.markForCheck();
          },
          error: error => console.error('Não foi possível calcular o número da página.', error),
        });


        
      },
      error: error => {
        console.error(error);
        this.helperService.showToast(error.message);
        this.backToPages();
      },
    });

    this.diarioService.getHabits().subscribe(
      (response: any)=>{
        console.log(response);
        this.habit_list = response;
      },
      (error: any)=>{
        this.helperService.showToast(error.message)
      }
    );
  }

  ngOnDestroy(): void {
    this.updateSubject.complete();
    this.destroyEditor();
  }

  titleChanged(title: string): void {
    this.page.title = title;
    this.updateSubject.next(this.page);
  }

  returnToPages(): void {
    void this.router.navigate(['/diario', this.diaryId]);
  }

  deletePage(): void {
    if (!this.pageId) return;
    this.showDeleteConfirmation = true;
  }

  cancelDeletePage(): void {
    this.showDeleteConfirmation = false;
  }

  confirmDeletePage(): void {
    this.showDeleteConfirmation = false;

    this.diarioService.deletePage(this.pageId).subscribe({
      next: () => this.returnToPages(),
      error: error => {
        console.error(error);
        this.helperService.showToast(error.message);
      },
    });
  }

  toggleBold(): void { this.editor?.chain().focus().toggleBold().run(); }
  toggleItalic(): void { this.editor?.chain().focus().toggleItalic().run(); }
  toggleHeading(): void { this.editor?.chain().focus().toggleHeading({ level: 2 }).run(); }
  toggleBulletList(): void { this.editor?.chain().focus().toggleBulletList().run(); }
  toggleBlockquote(): void { this.editor?.chain().focus().toggleBlockquote().run(); }

  applyHabit(habit: { id?: number; name: string; icon: string; color: string }): void {
    if (!this.editor) return;
    const { from, to, empty } = this.editor.state.selection;
    const color = validHabitColor(habit.color);
    const activeId = this.habitMarkerId(habit);
    const attributes = {
      habitId: activeId,
      habitKey: activeId,
      rawHabitId: habit.id ?? null,
      habitName: habit.name,
      habitColor: color,
    };

    if (empty || from === to) {
      if (this.editor.isActive('habitHighlight', { habitKey: activeId })) {
        this.editor.chain().focus().unsetMark('habitHighlight').run();
        this.activeTypingHabit = null;
      } else {
        this.editor.chain().focus().setMark('habitHighlight', attributes).run();
        this.activeTypingHabit = { key: activeId, name: habit.name, color };
      }
      this.changeDetector.markForCheck();
      return;
    }

    this.activeTypingHabit = null;
    if (this.editor.isActive('habitHighlight', { habitKey: activeId })) {
      this.editor.chain().focus().unsetMark('habitHighlight').setTextSelection(to).run();
      this.changeDetector.markForCheck();
      return;
    }

    attributes.habitId = `selection-${Date.now()}-${++this.habitSelectionSequence}`;
    this.editor.chain().focus().setMark('habitHighlight', attributes).setTextSelection(to).run();
    this.refreshHabitSelections(this.editor);
    this.changeDetector.markForCheck();
  }

  isHabitActive(habit: { id?: number; name: string; color: string }): boolean {
    const key = this.habitMarkerId(habit);
    return this.activeTypingHabit?.key === key || this.selectedHabitKey === key;
  }

  private habitMarkerId(habit: { id?: number; name: string; color: string }): string {
    return `habit-${habit.id ?? `${habit.name}:${validHabitColor(habit.color)}`}`;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('[data-habit-popover]')) return;
    this.closeHabitPopover();
  }

  focusEditorAt(event: MouseEvent): void {
    if (!this.editor) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('.ProseMirror')) return;

    event.preventDefault();
    const position = this.editor.view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
    if (position === undefined) this.editor.commands.focus('end');
    else this.editor.commands.focus(position);
  }

  private initializeEditor(content: string): void {
    this.destroyEditor();
    this.editor = new Editor({
      extensions: [StarterKit, HabitHighlight],
      content,
      editorProps: {
        attributes: {
          class: 'diary-prosemirror',
          spellcheck: 'true',
          'aria-label': 'Conteúdo da página do diário',
        },
        handleKeyDown: (view, event) => {
          if (event.key !== 'Enter' || event.shiftKey) return false;
          const habitMark = view.state.schema.marks['habitHighlight'];
          if (!habitMark) return false;
          const currentMarks = view.state.storedMarks ?? view.state.selection.$from.marks();
          const hasActiveHabit = this.activeTypingHabit !== null
            || currentMarks.some(mark => mark.type === habitMark);
          if (!hasActiveHabit) return false;

          // Deixa o Enter padrão dividir o bloco e então remove o hábito apenas
          // das marcas ativas do cursor, sem alterar o texto já marcado.
          queueMicrotask(() => {
            if (view.isDestroyed) return;
            const currentHabitMark = view.state.schema.marks['habitHighlight'];
            if (!currentHabitMark) return;
            const marks = (view.state.storedMarks ?? view.state.selection.$from.marks())
              .filter(mark => mark.type !== currentHabitMark);
            view.dispatch(view.state.tr.setStoredMarks(marks));
            this.activeTypingHabit = null;
            this.selectedHabitKey = null;
            this.changeDetector.markForCheck();
          });
          return false;
        },
        handleDOMEvents: {
          mouseover: (view, event) => {
            const target = event.target;
            if (!(target instanceof HTMLElement)) return false;
            if (target.closest('[data-habit-popover]')) return false;
            this.positionHabitPopover(view.dom, event as MouseEvent, target);
            return false;
          },
          mousedown: (_view, event) => {
            const target = event.target;
            if (!(target instanceof HTMLElement) || !target.closest('[data-habit-popover]')) return false;
            event.preventDefault();
            return true;
          },
          click: (view, event) => {
            const target = event.target;
            if (!(target instanceof HTMLElement)) return false;
            const removeButton = target.closest<HTMLElement>('[data-habit-remove]');
            if (target.closest('[data-habit-popover]') && !removeButton) {
              event.preventDefault();
              return true;
            }
            const markElement = removeButton?.closest<HTMLElement>('[data-habit-mark]');
            const contentElement = markElement?.querySelector<HTMLElement>('[data-habit-content]');
            if (!removeButton || !markElement || !contentElement) return false;

            event.preventDefault();
            const markType = view.state.schema.marks['habitHighlight'];
            const id = markElement.getAttribute('data-habit-id');
            if (markType && id) {
              let transaction = view.state.tr;
              view.state.doc.descendants((node, position) => {
                if (!node.isText || !node.marks.some(mark => mark.type === markType && mark.attrs['habitId'] === id)) return;
                transaction = transaction.removeMark(position, position + node.nodeSize, markType);
              });
              if (transaction.docChanged) view.dispatch(transaction);
            }
            this.closeHabitPopover();
            return true;
          },
        },
      },
      onUpdate: ({ editor }) => {
        this.page.content = this.serializableEditorHtml(editor);
        this.refreshHabitSelections(editor);
        this.updateSubject.next(this.page);
        this.changeDetector.markForCheck();
      },
      onSelectionUpdate: ({ editor }) => {
        this.syncSelectedHabit(editor);
        this.changeDetector.markForCheck();
      },
      onBlur: () => {
        this.selectedHabitKey = null;
        this.changeDetector.markForCheck();
      },
    });
    this.refreshHabitSelections(this.editor);
  }

  private update(page: DiaryPageEntry): void {
    if (!page.id) return;
    this.diarioService.updatePage({ title: page.title, content: page.content }, page.id).subscribe({
      next: updatedPage => Object.assign(this.page, updatedPage),
      error: error => {
        console.error(error);
        this.helperService.showToast(error.message);
      },
    });

    const diaryId = page.diary_id || this.diaryId;
    if (!diaryId || !page.id) return;
    const registers: HabitRegisterInput[] = this.habitSelections
      .filter(selection => selection.habit_id && selection.trigger_content.occurrences.length)
      .map(selection => ({
        habit_id: selection.habit_id!,
        trigger_text: selection.text,
        trigger_content: selection.trigger_content,
        intensity: 3,
      }));

    this.diarioService.syncPageHabitRegisters(diaryId, page.id, registers).subscribe({
        next: () => {},
        error: error => {
        this.helperService.showToast(error.message);
        },
      });
  }

  private loadTypography(userId: number): void {
    this.typography = null;
    if (!userId) {
      this.changeDetector.markForCheck();
      return;
    }
    this.userConfigService.getByUser(userId).subscribe({
      next: (response: any) => {
        const config = response?.[0];
        if (!config) {
          this.typography = null;
          this.changeDetector.markForCheck();
          return;
        }
        const lineSpacing = Number(config.line_spacing);
        const letterSpacing = Number(config.letter_spacing);
        this.typography = Number.isFinite(lineSpacing) && Number.isFinite(letterSpacing)
          ? { lineSpacing, letterSpacing }
          : null;
        this.changeDetector.markForCheck();
      },
      error: error => console.error('Não foi possível carregar a tipografia do diário.', error),
    });
  }

  private formatDate(value: string): string {
    return new Date(value).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', year: 'numeric',
    }).replace('.', '').toUpperCase();
  }

  private backToPages(): void {
    if (this.diaryId > 0) void this.router.navigate(['/diario', this.diaryId]);
    else void this.router.navigate(['/diario']);
  }

  private destroyEditor(): void {
    this.editor?.destroy();
    this.editor = null;
  }

  private serializableEditorHtml(editor: Editor): string {
    const container = document.createElement('div');
    container.innerHTML = editor.getHTML();
    container.querySelectorAll('[data-habit-label], [data-habit-remove]').forEach(element => element.remove());
    container.querySelectorAll<HTMLElement>('[data-habit-content]').forEach(content => {
      const parent = content.parentNode;
      while (content.firstChild) parent?.insertBefore(content.firstChild, content);
      content.remove();
    });
    return container.innerHTML;
  }

  private refreshHabitSelections(editor: Editor): void {
    const selections = new Map<number, {
      habit_name: string;
      habit_color: string;
      habit_id: number;
      occurrences: { source_key: string; from: number; to: number }[];
    }>();

    editor.state.doc.descendants((node, position) => {
      const mark = node.marks.find(candidate => candidate.type.name === 'habitHighlight');
      if (!mark) return;
      const parsedRawId = Number(mark.attrs['rawHabitId']);
      if (!Number.isInteger(parsedRawId) || parsedRawId < 1) return;
      const habit_id = parsedRawId;
      const sourceKey = String(mark.attrs['habitId'] ?? `habit-at-${position}`);
      const current = selections.get(habit_id);
      if (!current) {
        selections.set(habit_id, {
          habit_name: String(mark.attrs['habitName'] ?? 'Hábito'),
          habit_color: validHabitColor(String(mark.attrs['habitColor'] ?? '#8FAF92')),
          habit_id,
          occurrences: [{ source_key: sourceKey, from: position, to: position + node.nodeSize }],
        });
        return;
      }
      const last = current.occurrences[current.occurrences.length - 1];
      if (last.source_key === sourceKey && last.to === position) last.to += node.nodeSize;
      else current.occurrences.push({ source_key: sourceKey, from: position, to: position + node.nodeSize });
    });

    this.habitSelections = [...selections.values()].map(selection => {
      const occurrences = selection.occurrences.map((occurrence, index) => ({
        order: index + 1,
        ...occurrence,
        text: editor.state.doc.textBetween(occurrence.from, occurrence.to, '\n').trim(),
        slice: editor.state.doc.slice(occurrence.from, occurrence.to).toJSON() as Record<string, unknown>,
      })).filter(occurrence => occurrence.text.length > 0);
      return {
        habit_id: selection.habit_id,
        habit_name: selection.habit_name,
        habit_color: selection.habit_color,
        text: occurrences.map(occurrence => occurrence.text).join('\n'),
        trigger_content: { version: 1 as const, occurrences },
      };
    }).filter(selection => selection.trigger_content.occurrences.length > 0);
  }

  private syncSelectedHabit(editor: Editor): void {
    const { from, to, empty } = editor.state.selection;
    const markType = editor.state.schema.marks['habitHighlight'];
    if (!markType) {
      this.selectedHabitKey = null;
      return;
    }

    const keys = new Set<string>();
    if (empty) {
      const marks = editor.state.storedMarks ?? editor.state.selection.$from.marks();
      const mark = marks.find(candidate => candidate.type === markType);
      if (mark?.attrs['habitKey']) keys.add(String(mark.attrs['habitKey']));
    } else {
      editor.state.doc.nodesBetween(from, to, node => {
        const mark = node.marks.find(candidate => candidate.type === markType);
        if (mark?.attrs['habitKey']) keys.add(String(mark.attrs['habitKey']));
      });
    }

    this.selectedHabitKey = keys.size === 1 ? [...keys][0] : null;
  }

  private positionHabitPopover(editorElement: HTMLElement, event: MouseEvent, target: HTMLElement): void {
    const range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    const textNode = range?.startContainer;
    const markElement = (textNode?.parentElement?.closest<HTMLElement>('[data-habit-mark]'))
      ?? target.closest<HTMLElement>('[data-habit-mark]');
    if (!markElement || !editorElement.contains(markElement)) return;

    const anchorOffset = range?.startOffset ?? -1;
    if (this.activeHabitPopover === markElement
      && this.habitPopoverAnchorNode === textNode
      && this.habitPopoverAnchorOffset === anchorOffset) return;

    if (this.activeHabitPopover !== markElement) {
      this.closeHabitPopover();
      this.activeHabitPopover = markElement;
    }

    this.habitPopoverAnchorNode = textNode ?? null;
    this.habitPopoverAnchorOffset = anchorOffset;
    const popover = markElement.querySelector<HTMLElement>('[data-habit-popover]');
    if (!popover) return;

    const letterRange = range?.cloneRange();
    if (letterRange?.startContainer.nodeType === Node.TEXT_NODE) {
      const length = letterRange.startContainer.textContent?.length ?? 0;
      const offset = Math.min(letterRange.startOffset, Math.max(0, length - 1));
      letterRange.setStart(letterRange.startContainer, offset);
      letterRange.setEnd(letterRange.startContainer, Math.min(length, offset + 1));
    }
    const letterRect = letterRange?.getBoundingClientRect();
    const fallbackRect = target.getBoundingClientRect();
    const anchorX = letterRect && letterRect.width > 0
      ? letterRect.left + letterRect.width / 2
      : Math.min(Math.max(event.clientX, fallbackRect.left), fallbackRect.right);
    const anchorY = letterRect && letterRect.height > 0 ? letterRect.top : fallbackRect.top;

    const editorRect = editorElement.getBoundingClientRect();
    popover.style.left = `${anchorX - editorRect.left + editorElement.scrollLeft}px`;
    popover.style.top = `${anchorY - editorRect.top + editorElement.scrollTop - 10}px`;
  }

  private closeHabitPopover(): void {
    this.activeHabitPopover?.querySelector<HTMLElement>('[data-habit-popover]')?.removeAttribute('style');
    this.activeHabitPopover = null;
    this.habitPopoverAnchorNode = null;
    this.habitPopoverAnchorOffset = -1;
  }

  toggleHabit(){
    this.habitToggle = !this.habitToggle;
  }

  addHabit(){
    this.habitDraft = { name: '', icon: 'sparkles-outline', color: '#8FAF92', habit_type_id: null };
    this.habitTypes = [];
    this.habitDialogOpen = true;
    this.habitTypesLoading = true;
    this.diarioService.getHabitTypes().pipe(
      finalize(() => {
        this.habitTypesLoading = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (response: any) => {
        const types = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response?.habit_types)
              ? response.habit_types
              : [];
        this.habitTypes = types;
        this.changeDetector.markForCheck();
      },
      error: (error: any) => {
        this.helperService.showToast(error.message);
      },
    });
  }

  openHabitColorPicker(input: HTMLInputElement): void {
    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker();
        return;
      }
    } catch {
      // Em navegadores sem showPicker, o clique no input continua disponível.
    }
    input.click();
  }

  updateHabitColor(event: Event): void {
    this.habitDraft.color = (event.target as HTMLInputElement).value;
  }

  habitIconColor(backgroundColor: string): string {
    const hex = backgroundColor.trim().replace(/^#/, '');
    const normalized = hex.length === 3
      ? hex.split('').map(character => character + character).join('')
      : hex;
    if (!/^[\da-f]{6}$/i.test(normalized)) return '#ffffff';

    const channels = [0, 2, 4].map(index => parseInt(normalized.slice(index, index + 2), 16) / 255);
    const linear = channels.map(channel => channel <= 0.04045
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2));
    const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];

    return luminance > 0.179 ? '#1f2520' : '#ffffff';
  }

  saveHabitOptions(): void {
    const name = this.habitDraft.name.trim();
    if (!name || this.habitDraft.habit_type_id === null) return;
    this.habitDraft.name = name;
    this.habitDialogOpen = false;

    const toSave = {
      habit_type_id: this.habitDraft.habit_type_id,
      name: this.habitDraft.name,
      color: this.habitDraft.color,
      icon: this.habitDraft.icon
    }
    this.diarioService.postHabits({ habit: toSave }).subscribe(
      (response: any)=>{
        const createdHabit = response?.habit ?? response;
        if (!createdHabit?.id) {
          this.helperService.showToast('O hábito foi salvo, mas a resposta não trouxe seu identificador.');
          return;
        }
        this.habit_list = [...this.habit_list, createdHabit];
      },
      (error: any)=>{
        this.helperService.showToast(error.message);
      }
    );
  }

  closeHabitDialog(): void {
    this.habitDialogOpen = false;
  }

}
```

## Editor — template
Arquivo: `src/app/diario/pagina/pagina.page.html`

```html
<ion-content class="diary-writing-content" [fullscreen]="true">
  <section class="pagina-view">
    <div class="writing-shell">
      <header class="writing-topbar">
        <button class="back-button" type="button" (click)="returnToPages()">
          <ion-icon name="arrow-back-outline"></ion-icon>
          <span>Todas as páginas</span>
        </button>
        <button class="back-button delete-button" type="button" (click)="deletePage()"
                [disabled]="!canDelete" aria-label="Excluir página" title="Excluir página">
          <ion-icon name="trash-outline"></ion-icon>
          <span>Excluir</span>
        </button>
        <span class="page-caption">{{ caption }}</span>
      </header>

      <article class="writing-paper">
      <div class="writing-meta">
        <span class="local-badge">FOLHA {{ pageNumber | number:'2.0-0' }}</span>
        <span class="writing-date" *ngIf="formattedDate">{{ formattedDate }}</span>
      </div>

      <input class="diary-title-input" type="text" maxlength="100"
             [ngModel]="page.title" (ngModelChange)="titleChanged($event)"
             aria-label="Título da página" placeholder="Dê um título para esta página">

      <div class="editor-toolbar" *ngIf="editor as activeEditor" aria-label="Formatação do texto">
        <button type="button" aria-label="Negrito" title="Negrito"
                [class.toolbar-active]="activeEditor.isActive('bold')" (click)="toggleBold()"><strong>B</strong></button>
        <button type="button" aria-label="Itálico" title="Itálico"
                [class.toolbar-active]="activeEditor.isActive('italic')" (click)="toggleItalic()"><em>I</em></button>
        <button type="button" aria-label="Título" title="Subtítulo"
                [class.toolbar-active]="activeEditor.isActive('heading', { level: 2 })" (click)="toggleHeading()"><span class="heading-tool">H₂</span></button>
        <span class="toolbar-divider"></span>
        <button type="button" aria-label="Lista" title="Lista com marcadores"
                [class.toolbar-active]="activeEditor.isActive('bulletList')" (click)="toggleBulletList()">
          <ion-icon name="list-outline"></ion-icon>
        </button>
        <button type="button" aria-label="Citação" title="Citação"
                [class.toolbar-active]="activeEditor.isActive('blockquote')" (click)="toggleBlockquote()">
          <ion-icon name="chatbubble-ellipses-outline"></ion-icon>
        </button>
        <button
          type="button"
          title="Hábitos"
          [class.toolbar-active]="habitToggle"
          (click)="toggleHabit()">
          <ion-icon name="bonfire-outline"></ion-icon>
        </button>

        <div class="habit-actions" *ngIf="habitToggle">
          <button
            *ngFor="let habit of habit_list"
            type="button"
            class="habit-action"
            [attr.aria-label]="habit.name"
            [title]="habit.name"
            [class.habit-context-active]="isHabitActive(habit)"
            [attr.aria-pressed]="isHabitActive(habit)"
            [style.background-color]="habit.color"
            [style.color]="habitIconColor(habit.color)"
            (click)="applyHabit(habit)">
            <ion-icon [name]="habit.icon"></ion-icon>
          </button>
          <button
            type="button"
            title="Adicionar Hábito"
            (click)="addHabit()">
            <ion-icon name="add-outline"></ion-icon>
          </button>
        </div>
      </div>

      <div class="editor-surface" *ngIf="editor as activeEditor"
           (click)="focusEditorAt($event)"
           [class.has-content]="!activeEditor.isEmpty"
           [style.line-height]="typography?.lineSpacing"
           [style.letter-spacing.px]="typography?.letterSpacing">
        <tiptap-editor [editor]="activeEditor"></tiptap-editor>
      </div>

      <div class="writing-footer">
        <span>Uma página de cada vez.</span>
        <span>Este espaço é todo seu.</span>
      </div>
      </article>
    </div>
  </section>

  <div class="diary-dialog-backdrop habit-dialog-backdrop" *ngIf="habitDialogOpen"
       (click)="$event.target === $event.currentTarget && closeHabitDialog()">
    <section class="diary-dialog habit-picker-dialog" role="dialog" aria-modal="true"
             aria-labelledby="habit-dialog-title">
      <button class="dialog-close" type="button" (click)="closeHabitDialog()" aria-label="Fechar">×</button>
      <span class="dialog-eyebrow">ROTINA COM INTENÇÃO</span>
      <h2 id="habit-dialog-title">Novo hábito</h2>
      <p class="dialog-description">Escolha um nome, um símbolo e uma cor para representar esse hábito.</p>

      <div class="habit-form">
        <label for="habit-name">Nome do hábito</label>
        <input id="habit-name" type="text" maxlength="60" required
               [(ngModel)]="habitDraft.name" placeholder="Ex.: Caminhar ao ar livre">

        <label for="habit-type">Tipo do hábito</label>
        <select id="habit-type" class="habit-type-select" [(ngModel)]="habitDraft.habit_type_id"
                [disabled]="habitTypesLoading || habitTypes.length === 0" required>
          <option [ngValue]="null" disabled>
            {{ habitTypesLoading ? 'Carregando tipos…' : 'Selecione um tipo' }}
          </option>
          <option *ngFor="let type of habitTypes" [ngValue]="type.id">{{ type.name }}</option>
        </select>
        <p class="habit-type-empty" *ngIf="!habitTypesLoading && habitTypes.length === 0">
          Nenhum tipo de hábito disponível.
        </p>

        <label>Escolha um ícone</label>
        <app-icon-choice [(selectedIcon)]="habitDraft.icon"></app-icon-choice>

        <label for="habit-color">Escolha uma cor</label>
        <div class="habit-color-control">
          <button class="habit-color-swatch" type="button" (click)="openHabitColorPicker(colorPicker)"
                  [style.--habit-color]="habitDraft.color" aria-label="Abrir seletor de cor">
            <span aria-hidden="true"></span>
            Escolher cor
          </button>
          <input #colorPicker id="habit-color" type="color" [value]="habitDraft.color"
                 (input)="updateHabitColor($event)" aria-label="Cor do hábito">
          <span>{{ habitDraft.color }}</span>
        </div>
      </div>

      <div class="diary-dialog-actions">
        <button class="dialog-cancel" type="button" (click)="closeHabitDialog()">Cancelar</button>
        <button class="dialog-save" type="button"
                [disabled]="!habitDraft.name.trim() || habitDraft.habit_type_id === null || habitTypesLoading"
                (click)="saveHabitOptions()">Salvar opções</button>
      </div>
    </section>
  </div>

  <div class="diary-dialog-backdrop" *ngIf="showDeleteConfirmation"
       (click)="$event.target === $event.currentTarget && cancelDeletePage()">
    <section class="diary-dialog confirm-dialog" role="alertdialog" aria-modal="true"
             aria-labelledby="delete-page-title">
      <span class="dialog-eyebrow danger-eyebrow">EXCLUSÃO PERMANENTE</span>
      <h2 id="delete-page-title">Excluir esta página?</h2>
      <p class="dialog-description">O conteúdo desta página será excluído permanentemente. Esta ação não pode ser desfeita.</p>
      <div class="diary-dialog-actions">
        <button class="dialog-cancel" type="button" (click)="cancelDeletePage()">Manter página</button>
        <button class="dialog-danger" type="button" (click)="confirmDeletePage()">Excluir página</button>
      </div>
    </section>
  </div>
</ion-content>
```

## Editor — estilos
Arquivo: `src/app/diario/pagina/pagina.page.scss`

```scss
@use '../diario.page.scss';

.pagina-view {
  width: 100%;
  min-height: 100%;
  box-sizing: border-box;
  padding: 14px 24px 24px;
}

ion-content.diary-writing-content {
  --background: #f4f1ec;
  --padding-bottom: 0;
}

.writing-shell {
  width: min(810px, 100%);
  margin: 0 auto;
}

.writing-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 20px;
}

.back-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  color: #6c7079;
  font-size: 12px;
  background: transparent;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  transition: color 150ms ease, background 150ms ease;
}

.back-button ion-icon {
  font-size: 17px;
}

.back-button:hover {
  color: #343943;
  background: rgba(255, 255, 255, 0.63);
}

.delete-button {
  color: #a45f59;
}

.delete-button:hover:not(:disabled) {
  color: #873f39;
  background: rgba(164, 95, 89, 0.09);
}

.delete-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.page-caption {
  color: #7c8c7f;
  font-size: 10px;
  letter-spacing: 0.08em;
}

.writing-paper {
  position: relative;
  display: flex;
  min-height: calc(100dvh - 145px);
  box-sizing: border-box;
  flex-direction: column;
  padding: clamp(24px, 6vw, 54px) clamp(22px, 7vw, 72px) 24px;
  background:
    linear-gradient(90deg, transparent 43px, rgba(194, 137, 124, 0.18) 43px 44px, transparent 44px),
    #fffefa;
  border: 1px solid rgba(87, 105, 90, 0.12);
  border-radius: 7px 16px 14px 7px;
  box-shadow: 0 18px 44px rgba(47, 58, 49, 0.085), 0 3px 7px rgba(47, 58, 49, 0.035);
}

.writing-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.writing-date {
  color: #a39a91;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.13em;
}

.local-badge {
  padding: 5px 8px;
  color: #617b68;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.1em;
  background: #eaf0e8;
  border-radius: 20px;
}

.diary-title-input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0 0 21px;
  padding: 0 0 16px;
  color: #354039;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(25px, 4vw, 34px);
  font-weight: 500;
  letter-spacing: -0.035em;
  background: transparent;
  border: 0;
  border-bottom: 1px solid #e8ece5;
  outline: 0;
}

.diary-title-input::placeholder {
  color: #c1bab3;
}

.diary-title-input:focus {
  border-bottom-color: #b7c9b8;
  box-shadow: 0 1px 0 #b7c9b8;
}

.editor-toolbar {
  display: flex;
  min-height: 43px;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
  padding: 4px 7px;
  background: #f1f3ed;
  border: 1px solid #e3e8df;
  border-radius: 11px;
}

.editor-toolbar button {
  display: grid;
  width: 32px;
  height: 31px;
  place-items: center;
  color: #76716d;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 14px;
  background: transparent;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
  transition: color 140ms ease, background 140ms ease;
}

.editor-toolbar button:hover,
.editor-toolbar button.toolbar-active {
  color: #58705e;
  background: #e1e9df;
}

.habit-actions {
  display: inline-flex;
  min-width: 0;
  max-width: min(360px, calc(100vw - 230px));
  flex: 0 1 auto;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  margin-left: 5px;
  padding: 2px 3px 5px 8px;
  border-left: 1px solid #ddd5cd;
  scrollbar-color: #bac8b9 transparent;
  scrollbar-width: thin;
  touch-action: pan-x;
}

.habit-actions .habit-action {
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border: 1px solid rgba(36, 44, 37, 0.12);
  border-radius: 9px;
  box-shadow: 0 1px 2px rgba(38, 49, 40, 0.08);
  transition: filter 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}

.habit-actions .habit-action:hover {
  filter: brightness(0.94);
  box-shadow: 0 2px 5px rgba(38, 49, 40, 0.14);
  transform: translateY(-1px);
}

.habit-actions .habit-action ion-icon {
  color: inherit;
}

.habit-typing-indicator {
  display: inline-flex;
  min-height: 27px;
  flex: 0 0 auto;
  align-items: center;
  gap: 7px;
  margin-left: 5px;
  padding: 0 9px;
  color: #68756a;
  font-size: 10px;
  white-space: nowrap;
  background: #fffefa;
  border: 1px solid #e5e9e1;
  border-radius: 9px;
  box-shadow: 0 1px 3px rgba(38, 49, 40, 0.05);
}

.habit-typing-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border: 1px solid rgba(42, 52, 43, 0.12);
  border-radius: 50%;
}

.habit-picker-dialog {
  width: min(540px, 100%);
  max-height: min(88dvh, 760px);
  overflow-y: auto;
}

.habit-form {
  display: grid;
  gap: 9px;
}

.habit-form > label {
  margin-top: 7px;
  color: #657166;
  font-size: 10px;
  font-weight: 700;
}

.habit-form > input[type='text'] {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  color: #414a42;
  font: inherit;
  font-size: 12px;
  line-height: 1.6;
  background: #fbfaf6;
  border: 1px solid #e7e9e1;
  border-radius: 12px;
  outline: none;
  transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
}

.habit-form > input[type='text']:focus {
  background: #fffefa;
  border-color: #9eb49e;
  box-shadow: 0 0 0 3px rgba(142, 175, 146, 0.16);
}

.habit-type-select {
  width: 100%;
  min-height: 44px;
  box-sizing: border-box;
  padding: 0 13px;
  color: #414a42;
  font: inherit;
  font-size: 12px;
  background: #fbfaf6;
  border: 1px solid #e7e9e1;
  border-radius: 12px;
  outline: none;
  transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
}

.habit-type-select:focus {
  background: #fffefa;
  border-color: #9eb49e;
  box-shadow: 0 0 0 3px rgba(142, 175, 146, 0.16);
}

.habit-type-select:disabled {
  color: #999e95;
  cursor: wait;
}

.habit-type-empty {
  margin: -3px 1px 0;
  color: #9a7168;
  font-size: 10px;
}

.habit-icon-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
}

.habit-icon-choice {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  justify-self: center;
  color: #708273;
  background: #f4f5f0;
  border: 1px solid #e7eae2;
  border-radius: 13px;
  cursor: pointer;
  transition: color 150ms ease, background 150ms ease, border-color 150ms ease, transform 150ms ease;
}

.habit-icon-choice ion-icon {
  font-size: 19px;
}

.habit-icon-choice:hover {
  color: #526d59;
  background: #eaf0e8;
  transform: translateY(-1px);
}

.habit-icon-choice.selected {
  color: #4d6a54;
  background: #e5eee2;
  border-color: #91ad94;
  box-shadow: 0 0 0 3px rgba(142, 175, 146, 0.13);
}

.habit-icon-choice:focus-visible {
  outline: 3px solid rgba(112, 146, 119, 0.35);
  outline-offset: 2px;
}

.habit-color-control {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  gap: 11px;
  padding: 6px 12px 6px 7px;
  color: #667166;
  font-size: 11px;
  font-weight: 650;
  background: #fbfaf6;
  border: 1px solid #e7e9e1;
  border-radius: 12px;
}

.habit-color-control input[type='color'] {
  width: 42px;
  height: 34px;
  padding: 3px;
  background: #fffefa;
  border: 1px solid #e7e9e1;
  border-radius: 9px;
  cursor: pointer;
}

.habit-color-swatch {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  gap: 9px;
  padding: 5px 12px 5px 7px;
  color: #526455;
  font: inherit;
  font-size: 11px;
  background: #f5f6f1;
  border: 1px solid #e4e9df;
  border-radius: 12px;
  cursor: pointer;
}

.habit-color-swatch:hover {
  background: #edf2eb;
  border-color: #bdcdbd;
}

.habit-color-swatch span {
  width: 28px;
  height: 28px;
  background: var(--habit-color, #8FAF92);
  border: 2px solid #fffefa;
  border-radius: 9px;
  box-shadow: 0 0 0 1px rgba(74, 91, 76, .18);
}

.habit-dialog-backdrop {
  z-index: 1100;
}

.editor-toolbar ion-icon {
  font-size: 16px;
}

.heading-tool {
  font-size: 12px;
  font-weight: 700;
}

.toolbar-divider {
  width: 1px;
  height: 19px;
  margin: 0 4px;
  background: #ddd5cd;
}

.editor-surface {
  position: relative;
  display: flex;
  width: 100%;
  min-height: clamp(180px, calc(100dvh - 590px), 420px);
  flex: 1;
  padding: 20px 4px 26px;
  color: #4c4a49;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 16px;
  cursor: text;
}

.editor-surface:not(.has-content)::before {
  position: absolute;
  top: 20px;
  left: 4px;
  color: #b1b2a8;
  font-size: 15px;
  font-style: italic;
  content: 'Comece a escrever no seu ritmo…';
  pointer-events: none;
}

.editor-surface tiptap-editor {
  display: block;
  width: 100%;
  min-height: inherit;
  flex: 1;
}

.writing-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 15px;
  color: #a19a93;
  font-size: 10px;
  border-top: 1px solid #e8ece5;
}

@media (max-width: 680px) {
  .writing-topbar {
    margin-bottom: 12px;
  }

  .writing-paper {
    min-height: calc(100dvh - 120px);
    padding: 25px 20px 18px;
    background:
      linear-gradient(90deg, transparent 30px, rgba(194, 137, 124, 0.17) 30px 31px, transparent 31px),
      #fffefa;
    border-radius: 7px 14px 13px 7px;
  }

  .editor-surface {
    min-height: clamp(150px, calc(100dvh - 410px), 330px);
    padding: 18px 2px 24px;
    font-size: 15px;
  }

  .editor-surface:not(.has-content)::before {
    top: 18px;
    left: 2px;
    font-size: 14px;
  }

  .habit-icon-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .writing-footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-button,
  .editor-toolbar button {
    transition-duration: 0.01ms;
  }
}

@media (max-width: 680px) {
  .pagina-view {
    padding: 10px 12px 18px;
  }
}
.editor-toolbar {
  flex-wrap: wrap;
}

.habit-actions {
  display: inline-flex;
  min-width: 0;
  max-width: min(52vw, 360px);
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  margin-left: 6px;
  padding: 2px 3px 5px 8px;
  border-left: 1px solid #ddd5cd;
  scrollbar-width: thin;
  touch-action: pan-x;
}

.habit-actions .habit-action {
  flex: 0 0 34px;
}
/* Deixa o botão e o ícone maiores quando o hábito estiver ativo na digitação */
.habit-actions .habit-action.habit-context-active {
  position: relative;
  z-index: 2;
  border-bottom: 2px solid #c7f0a1;
  border-radius: 9px 9px 6px 6px;
  box-shadow: 0 2px 0 rgba(82, 109, 89, 0.16), 0 3px 7px rgba(38, 49, 40, 0.14);
  transform: translateY(-1px) scale(1.02);
}

.habit-actions .habit-action.habit-context-active ion-icon {
  font-size: 20px;
}

.habit-actions .habit-action.habit-context-active:hover {
  transform: translateY(-1px) scale(1.02);
}
```

## Diário — serviço de API
Arquivo: `src/app/diario/diario.service.ts`

```typescript
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Diary, DiaryInput, DiaryPageEntry, DiaryPageInput, HabitRegister, HabitRegisterInput } from './diario.models';

@Injectable({ providedIn: 'root' })
export class DiarioService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  listDiaries(): Observable<Diary[]> {
    return this.http.get<Diary[]>(`${this.apiUrl}/diarios`);
  }

  getDiary(id: number): Observable<Diary> {
    return this.http.get<Diary>(`${this.apiUrl}/diarios/${id}`);
  }

  createDiary(diary: DiaryInput): Observable<Diary> {
    return this.http.post<Diary>(`${this.apiUrl}/diarios`, { diario: diary });
  }

  updateDiary(diary: Partial<DiaryInput>, id: number): Observable<Diary> {
    return this.http.put<Diary>(`${this.apiUrl}/diarios/${id}`, { diario: diary });
  }

  deleteDiary(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/diarios/${id}`);
  }

  listPages(diaryId: number): Observable<DiaryPageEntry[]> {
    return this.http.get<DiaryPageEntry[]>(`${this.apiUrl}/diarios/${diaryId}/pages`);
  }

  getPage(id: number): Observable<DiaryPageEntry> {
    return this.http.get<DiaryPageEntry>(`${this.apiUrl}/pages/${id}`);
  }

  createPage(diaryId: number, page: DiaryPageInput): Observable<DiaryPageEntry> {
    return this.http.post<DiaryPageEntry>(`${this.apiUrl}/diarios/${diaryId}/pages`, { page });
  }

  updatePage(page: Partial<DiaryPageInput>, id: number): Observable<DiaryPageEntry> {
    return this.http.put<DiaryPageEntry>(`${this.apiUrl}/pages/${id}`, { page });
  }

  deletePage(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/pages/${id}`);
  }

  getHabitTypes() {
    return this.http.get(`${this.apiUrl}/habit-types`);
  }

  postHabits(habit: any){
    return this.http.post(`${this.apiUrl}/habits`, habit);
  }

  getHabits() {
    return this.http.get(`${this.apiUrl}/habits`);
  }

  getHabitRegisters() {
    return this.http.get<HabitRegister[]>(`${this.apiUrl}/habit-registers`);
  }

  createHabitRegister(habitId: number, register: HabitRegisterInput) {
    return this.http.post<HabitRegister>(`${this.apiUrl}/habits/${habitId}/registers`, { register });
  }

  syncPageHabitRegisters(diaryId: number, pageId: number, registers: HabitRegisterInput[]) {
    return this.http.put<HabitRegister[]>(
      `${this.apiUrl}/diarios/${diaryId}/pages/${pageId}/habit-registers`,
      { registers },
    );
  }


  
}
```

## Diário — modelos usados nas telas
Arquivo: `src/app/diario/diario.models.ts`

```typescript
export interface Diary {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  icon: string;
  color: string;
  pages_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface DiaryInput {
  title: string;
  description: string | null;
  icon: string;
  color: string;
}

export interface DiaryPageEntry {
  id: number;
  diary_id: number;
  user_id: number;
  title: string;
  content: string;
  created_at?: string;
  updated_at?: string;
}

export interface DiaryPageInput {
  title: string;
  content: string;
}

export interface DiaryTypography {
  lineSpacing: number;
  letterSpacing: number;
}

export interface DiaryPageCard {
  page: DiaryPageEntry;
  pageNumber: number;
  dateLabel: string;
  excerpt: string;
  hasConsecutiveNextPage: boolean;
  isInStreak: boolean;
}

export interface HabitRegister {
  id: number;
  habit_id: number;
  diary_id: number | null;
  page_id: number | null;
  trigger_text: string | null;
  trigger_content: HabitTriggerContent | null;
  occurred_at?: string | null;
  intensity: number;
  created_at?: string;
  updated_at?: string;
}

export interface HabitOccurrenceContent {
  order: number;
  source_key: string;
  from: number;
  to: number;
  text: string;
  slice: Record<string, unknown>;
}

export interface HabitTriggerContent {
  version: 1;
  occurrences: HabitOccurrenceContent[];
}

export interface HabitRegisterInput {
  habit_id: number;
  trigger_text: string;
  trigger_content: HabitTriggerContent;
  intensity: number;
}
```

## Configurações — componente
Arquivo: `src/app/user-config/user-config.ts`

```typescript
import { ChangeDetectorRef, Component } from '@angular/core';
import { addIcons } from 'ionicons';
import {
  bookOutline,
  cameraOutline,
  checkmarkOutline,
  informationCircleOutline,
  personCircleOutline,
  settingsOutline,
} from 'ionicons/icons';
import { UserConfigService } from './user-config.service';
import { AuthService } from '../services/auth.service';
import { HelpingService } from '../services/HelpingServices/helpingService';

@Component({
  selector: 'app-user-config',
  standalone: false,
  styleUrl: './user-config.scss',
  templateUrl: './user-config.html',
})
export class UserConfig {

  user: any;

  name = '';
  email = '';
  imagePreview: string | null = null;
  lineSpacing: number | null = null;
  letterSpacing: number | null = null;
  loadingConfig = true;
  configLoadError = false;

  config: any = {
    user_id: null,
    line_spacing: null,
    letter_spacing: null
  }
  configId: any = null;

  constructor(
      private authService: AuthService, 
      private readonly userConfigService: UserConfigService,
      private helperService: HelpingService,
      private readonly changeDetector: ChangeDetectorRef,
    ) {
    this.user = this.authService.getCurrentUser();

    addIcons({
      bookOutline,
      cameraOutline,
      checkmarkOutline,
      informationCircleOutline,
      personCircleOutline,
      settingsOutline,
    });
  }

  
  ionViewWillEnter() {
    this.getConfig();
    this.getUserDetails();
  }
  initialsFor(name: string): string {
    const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return initials.map((part) => part[0].toLocaleUpperCase()).join('') || 'V';
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreview = typeof reader.result === 'string' ? reader.result : null;
    };
    reader.readAsDataURL(file);
  }

  onLineSpacingInput(event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.lineSpacing = Number.isFinite(value) ? value : null;
  }

  onLetterSpacingInput(event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.letterSpacing = Number.isFinite(value) ? value : null;
  }

  getConfig(){
    this.loadingConfig = true;
    this.configLoadError = false;

    if (!this.user?.id) {
      this.loadingConfig = false;
      this.configLoadError = true;
      return;
    }

    this.userConfigService.getByUser(this.user.id).subscribe(
      (response: any)=>{
        const config = response?.[0];

        if (!config) {
          this.loadingConfig = false;
          this.configLoadError = true;
          return;
        }

        this.configId = config.id;
        this.lineSpacing = Number(config.line_spacing);
        this.letterSpacing = Number(config.letter_spacing);

        if (!Number.isFinite(this.lineSpacing) || !Number.isFinite(this.letterSpacing)) {
          this.lineSpacing = null;
          this.letterSpacing = null;
          this.loadingConfig = false;
          this.configLoadError = true;
          return;
        }

        this.loadingConfig = false;
        this.changeDetector.detectChanges();
      },
      (error: any)=>{
        console.log(error);
        this.loadingConfig = false;
        this.configLoadError = true;
        this.helperService.showToast(error.message);
      }
    );
  }

  saveConf(){
      if (this.loadingConfig || this.configLoadError || this.configId === null
          || this.lineSpacing === null || this.letterSpacing === null) return;

      this.config.user_id = this.user.id;
      this.config.line_spacing = this.lineSpacing;
      this.config.letter_spacing = this.letterSpacing;
      this.userConfigService.update(this.config, this.configId).subscribe(
        (response: any) =>{
          console.log(this.config)
            console.log(response)
        },
        (error: any)=>{
          console.log(error);
          this.helperService.showToast(error.message);
        }
        
      );
  }

  getUserDetails(){
    if(this.user){
      this.name = this.user.name;
      this.email = this.user.email;
    }
  }
  
  saveUser(){
    this.userConfigService.updateUser(this.user.id, {name: this.name, email: this.email}).subscribe(
      (response: any)=>{
        console.log(response);
      },
      (error: any)=>{
        this.helperService.showToast(error.message);
      }
    );
  }

}
```

## Configurações — template
Arquivo: `src/app/user-config/user-config.html`

```html
<ion-content class="settings-content" [fullscreen]="true">
  <main class="settings-page">
    <header class="settings-intro">
      <span class="eyebrow"><ion-icon name="settings-outline"></ion-icon> SEU ESPAÇO, DO SEU JEITO</span>
      <h1>Configurações</h1>
      <p>Cuide das informações da sua conta e deixe o diário confortável para você.</p>
    </header>

    <form class="settings-form" (submit)="$event.preventDefault()">
      <section class="settings-card profile-card" aria-labelledby="profile-heading">
        <div class="section-heading">
          <span class="section-icon profile-icon"><ion-icon name="person-circle-outline"></ion-icon></span>
          <div>
            <h2 id="profile-heading">Seu perfil</h2>
            <p>As informações que identificam sua conta.</p>
          </div>
        </div>

        <div class="profile-photo-row">
          <div class="avatar-preview" [class.has-image]="imagePreview">
            <img *ngIf="imagePreview; else initials" [src]="imagePreview" alt="Prévia da imagem de perfil">
            <ng-template #initials><span>{{ initialsFor(name) }}</span></ng-template>
          </div>
          <div class="photo-copy">
            <strong>Imagem de perfil</strong>
            <span>Escolha uma foto para personalizar seu espaço.</span>
            <label class="photo-button" for="profile-image">
              <ion-icon name="camera-outline"></ion-icon>
              Escolher imagem
            </label>
            <input id="profile-image" class="visually-hidden" type="file" accept="image/*"
                   (change)="onImageSelected($event)">
          </div>
        </div>

        <div class="field-grid">
          <label class="field-group">
            <span>Nome</span>
            <input type="text" name="name" [(ngModel)]="name" autocomplete="name" placeholder="Como podemos chamar você?">
          </label>
          <label class="field-group">
            <span>Email</span>
            <input type="email" name="email" [(ngModel)]="email" autocomplete="email" placeholder="voce@exemplo.com">
          </label>
        </div>
        <br>
        <button type="button" class="save-button" [disabled]="user.name == name && user.email == email" (click)="saveUser()">
          <ion-icon name="checkmark-outline"></ion-icon>
          Salvar alterações
        </button>
      </section>

      <section class="settings-card config-state" *ngIf="loadingConfig" role="status">
        Carregando as preferências do diário…
      </section>

      <section class="settings-card config-state config-error" *ngIf="configLoadError" role="alert">
        <span>Não foi possível carregar as preferências do diário.</span>
        <button type="button" (click)="getConfig()">Tentar novamente</button>
      </section>

      <section class="settings-card diary-card" *ngIf="!loadingConfig && !configLoadError" aria-labelledby="diary-heading">
        <div class="section-heading">
          <span class="section-icon diary-icon"><ion-icon name="book-outline"></ion-icon></span>
          <div>
            <h2 id="diary-heading">Conforto de leitura</h2>
            <p>Ajuste a aparência do texto nas páginas do seu diário.</p>
          </div>
        </div>

        <div class="range-setting">
          <div class="range-label-row">
            <label for="line-spacing">Espaçamento entre linhas</label>
            <output>{{ lineSpacing | number:'1.1-1' }}</output>
          </div>
          <input id="line-spacing" name="lineSpacing" type="range" min="1" max="2.4" step="0.1"
                 [value]="lineSpacing ?? ''" (input)="onLineSpacingInput($event)">
          <div class="range-ends"><span>Compacto</span><span>Arejado</span></div>
        </div>

        <div class="range-setting">
          <div class="range-label-row">
            <label for="letter-spacing">Espaçamento entre letras</label>
            <output>{{ letterSpacing | number:'1.1-1' }} px</output>
          </div>
          <input id="letter-spacing" name="letterSpacing" type="range" min="0" max="2" step="0.1"
                 [value]="letterSpacing ?? ''" (input)="onLetterSpacingInput($event)">
          <div class="range-ends"><span>Mais junto</span><span>Mais espaçado</span></div>
        </div>

        <div class="reading-preview">
          <span class="preview-label">PRÉVIA DO TEXTO</span>
          <div class="reading-preview-copy" [style.line-height]="lineSpacing" [style.letter-spacing.px]="letterSpacing">
            <p>Escrever também é encontrar um ritmo.</p>
            <p>Ajuste o espaço das palavras para ler com tranquilidade.</p>
          </div>
        </div>
      </section>

      <footer class="settings-footer">
        <span><ion-icon name="information-circle-outline"></ion-icon> Os ajustes aparecem no diário durante esta sessão.</span>
        <button type="button" class="save-button" [disabled]="loadingConfig || configLoadError" (click)="saveConf()">
          <ion-icon name="checkmark-outline"></ion-icon>
          Salvar alterações
        </button>
      </footer>
    </form>
  </main>
</ion-content>
```

## Configurações — estilos
Arquivo: `src/app/user-config/user-config.scss`

```scss
:host {
  display: block;
  min-height: 100%;
}

ion-content.settings-content {
  --background: #f4f1ec;
  --padding-bottom: 35px;
}

.settings-page {
  box-sizing: border-box;
  min-height: 100%;
  padding: clamp(28px, 5vw, 58px) clamp(20px, 5vw, 64px) 38px;
  color: #303832;
  background:
    radial-gradient(ellipse at 88% 5%, rgba(213, 224, 208, 0.35), transparent 28%),
    #f4f1ec;
}

.settings-intro,
.settings-form {
  width: min(820px, 100%);
  margin-right: auto;
  margin-left: auto;
}

.settings-intro {
  margin-bottom: 29px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #718775;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.15em;
}

.eyebrow ion-icon {
  font-size: 15px;
}

.settings-intro h1 {
  margin: 13px 0 9px;
  color: #303832;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(32px, 4vw, 43px);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1.12;
}

.settings-intro p {
  margin: 0;
  color: #777d76;
  font-size: 14px;
  line-height: 1.7;
}

.settings-form {
  display: grid;
  gap: 17px;
}

.settings-card {
  padding: clamp(21px, 4vw, 31px);
  background: rgba(255, 254, 250, 0.88);
  border: 1px solid rgba(87, 105, 90, 0.1);
  border-radius: 17px;
  box-shadow: 0 12px 32px rgba(47, 58, 49, 0.055), 0 2px 5px rgba(47, 58, 49, 0.025);
}

.config-state {
  color: #718775;
  font-size: 12px;
}

.config-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  color: #9b6159;
}

.config-error button {
  flex: 0 0 auto;
  padding: 8px 11px;
  color: #765546;
  font: inherit;
  font-size: 10px;
  font-weight: 700;
  background: #f0e5dc;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.section-heading {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 24px;
}

.section-icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  place-items: center;
  font-size: 21px;
  border-radius: 13px;
}

.profile-icon {
  color: #846353;
  background: #f0e5dc;
}

.diary-icon {
  color: #617b68;
  background: #e8efe5;
}

.section-heading h2 {
  margin: 0 0 4px;
  color: #353c36;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.section-heading p {
  margin: 0;
  color: #858981;
  font-size: 11px;
  line-height: 1.5;
}

.profile-photo-row {
  display: flex;
  align-items: center;
  gap: 17px;
  margin-bottom: 24px;
  padding: 17px;
  background: #f7f5f0;
  border: 1px solid #eeebe4;
  border-radius: 14px;
}

.avatar-preview {
  display: grid;
  width: 74px;
  height: 74px;
  flex: 0 0 74px;
  overflow: hidden;
  place-items: center;
  color: #6e826e;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 24px;
  background: #e5ece1;
  border: 3px solid #fffefa;
  border-radius: 50%;
  box-shadow: 0 2px 9px rgba(54, 68, 55, 0.1);
}

.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-copy {
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  gap: 5px;
}

.photo-copy strong {
  color: #454c46;
  font-size: 12px;
  font-weight: 700;
}

.photo-copy > span {
  color: #878b84;
  font-size: 10px;
  line-height: 1.5;
}

.photo-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 3px;
  padding: 7px 10px;
  color: #617b68;
  font-size: 10px;
  font-weight: 700;
  background: #e9efe6;
  border-radius: 8px;
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;
}

.photo-button:hover {
  color: #49614f;
  background: #dce8d9;
}

.photo-button ion-icon {
  font-size: 14px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

.visually-hidden:focus-visible + .photo-button {
  outline: 2px solid #718775;
  outline-offset: 3px;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
}

.field-group {
  display: grid;
  gap: 8px;
  color: #656d66;
  font-size: 10px;
  font-weight: 700;
}

.field-group input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 13px;
  color: #384039;
  font: inherit;
  font-size: 12px;
  font-weight: 400;
  background: #fffefa;
  border: 1px solid #e8e7df;
  border-radius: 10px;
  outline: none;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.field-group input::placeholder {
  color: #b0b2aa;
}

.field-group input:focus {
  border-color: #9bb19b;
  box-shadow: 0 0 0 3px rgba(139, 169, 140, 0.15);
}

.range-setting + .range-setting {
  margin-top: 23px;
}

.range-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  color: #555e56;
  font-size: 11px;
  font-weight: 700;
}

.range-label-row output {
  min-width: 48px;
  padding: 5px 8px;
  color: #617b68;
  text-align: center;
  background: #eaf0e7;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 750;
}

.range-setting input[type='range'] {
  width: 100%;
  height: 5px;
  margin: 0;
  accent-color: #7d9b80;
  cursor: pointer;
}

.range-ends {
  display: flex;
  justify-content: space-between;
  margin-top: 5px;
  color: #a0a39c;
  font-size: 9px;
}

.reading-preview {
  margin-top: 27px;
  padding: 17px 19px 18px 22px;
  color: #55564f;
  background:
    linear-gradient(90deg, transparent 13px, rgba(194, 137, 124, 0.23) 13px 14px, transparent 14px),
    #fbfaf6;
  border: 1px solid #eeece5;
  border-radius: 11px;
  font-family: Georgia, 'Times New Roman', serif;
}

.preview-label {
  color: #8b9588;
  font-family: Arial, sans-serif;
  font-size: 8px;
  font-weight: 750;
  letter-spacing: 0.13em !important;
}

.reading-preview-copy {
  margin-top: 9px;
  color: #55564f;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 16px;
  transition: line-height 100ms ease, letter-spacing 100ms ease;
}

.reading-preview-copy p {
  margin: 0;
}

.settings-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 2px 2px 0;
}

.settings-footer > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #94958e;
  font-size: 9px;
  line-height: 1.5;
}

.settings-footer > span ion-icon {
  flex: 0 0 auto;
  font-size: 14px;
}

.save-button {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 7px;
  padding: 11px 15px;
  color: #fffefa;
  font-size: 10px;
  font-weight: 700;
  background: #78917a;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  transition: background 150ms ease, transform 150ms ease;
}

.save-button:hover {
  background: #667f69;
  transform: translateY(-1px);
}

.save-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.save-button ion-icon {
  font-size: 15px;
}

@media (max-width: 600px) {
  .settings-page {
    padding: 27px 18px 30px;
  }

  .settings-intro {
    margin-bottom: 23px;
  }

  .field-grid {
    grid-template-columns: 1fr;
    gap: 13px;
  }

  .profile-photo-row {
    align-items: flex-start;
    padding: 14px;
  }

  .avatar-preview {
    width: 64px;
    height: 64px;
    flex-basis: 64px;
  }

  .settings-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .save-button {
    justify-content: center;
  }

  .reading-preview-copy {
    font-size: 15px;
  }

}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
```

## Configurações — serviço de API
Arquivo: `src/app/user-config/user-config.service.ts`

```typescript
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { timeout } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class UserConfigService {
  private apiUrl = 'http://127.0.0.1:8000/api';

  constructor(private http: HttpClient) {}

  getByUser(id: number){
    return this.http.get(`${this.apiUrl}/user_configs_by_user/${id}`).pipe(
      timeout({ first: 10000 }),
    );
  }

  update(config: any, id: any) {
    return this.http.put(`${this.apiUrl}/user_configs/${id}`, config);
  }

  updateUser(id: any, user: any){
    return this.http.put(`${this.apiUrl}/users/${id}`, user);
  }

}
```

## Tema Ionic — variables.scss atual
Arquivo: `src/theme/variables.scss`

```scss
// For information on how to create your own theme, please refer to:
// https://ionicframework.com/docs/theming/
```

## Estilos globais, incluindo o visual do editor e dos hábitos
Arquivo: `src/global.scss`

```scss
/*
 * App Global CSS
 * ----------------------------------------------------------------------------
 * Put style rules here that you want to apply globally. These styles are for
 * the entire app and not just one component. Additionally, this file can be
 * used as an entry point to import other CSS/Sass files to be included in the
 * output CSS.
 * For more information on global stylesheets, visit the documentation:
 * https://ionicframework.com/docs/layout/global-stylesheets
 */

@use "./app/app.component.scss";

/* Tiptap cria ProseMirror diretamente no DOM; esta classe precisa de CSS global. */
.diary-prosemirror {
  display: block;
  position: relative;
  width: 100%;
  min-height: inherit;
  box-sizing: border-box;
  padding: 0;
  color: #55564f;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 16px;
  line-height: inherit;
  letter-spacing: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  transition: line-height 100ms ease, letter-spacing 100ms ease;
  background: transparent !important;
  border: 0 !important;
  outline: none !important;
  cursor: text;
}

.diary-prosemirror p {
  margin: 0;
}

.diary-prosemirror h2 {
  margin: 1.35em 0 0.6em;
  color: #36363b;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 22px;
  font-weight: 600;
}

.diary-prosemirror blockquote {
  margin: 1.2em 0;
  padding: 3px 0 3px 16px;
  color: #8a6d60;
  border-left: 2px solid #c69d85;
}

.diary-prosemirror [data-habit-mark] {
  position: static;
  color: inherit;
  background-image: repeating-linear-gradient(
    135deg,
    var(--habit-tint) 0 7px,
    var(--habit-tint-alternate) 7px 14px
  );
  border-bottom: 2px solid var(--habit-color);
  border-radius: 2px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

.diary-prosemirror [data-habit-popover] {
  position: absolute;
  z-index: 20;
  display: none;
  align-items: center;
  gap: 8px;
  padding: 6px 7px 6px 10px;
  color: #465348;
  font-family: Arial, sans-serif;
  white-space: nowrap;
  background: #fffefa;
  border: 1px solid var(--habit-tint-alternate);
  border-radius: 11px;
  box-shadow: 0 7px 20px rgba(38, 49, 40, 0.17), 0 2px 5px rgba(38, 49, 40, 0.07);
  transform: translate(-50%, -100%);
  cursor: default;
}

/* Amplia a área clicável no pequeno intervalo entre a marcação e o balão. */
.diary-prosemirror [data-habit-popover]::before {
  position: absolute;
  right: 0;
  bottom: -12px;
  left: 0;
  height: 14px;
  content: '';
}

.diary-prosemirror [data-habit-popover]::after {
  position: absolute;
  bottom: -6px;
  left: calc(50% - 6px);
  width: 10px;
  height: 10px;
  content: '';
  background: #fffefa;
  border-right: 1px solid var(--habit-tint-alternate);
  border-bottom: 1px solid var(--habit-tint-alternate);
  transform: rotate(45deg);
}

.diary-prosemirror [data-habit-dot] {
  width: 9px;
  height: 9px;
  flex: 0 0 9px;
  background: var(--habit-color);
  border-radius: 50%;
  box-shadow: 0 0 0 3px var(--habit-tint);
}

.diary-prosemirror [data-habit-label] {
  max-width: 220px;
  overflow: hidden;
  color: #465348;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.25;
  text-overflow: ellipsis;
}

.diary-prosemirror [data-habit-remove] {
  position: relative;
  z-index: 1;
  display: inline-grid;
  width: 24px;
  height: 24px;
  flex: 0 0 24px;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: #657367;
  font: 17px/1 Arial, sans-serif;
  background: #f1f3ed;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
  transition: color 130ms ease, background 130ms ease, transform 130ms ease;
}

.diary-prosemirror [data-habit-remove]:hover {
  color: #9a514a;
  background: #f8eae6;
  transform: scale(1.06);
}

.diary-prosemirror [data-habit-mark]:hover [data-habit-popover],
.diary-prosemirror [data-habit-mark]:focus-within [data-habit-popover] {
  display: inline-flex;
}

.diary-prosemirror ul {
  padding-left: 24px;
}

/* Core CSS required for Ionic components to work properly */
@import "@ionic/angular/css/core.css";

/* Basic CSS for apps built with Ionic */
@import "@ionic/angular/css/normalize.css";
@import "@ionic/angular/css/structure.css";
@import "@ionic/angular/css/typography.css";
@import "@ionic/angular/css/display.css";

/* Optional CSS utils that can be commented out */
@import "@ionic/angular/css/padding.css";
@import "@ionic/angular/css/float-elements.css";
@import "@ionic/angular/css/text-alignment.css";
@import "@ionic/angular/css/text-transformation.css";
@import "@ionic/angular/css/flex-utils.css";

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* @import "@ionic/angular/css/palettes/dark.always.css"; */
/* @import "@ionic/angular/css/palettes/dark.class.css"; */
@import "@ionic/angular/css/palettes/dark.system.css";

.test-container {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
}

.standart-box {
    border: 1px solid black;
    border-radius: 8px;
    padding: 10px;
    background-color: black;
}

.standart-box.align-center {
    display: flex;
    justify-content: center;
    align-items: center;
}

.align-center{
    display: flex;
    justify-content: center;
    align-items: center;
    
}
```

