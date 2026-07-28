import { useMemo } from "react";
import type { Figure } from "../core/format/index.ts";
import { compileExpr } from "../core/plot/expr.ts";
import { FH, FW, figureTransform } from "./figureGeometry.ts";

type Pt = readonly [number, number];

interface FigureViewProps {
  readonly figure: Figure;
}

const W = FW;
const H = FH;

/** Orden categórico fijo para series sin color explícito (nombres de Mantine). */
const SERIES_ORDER = ["blue", "orange", "teal", "grape", "red", "green"];

/** Resuelve un color: nombre de Mantine → variable de tema; si no, se usa tal cual. */
function resolveColor(color: string, shade = 6): string {
  return /^[a-z]+$/.test(color) ? `var(--mantine-color-${color}-${shade})` : color;
}

function niceStep(span: number): number {
  const raw = span / 8;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / pow;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * pow;
}

/**
 * Plano cartesiano declarativo (datos, no fórmulas). Escala uniforme y centrada
 * (los círculos se ven redondos). Ejes y rejilla recesivos; series como
 * polilíneas; segmentos para asíntotas/ejes; marcadores para focos/vértices.
 */
export function FigureView({ figure }: FigureViewProps) {
  const t = useMemo(() => figureTransform(figure), [figure]);
  const [xMin, xMax] = t.xRange;
  const [yMin, yMax] = t.yRange;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  const px = (x: number): number => t.toPx(x, 0)[0];
  const py = (y: number): number => t.toPx(0, y)[1];
  const step = niceStep(Math.max(xSpan, ySpan));

  const gridLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  if (figure.grid !== false) {
    for (let x = Math.ceil(xMin / step) * step; x <= xMax + 1e-9; x += step) {
      gridLines.push({ x1: px(x), y1: py(yMin), x2: px(x), y2: py(yMax) });
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax + 1e-9; y += step) {
      gridLines.push({ x1: px(xMin), y1: py(y), x2: px(xMax), y2: py(y) });
    }
  }

  // Resuelve una serie a puntos, muestreando `fn` si no hay `points`. `null` marca
  // una ruptura (asíntota o fuera de rango) para no dibujar una línea espuria.
  const resolveSeries = (serie: NonNullable<Figure["series"]>[number]): (Pt | null)[] => {
    if (serie.points) return serie.points;
    let f: (x: number) => number;
    try {
      f = compileExpr(serie.fn!);
    } catch {
      return [];
    }
    const [dMin, dMax] = serie.domain ?? [xMin, xMax];
    const n = serie.samples ?? 140;
    const out: (Pt | null)[] = [];
    for (let i = 0; i <= n; i++) {
      const x = dMin + ((dMax - dMin) * i) / n;
      const y = f(x);
      out.push(!Number.isFinite(y) || y < yMin - ySpan || y > yMax + ySpan ? null : [x, y]);
    }
    return out;
  };

  const seriesPath = (points: readonly (Pt | null)[], closed?: boolean): string => {
    let d = "";
    let penDown = false;
    for (const p of points) {
      if (p === null) {
        penDown = false;
        continue;
      }
      d += `${penDown ? "L" : "M"}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)} `;
      penDown = true;
    }
    return (d.trim() + (closed ? " Z" : "")).trim();
  };

  const axisX = yMin <= 0 && yMax >= 0 ? py(0) : null;
  const axisY = xMin <= 0 && xMax >= 0 ? px(0) : null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="auto"
      role="img"
      aria-label="Gráfica"
      style={{ maxWidth: 460 }}
    >
      {gridLines.map((l, i) => (
        <line key={`g${i}`} {...l} stroke="var(--mantine-color-default-border)" strokeWidth={0.5} />
      ))}

      {axisX !== null && (
        <line x1={px(xMin)} x2={px(xMax)} y1={axisX} y2={axisX} stroke="var(--mantine-color-dimmed)" strokeWidth={1} />
      )}
      {axisY !== null && (
        <line x1={axisY} x2={axisY} y1={py(yMin)} y2={py(yMax)} stroke="var(--mantine-color-dimmed)" strokeWidth={1} />
      )}

      {(figure.lines ?? []).map((line, i) => (
        <line
          key={`l${i}`}
          x1={px(line.from[0])}
          y1={py(line.from[1])}
          x2={px(line.to[0])}
          y2={py(line.to[1])}
          stroke={resolveColor(line.color ?? "gray")}
          strokeWidth={1.5}
          strokeDasharray={line.dashed ? "5 4" : undefined}
        />
      ))}

      {(figure.series ?? []).map((s, i) => (
        <path
          key={`s${i}`}
          d={seriesPath(resolveSeries(s), s.points ? s.closed : false)}
          fill="none"
          stroke={resolveColor(s.color ?? SERIES_ORDER[i % SERIES_ORDER.length]!)}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={s.dashed ? "5 4" : undefined}
        />
      ))}

      {(figure.markers ?? []).map((m, i) => (
        <g key={`m${i}`}>
          <circle
            cx={px(m.x)}
            cy={py(m.y)}
            r={4}
            fill={m.open ? "var(--mantine-color-body)" : resolveColor(m.color ?? "dark")}
            stroke={resolveColor(m.color ?? "dark")}
            strokeWidth={1.5}
          />
          {m.label && (
            <text x={px(m.x) + 7} y={py(m.y) - 6} fontSize={11} fill="var(--mantine-color-text)">
              {m.label}
            </text>
          )}
        </g>
      ))}

      {(figure.labels ?? []).map((lab, i) => (
        <text key={`t${i}`} x={px(lab.x)} y={py(lab.y)} fontSize={11} fill="var(--mantine-color-text)">
          {lab.text}
        </text>
      ))}
    </svg>
  );
}
