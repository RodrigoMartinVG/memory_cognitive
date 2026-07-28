import type { RetentionPoint, ReviewEvent } from "../core/srs/index.ts";

interface RetentionChartProps {
  readonly points: readonly RetentionPoint[];
  readonly events: readonly ReviewEvent[];
  /** Tono del color (nombre de color de Mantine), p. ej. "green". */
  readonly color: string;
}

const W = 320;
const H = 88;
const PAD_X = 6;
const PAD_TOP = 8;
const PAD_BOTTOM = 18;

/**
 * Curva temporal de retención (una serie): la memoria decae tras cada repaso y
 * se refuerza (salta a 1) en cada uno. Línea + área de un solo tono, con una
 * referencia al 50% y marcadores por repaso (verde acierto / rojo fallo).
 */
export function RetentionChart({ points, events, color }: RetentionChartProps) {
  if (points.length < 2) return null;

  const tMin = points[0]!.t;
  const tMax = points[points.length - 1]!.t;
  const span = Math.max(1, tMax - tMin);
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_TOP - PAD_BOTTOM;

  const x = (t: number): number => PAD_X + ((t - tMin) / span) * innerW;
  const y = (r: number): number => PAD_TOP + (1 - r) * innerH;

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.r).toFixed(1)}`).join(" ");
  const area = `${line} L${x(tMax).toFixed(1)},${y(0).toFixed(1)} L${x(tMin).toFixed(1)},${y(0).toFixed(1)} Z`;

  const stroke = `var(--mantine-color-${color}-6)`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="auto" role="img" aria-label="Curva de retención en el tiempo">
      {/* Referencia al 50% */}
      <line
        x1={PAD_X}
        x2={W - PAD_X}
        y1={y(0.5)}
        y2={y(0.5)}
        stroke="var(--mantine-color-default-border)"
        strokeDasharray="3 3"
        strokeWidth={1}
      />
      {/* Base */}
      <line x1={PAD_X} x2={W - PAD_X} y1={y(0)} y2={y(0)} stroke="var(--mantine-color-default-border)" strokeWidth={1} />

      <path d={area} fill={stroke} fillOpacity={0.14} />
      <path d={line} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

      {/* Marcadores de repaso (en la cima, retención = 1). */}
      {events.map((event, i) => (
        <circle
          key={i}
          cx={x(event.at)}
          cy={y(1)}
          r={3.5}
          fill={`var(--mantine-color-${event.correct ? "green" : "red"}-6)`}
          stroke="var(--mantine-color-body)"
          strokeWidth={1.5}
        >
          <title>
            {new Date(event.at).toLocaleDateString()} — {event.correct ? "acierto" : "fallo"}
          </title>
        </circle>
      ))}

      {/* Etiquetas de tiempo. */}
      <text x={PAD_X} y={H - 5} fontSize={9} fill="var(--mantine-color-dimmed)">
        {new Date(tMin).toLocaleDateString()}
      </text>
      <text x={W - PAD_X} y={H - 5} fontSize={9} fill="var(--mantine-color-dimmed)" textAnchor="end">
        ahora
      </text>
      {/* Etiquetas de retención. */}
      <text x={PAD_X} y={y(1) + 3} fontSize={9} fill="var(--mantine-color-dimmed)">
        100%
      </text>
    </svg>
  );
}
