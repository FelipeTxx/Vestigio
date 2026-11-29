import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';
import { QuillLoadState, QuillVariant, buildLines, geometryFor } from './quill-path';

/** Teto da simulação quando não há progresso real: a caneta nunca "chega" sozinha. */
const AUTO_CEILING = 0.9;
/** Velocidade fixa enquanto aguarda a resposta, para não desacelerar perto do teto. */
const AUTO_RATE = 0.12;
/** Teto quando o pai informa progresso real: só o estado 'done' libera os últimos 4%. */
const REAL_CEILING = 0.96;
/** Suavização do progresso exibido (1/s). */
const FOLLOW_LOADING = 6;
const FOLLOW_DONE = 150;
/** Pausa com a caneta no fim e duração do esmaecer. */
const HOLD_MS = 0;
const LEAVE_MS = 60;

interface CardRuntime {
  el: HTMLElement;
  svg: SVGSVGElement | null;
  ink: SVGPathElement[];
  lens: number[];
  cum: number[];
  applied: number[];
  total: number;
  pen: SVGGElement | null;
  penX: number;
  penY: number;
  penRot: number;
  penReady: boolean;
}

const PEN_MARKUP = `
<g class="qs-pen" style="opacity:0;transition:opacity 240ms ease;filter:drop-shadow(0 3px 4px rgba(54,68,56,.18))">
  <path d="M0 0 L4 -6 C10 -22 30 -44 58 -62 C52 -42 44 -28 30 -18 C22 -12 12 -8 6 -4 Z"
        style="fill:#fffefa;stroke:#718d75;stroke-width:1.2;stroke-linejoin:round"/>
  <path d="M0 0 C14 -16 32 -38 56 -60" style="fill:none;stroke:#718d75;stroke-width:1.2;stroke-linecap:round"/>
  <path d="M14 -12 C26 -20 38 -34 46 -50" style="fill:none;stroke:#b7c9b8;stroke-width:.9;stroke-linecap:round"/>
  <circle r="1.7" style="fill:var(--qs-ink,#8faf92)"/>
</g>`;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

