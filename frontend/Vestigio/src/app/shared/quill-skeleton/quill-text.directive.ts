import { Directive, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, Renderer2, SimpleChanges, NgZone } from '@angular/core';

@Directive({
  selector: '[quillText]',
  standalone: false,
})
export class QuillTextDirective implements OnChanges, OnDestroy {
  @Input() quillText: string | null = '';
  @Input() quillTextWaiting = false;
  @Input() quillTextHtml = false;
  @Input() quillTextDuration = 250;
  @Output() quillTextFinished = new EventEmitter<void>();

  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private element: ElementRef<HTMLElement>,
    private renderer: Renderer2,
    private zone: NgZone,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (this.quillTextWaiting) {
      this.cancelAnimation();
      this.showInkDip();
      return;
    }

    if (changes['quillText'] || changes['quillTextWaiting'] || changes['quillTextHtml']) {
      this.writeText(this.quillTextHtml ? htmlToPlainText(this.quillText ?? '') : (this.quillText ?? ''));
    }
  }

  ngOnDestroy(): void {
    this.cancelAnimation();
  }

  private showInkDip(): void {
    const host = this.element.nativeElement;
    this.renderer.setProperty(host, 'textContent', '');
    this.renderer.removeAttribute(host, 'aria-label');

    const pen = this.renderer.createElement('span');
    this.renderer.addClass(pen, 'qwt-pen');
    this.renderer.setAttribute(pen, 'aria-hidden', 'true');
    this.renderer.setProperty(pen, 'textContent', '✒');
    this.renderer.appendChild(host, pen);

    const ink = this.renderer.createElement('span');
    this.renderer.addClass(ink, 'qwt-ink');
    this.renderer.setAttribute(ink, 'aria-hidden', 'true');
    this.renderer.appendChild(host, ink);
  }

  private writeText(value: string): void {
    this.cancelAnimation();
    const host = this.element.nativeElement;
    this.renderer.setProperty(host, 'textContent', '');
    this.renderer.setAttribute(host, 'aria-label', value);

    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.renderer.setProperty(host, 'textContent', value);
      this.zone.run(() => this.quillTextFinished.emit());
      return;
    }

    const text = this.renderer.createElement('span');
    this.renderer.addClass(text, 'qwt-written');
    this.renderer.appendChild(host, text);
    const cursor = this.renderer.createElement('span');
    this.renderer.addClass(cursor, 'qwt-cursor');
    this.renderer.setAttribute(cursor, 'aria-hidden', 'true');
    this.renderer.setProperty(cursor, 'textContent', '▏');
    this.renderer.appendChild(host, cursor);

    const started = performance.now();
    const duration = Math.max(250, this.quillTextDuration);
    let previousLength = -1;
    this.zone.runOutsideAngular(() => {
      this.timer = setInterval(() => {
        const progress = Math.min(1, (performance.now() - started) / duration);
        const visibleLength = progress === 1 ? value.length : Math.floor(value.length * progress);
        if (visibleLength !== previousLength) {
          previousLength = visibleLength;
          this.renderer.setProperty(text, 'textContent', value.slice(0, visibleLength));
        }
        if (progress < 1) return;

        this.cancelAnimation();
        this.renderer.setProperty(text, 'textContent', value);
        this.renderer.removeChild(host, cursor);
        this.zone.run(() => this.quillTextFinished.emit());
      }, 16);
    });
  }

  private cancelAnimation(): void {
    if (this.timer === null) return;
    clearInterval(this.timer);
    this.timer = null;
  }
}

export function htmlToPlainText(html: string): string {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  parsed.body.querySelectorAll('[data-habit-popover], [data-habit-label], [data-habit-remove]')
    .forEach(element => element.remove());
  parsed.body.querySelectorAll('br').forEach(element => element.replaceWith('\n'));
  parsed.body.querySelectorAll('p, h1, h2, li, blockquote').forEach(element => element.append('\n'));
  return (parsed.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}
