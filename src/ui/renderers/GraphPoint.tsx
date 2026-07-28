import { useEffect, useMemo, useRef, useState } from "react";
import { Stack, Text } from "@mantine/core";
import type { GraphPointExercise } from "../../core/format/index.ts";
import { FigureView } from "../FigureView.tsx";
import { figureTransform } from "../figureGeometry.ts";
import type { RendererProps } from "./types.ts";

type XY = readonly [number, number];

/**
 * Figura interactiva: se **arrastran** puntos sobre el plano (el `figure` es el
 * fondo y sistema de coordenadas) hasta colocarlos donde corresponde. Se corrige
 * por posición con tolerancia. Arrastre nativo con `pointer capture` (táctil y ratón).
 */
export function GraphPoint({ exercise, submitted, onChange }: RendererProps<GraphPointExercise>) {
  const figure = exercise.figure!;
  const t = useMemo(() => figureTransform(figure), [figure]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [positions, setPositions] = useState<ReadonlyMap<string, XY>>(
    () => new Map(exercise.points.map((p) => [p.id, p.start ?? ([0, 0] as XY)])),
  );

  useEffect(() => {
    onChange(Object.fromEntries(positions));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positions]);

  function moveTo(id: string, clientX: number, clientY: number): void {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const fx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const fy = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const [dx, dy] = t.fromFrac(fx, fy);
    const x = Math.min(t.xRange[1], Math.max(t.xRange[0], dx));
    const y = Math.min(t.yRange[1], Math.max(t.yRange[0], dy));
    setPositions((prev) => new Map(prev).set(id, [Number(x.toFixed(3)), Number(y.toFixed(3))]));
  }

  function pointColor(id: string, target: XY, tolerance: number | undefined): string {
    if (!submitted) return active === id ? "var(--mantine-primary-color-filled)" : "var(--mantine-color-blue-6)";
    const pos = positions.get(id)!;
    const ok = Math.hypot(pos[0] - target[0], pos[1] - target[1]) <= (tolerance ?? 0.5);
    return ok ? "var(--mantine-color-green-6)" : "var(--mantine-color-red-6)";
  }

  return (
    <Stack gap="sm">
      {!submitted && (
        <Text size="xs" c="dimmed">
          Arrastra cada punto hasta su posición correcta.
        </Text>
      )}
      <div
        ref={containerRef}
        style={{ position: "relative", width: "100%", maxWidth: 460, margin: "0 auto", lineHeight: 0, touchAction: "none" }}
      >
        <FigureView figure={figure} />

        {/* Posición objetivo (se muestra al comprobar). */}
        {submitted &&
          exercise.points.map((p) => {
            const [fx, fy] = t.toFrac(p.target[0], p.target[1]);
            return (
              <span
                key={`target-${p.id}`}
                aria-hidden
                style={{
                  position: "absolute",
                  left: `${fx * 100}%`,
                  top: `${fy * 100}%`,
                  transform: "translate(-50%, -50%)",
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  border: "2px dashed var(--mantine-color-green-6)",
                }}
              />
            );
          })}

        {exercise.points.map((p) => {
          const pos = positions.get(p.id) ?? p.target;
          const [fx, fy] = t.toFrac(pos[0], pos[1]);
          return (
            <div
              key={p.id}
              onPointerDown={(e) => {
                if (submitted) return;
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
                setActive(p.id);
                moveTo(p.id, e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (submitted || active !== p.id) return;
                moveTo(p.id, e.clientX, e.clientY);
              }}
              onPointerUp={() => setActive(null)}
              style={{
                position: "absolute",
                left: `${fx * 100}%`,
                top: `${fy * 100}%`,
                transform: "translate(-50%, -50%)",
                display: "flex",
                alignItems: "center",
                gap: 5,
                cursor: submitted ? "default" : "grab",
                touchAction: "none",
              }}
            >
              <span
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 999,
                  background: pointColor(p.id, p.target, p.tolerance),
                  border: "2px solid var(--mantine-color-body)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                }}
              />
              {p.label && (
                <span style={{ fontSize: "0.8rem", color: "var(--mantine-color-text)", whiteSpace: "nowrap" }}>
                  {p.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Stack>
  );
}