@Component({
  selector: 'app-quill-skeleton',
  templateUrl: './quill-skeleton.component.html',
  styleUrls: ['./quill-skeleton.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class QuillSkeletonComponent implements OnChanges, AfterViewInit, OnDestroy {
  /** Qual bloco o skeleton imita (cor, borda, raio, altura mínima). */
  @Input() variant: QuillVariant = 'page-card';
  /** Quantos blocos. A caneta escreve um por vez, em sequência. */
  @Input() count = 1;
  /** Estado do carregamento controlado pelo pai. */
  @Input() state: QuillLoadState = 'loading';
  /** Progresso real (0..1). Se null, usa a simulação suave. */
  @Input() progress: number | null = null;
  /** Envolve cada bloco com o "ponto" da trilha (roadmap) da listagem de páginas. */
  @Input() roadmap = false;
  /** Cor de acento por bloco (ex.: cor do diário). */
  @Input() accents: string[] = [];
  /** Sobrescreve a altura mínima do bloco (ex.: '420px'). */
  @Input() minHeight: string | null = null;
  /** Evita "piscar": só aparece se o carregamento durar mais que isso. */
  @Input() delayMs = 120;
  @Input() seed = 7;
  /** Texto lido por leitores de tela. */
  @Input() label = 'Carregando…';
  /** Emitido quando o skeleton terminou de sair: aí o pai troca pelo conteúdo real. */
  @Output() finished = new EventEmitter<void>();

  slots: number[] = [0];

  private ready = false;
  private reduced = false;
  private visible = false;
  private leaving = false;
  private cards: HTMLElement[] = [];
  private rt: CardRuntime[] = [];
  private observer: ResizeObserver | null = null;
  private raf = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private startedAt = 0;
  private last = 0;
  private target = 0;
  private shown = 0;

  constructor(private host: ElementRef<HTMLElement>, private zone: NgZone) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['count']) {
      this.slots = Array.from({ length: Math.max(1, Math.floor(this.count)) }, (_, index) => index);
      if (this.ready) this.scheduleCardRefresh();
    }
    if (this.ready && changes['state']) this.onStateChange();
  }

  ngAfterViewInit(): void {
    this.ready = true;
    this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.zone.runOutsideAngular(() => {
      this.refreshCards();

      this.startedAt = performance.now();
      this.last = this.startedAt;

      if (this.reduced) {
        this.reveal();
        this.onStateChange();
      } else {
        this.raf = requestAnimationFrame(this.tick);
      }
    });
  }

  /** Atualiza os elementos medidos quando o número de itens chega da API. */
  private scheduleCardRefresh(): void {
    this.timers.push(setTimeout(() => this.zone.runOutsideAngular(() => {
      if (!this.ready) return;
      this.refreshCards();
      this.last = performance.now();
      if (this.state !== 'loading') this.target = 1;
      this.render(0);
    }), 0));
  }

  private refreshCards(): void {
    this.observer?.disconnect();
    this.cards = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.qs-card'));
    this.rt = this.cards.map(el => ({
      el, svg: el.querySelector('svg'), ink: [], lens: [], cum: [], applied: [], total: 0,
      pen: null, penX: 0, penY: 0, penRot: 0, penReady: false,
    }));
    this.observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const index = this.rt.findIndex(runtime => runtime.el === entry.target);
        if (index >= 0) this.rebuild(this.rt[index], index);
      }
    });
    this.cards.forEach((el, index) => {
      this.observer!.observe(el);
      this.rebuild(this.rt[index], index);
    });
  }

  ngOnDestroy(): void {
    this.ready = false;
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
    this.timers.forEach(clearTimeout);
  }

  // ---------------------------------------------------------------- estado

  private onStateChange(): void {
    if (this.state === 'error') this.leave(true);
    else if (this.reduced && this.state === 'done') this.leave(true);
  }

  private reveal(): void {
    this.visible = true;
    this.cards.forEach(card => card.classList.remove('qs-pending'));
  }

  private leave(fast: boolean): void {
    if (this.leaving) return;
    this.leaving = true;
    cancelAnimationFrame(this.raf);

    if (!this.visible) {
      this.timers.push(setTimeout(() => this.zone.run(() => this.finished.emit()), 0));
      return;
    }

    const hold = fast ? 0 : HOLD_MS;
    this.timers.push(setTimeout(() => {
      this.cards.forEach(card => {
        card.style.transitionDuration = fast ? '160ms' : '';
        card.classList.add('qs-leaving');
      });
    }, hold));
    this.timers.push(setTimeout(
      () => this.zone.run(() => this.finished.emit()),
      hold + (fast ? 200 : LEAVE_MS),
    ));
  }

  // ---------------------------------------------------------------- loop

  private tick = (now: number): void => {
    this.raf = 0;
    const dt = Math.min(0.064, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const loading = this.state === 'loading';

    if (!this.visible && now - this.startedAt >= this.delayMs) this.reveal();
    if (!this.visible && !loading) {
      this.leave(true); // carregou antes do delay: nem chega a aparecer
      return;
    }

    if (loading) {
      if (this.progress !== null) {
        this.target = Math.max(this.target, Math.min(this.progress, REAL_CEILING));
      } else {
        this.target = Math.min(AUTO_CEILING, this.target + dt * AUTO_RATE);
      }
    } else {
      this.target = 1;
    }

    const follow = loading ? FOLLOW_LOADING : FOLLOW_DONE;
    this.shown += (this.target - this.shown) * (1 - Math.exp(-dt * follow));
    if (!loading && 1 - this.shown < 0.004) this.shown = 1;

    this.render(dt);

    if (this.shown >= 1) {
      this.leave(false);
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  /** Aplica `shown` (0..1, global) ao traço e à caneta. Cada bloco recebe a sua fatia. */
  private render(dt: number): void {
    const count = this.rt.length;
    if (!count) return;
    const active = Math.min(count - 1, Math.floor(this.shown * count));

    this.rt.forEach((r, index) => {
      if (!r.ink.length) return;
      const local = clamp(this.shown * count - index, 0, 1);
      const drawn = local * r.total;

      r.ink.forEach((path, j) => {
        const done = clamp(drawn - r.cum[j], 0, r.lens[j]);
        const offset = r.lens[j] - done;
        if (Math.abs(offset - r.applied[j]) > 0.05) {
          path.style.strokeDashoffset = String(offset);
          r.applied[j] = offset;
        }
      });

      if (!r.pen) return;
      const show = this.visible && index === active && r.total > 0;
      r.pen.style.opacity = show ? '1' : '0';
      if (!show) return;

      let line = 0;
      for (let j = r.ink.length - 1; j >= 0; j--) {
        if (drawn >= r.cum[j]) { line = j; break; }
      }
      const point = r.ink[line].getPointAtLength(clamp(drawn - r.cum[line], 0, r.lens[line]));

      if (!r.penReady) {
        r.penX = point.x;
        r.penY = point.y;
        r.penReady = true;
      } else {
        const distance = Math.hypot(point.x - r.penX, point.y - r.penY);
        const k = 1 - Math.exp(-dt * (distance > 30 ? 9 : 28)); // desliza suave entre linhas
        const vy = point.y - r.penY;
        r.penX += (point.x - r.penX) * k;
        r.penY += (point.y - r.penY) * k;
        r.penRot += (clamp(vy * 0.5, -6, 6) - r.penRot) * (1 - Math.exp(-dt * 10));
      }
      r.pen.setAttribute('transform',
        `translate(${r.penX.toFixed(2)} ${r.penY.toFixed(2)}) rotate(${r.penRot.toFixed(2)})`);
    });
  }

  // ---------------------------------------------------------------- geometria

  /** (Re)desenha os traços de um bloco para o tamanho atual dele. */
  private rebuild(r: CardRuntime, index: number): void {
    const width = r.el.clientWidth;
    const height = r.el.clientHeight;
    if (!r.svg || !width || !height) return;

    const lines = buildLines(width, height, geometryFor(this.variant, width), this.seed + index * 13);
    const style = 'fill:none;stroke:var(--qs-ink,#8faf92);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round';
    const guide = lines.map(d => `<path d="${d}" style="${style}" opacity="${this.reduced ? 0.3 : 0.16}"/>`).join('');
    const ink = this.reduced ? '' : lines.map(d => `<path class="qs-ink" d="${d}" style="${style}" opacity="0.9"/>`).join('');
    r.svg.innerHTML = guide + ink + (this.reduced ? '' : PEN_MARKUP);

    r.ink = Array.from(r.svg.querySelectorAll<SVGPathElement>('path.qs-ink'));
    r.lens = r.ink.map(path => path.getTotalLength());
    r.cum = [];
    let sum = 0;
    r.lens.forEach(length => { r.cum.push(sum); sum += length; });
    r.total = sum;
    r.ink.forEach((path, j) => {
      path.style.strokeDasharray = String(r.lens[j]);
      path.style.strokeDashoffset = String(r.lens[j]);
    });
    r.applied = r.lens.slice();
    r.pen = r.svg.querySelector<SVGGElement>('.qs-pen');
    r.penReady = false;
    this.render(0);
  }
}
