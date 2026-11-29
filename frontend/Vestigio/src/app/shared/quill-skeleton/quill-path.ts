/**
 * Tipos e gerador de traços do skeleton "caneta de pena".
 * Este arquivo não depende de Angular: é só matemática de curvas.
 */

export type QuillVariant = 'diary-card' | 'page-card' | 'paper' | 'panel';

/** loading = escrevendo | done = dados chegaram, termina a escrita | error = sai rápido */
export type QuillLoadState = 'loading' | 'done' | 'error';

export interface QuillInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface QuillGeometry {
  /** Área (em px, dentro do bloco) onde a caneta escreve. */
  inset: QuillInset;
  /** Distância vertical entre as linhas de escrita. */
  gap: number;
  /** Altura aproximada das ondas (as "letras"). */
  amplitude: number;
}

/**
 * Onde a caneta escreve em cada tipo de bloco.
 * Para criar uma variante nova, adicione um `case` aqui e o bloco visual no SCSS.
 */
export function geometryFor(variant: QuillVariant, width: number): QuillGeometry {
  const compact = width < 520;
  switch (variant) {
    case 'diary-card':
      return { inset: { top: 30, right: 26, bottom: 30, left: 24 }, gap: compact ? 30 : 34, amplitude: 8 };
    case 'page-card':
      return { inset: { top: 30, right: 36, bottom: 28, left: compact ? 52 : 64 }, gap: 30, amplitude: 7.5 };
    case 'paper':
      return compact
        ? { inset: { top: 150, right: 22, bottom: 56, left: 44 }, gap: 36, amplitude: 9 }
        : { inset: { top: 170, right: 72, bottom: 64, left: 72 }, gap: 38, amplitude: 10 };
    case 'panel':
    default:
      return { inset: { top: 34, right: 32, bottom: 34, left: 32 }, gap: 36, amplitude: 9 };
  }
}

/** Gerador pseudoaleatório determinístico: mesmo seed = mesma "caligrafia" (sem tremer ao redimensionar). */
function createRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (value: number): string => value.toFixed(1);

/** Linha de escrita regular: ondulação baixa, curvas contínuas e espaços de palavra consistentes. */
function writeLine(x0: number, y: number, width: number, amplitude: number, random: () => number): string {
  const end = x0 + width;
  const waveHeight = amplitude * 0.27;
  const period = 17;
  const phase = random() * Math.PI * 2;
  const points: { x: number; y: number }[] = [];
  const step = 10;

  for (let x = x0; x < end; x += step) {
    const relativeX = x - x0;
    const subtleVariation = 1 + Math.sin(relativeX / 115 + phase) * 0.1;
    const wave = Math.sin((relativeX / period) * Math.PI * 2 + phase) * waveHeight * subtleVariation;
    const longFlow = Math.sin((relativeX / 72) * Math.PI * 2 + phase * 0.35) * waveHeight * 0.16;
    points.push({ x, y: y + wave + longFlow });
  }
  points.push({ x: end, y: y + Math.sin((width / period) * Math.PI * 2 + phase) * waveHeight });

  // Curvas Bézier com controle pelas tangentes: evita quinas e mantém o traço fluido.
  let d = `M${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i];
    const next = points[i + 1];
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 2)];
    const span = next.x - current.x;
    const tangentCurrent = (next.y - before.y) / (next.x - before.x || 1);
    const tangentNext = (after.y - current.y) / (after.x - current.x || 1);
    d += ` C${f(current.x + span / 3)} ${f(current.y + tangentCurrent * span / 3)}`
      + ` ${f(next.x - span / 3)} ${f(next.y - tangentNext * span / 3)} ${f(next.x)} ${f(next.y)}`;
  }

  return d;
}

/** Devolve um `d` de SVG por linha de escrita, já dimensionado para o bloco. */
export function buildLines(width: number, height: number, geometry: QuillGeometry, seed: number): string[] {
  const { inset, gap, amplitude } = geometry;
  const areaWidth = width - inset.left - inset.right;
  if (areaWidth < 60) return [];

  const baselines: number[] = [];
  for (let y = inset.top + gap * 0.5; y <= height - inset.bottom && baselines.length < 16; y += gap) {
    baselines.push(y);
  }
  if (!baselines.length) return [];

  const random = createRandom(seed);
  return baselines.map((y, row) => {
    const isLast = row === baselines.length - 1;
    const fraction = baselines.length === 1
      ? 0.7 + random() * 0.25
      : isLast
        ? 0.35 + random() * 0.3
        : 0.82 + random() * 0.18;
    return writeLine(inset.left, y, areaWidth * fraction, amplitude, random);
  });
}
