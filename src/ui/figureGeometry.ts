import type { Figure } from "../core/format/index.ts";

/** Dimensiones del viewBox de las gráficas (compartidas por FigureView y overlays). */
export const FW = 360;
export const FH = 280;
export const FPAD = 22;

export interface FigureTransform {
  /** Coordenada de datos → coordenada del viewBox (0..FW, 0..FH). */
  toPx(x: number, y: number): [number, number];
  /** Coordenada de datos → fracción 0..1 del contenedor (para overlays absolutos). */
  toFrac(x: number, y: number): [number, number];
  /** Fracción 0..1 del contenedor → coordenada de datos. */
  fromFrac(fx: number, fy: number): [number, number];
  readonly xRange: readonly [number, number];
  readonly yRange: readonly [number, number];
}

/**
 * Escala uniforme y centrada (los círculos se ven redondos). La misma para el
 * dibujo (`FigureView`) y para las capas interactivas superpuestas (hotspot,
 * `graph_point`), de modo que todo queda alineado.
 */
export function figureTransform(figure: Figure): FigureTransform {
  const [xMin, xMax] = figure.xRange;
  const [yMin, yMax] = figure.yRange;
  const xSpan = Math.max(1e-9, xMax - xMin);
  const ySpan = Math.max(1e-9, yMax - yMin);
  const innerW = FW - 2 * FPAD;
  const innerH = FH - 2 * FPAD;
  const scale = Math.min(innerW / xSpan, innerH / ySpan);
  const offX = FPAD + (innerW - xSpan * scale) / 2;
  const offY = FPAD + (innerH - ySpan * scale) / 2;

  const pxX = (x: number): number => offX + (x - xMin) * scale;
  const pxY = (y: number): number => offY + (yMax - y) * scale;

  return {
    toPx: (x, y) => [pxX(x), pxY(y)],
    toFrac: (x, y) => [pxX(x) / FW, pxY(y) / FH],
    fromFrac: (fx, fy) => [xMin + (fx * FW - offX) / scale, yMax - (fy * FH - offY) / scale],
    xRange: [xMin, xMax],
    yRange: [yMin, yMax],
  };
}
