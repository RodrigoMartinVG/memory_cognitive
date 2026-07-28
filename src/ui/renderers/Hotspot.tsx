import { useEffect, useMemo, useState } from "react";
import { Button, Group, Stack } from "@mantine/core";
import type { HotspotExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { FigureView } from "../FigureView.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

/**
 * Etiquetar puntos sobre un diagrama. El SVG se renderiza vía `<img data:...>`
 * (aislado: un SVG subido no ejecuta scripts) y los puntos se superponen en
 * coordenadas fraccionarias. Se elige una etiqueta de la paleta y se toca el
 * punto para asignarla (patrón de selección, táctil y accesible).
 */
export function Hotspot({ exercise, submitted, onChange }: RendererProps<HotspotExercise>) {
  const [assignment, setAssignment] = useState<ReadonlyMap<string, string>>(new Map());
  const [activeLabel, setActiveLabel] = useState<string | null>(null);

  const src = useMemo(
    () => (exercise.svg ? `data:image/svg+xml;utf8,${encodeURIComponent(exercise.svg)}` : null),
    [exercise.svg],
  );
  const labelById = useMemo(
    () => new Map(exercise.labels.map((l) => [l.id, l.content])),
    [exercise.labels],
  );
  // Paleta de etiquetas barajada una vez por intento.
  const labels = useMemo(() => shuffle(exercise.labels), [exercise]);

  useEffect(() => {
    const complete = exercise.targets.every((t) => assignment.has(t.id));
    onChange(complete ? Object.fromEntries(assignment) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment]);

  function assign(targetId: string): void {
    if (submitted || activeLabel === null) return;
    setAssignment((prev) => new Map(prev).set(targetId, activeLabel));
  }

  function markerColor(targetId: string, correctLabelId: string): string {
    if (!submitted) return assignment.has(targetId) ? "var(--mantine-primary-color-filled)" : "var(--mantine-color-body)";
    return assignment.get(targetId) === correctLabelId
      ? "var(--mantine-color-green-6)"
      : "var(--mantine-color-red-6)";
  }

  return (
    <Stack gap="md">
      <div
        style={{
          position: "relative",
          width: "100%",
          lineHeight: 0,
          ...(exercise.figure ? { maxWidth: 460, margin: "0 auto" } : {}),
        }}
      >
        {exercise.figure ? (
          <FigureView figure={exercise.figure} />
        ) : src ? (
          <img
            src={src}
            alt="Diagrama"
            style={{ width: "100%", display: "block", borderRadius: "var(--mantine-radius-md)" }}
          />
        ) : null}
        {exercise.targets.map((target) => {
          const assigned = assignment.get(target.id);
          return (
            <button
              key={target.id}
              type="button"
              onClick={() => assign(target.id)}
              disabled={submitted}
              style={{
                position: "absolute",
                left: `${target.x * 100}%`,
                top: `${target.y * 100}%`,
                transform: "translate(-50%, -50%)",
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: assigned ? "2px 8px" : 0,
                minWidth: 20,
                minHeight: 20,
                borderRadius: 999,
                border: `2px solid ${markerColor(target.id, target.labelId)}`,
                background: assigned ? "var(--mantine-color-body)" : markerColor(target.id, target.labelId),
                color: "var(--mantine-color-text)",
                fontSize: "0.8rem",
                cursor: submitted ? "default" : "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {assigned ? <MathText>{labelById.get(assigned) ?? ""}</MathText> : null}
            </button>
          );
        })}
      </div>

      {!submitted && (
        <Group gap="xs">
          {labels.map((label) => (
            <Button
              key={label.id}
              size="compact-sm"
              variant={activeLabel === label.id ? "filled" : "default"}
              onClick={() => setActiveLabel((prev) => (prev === label.id ? null : label.id))}
            >
              <MathText>{label.content}</MathText>
            </Button>
          ))}
        </Group>
      )}
    </Stack>
  );
}
