import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Group, Paper, Stack, Text } from "@mantine/core";
import type { DerivationExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

/**
 * Demostración/resolución a dos columnas: cada fila muestra su enunciado y el
 * alumno le asigna una justificación del banco (patrón de selección: se activa
 * una razón y se toca la fila). Las razones pueden repetirse entre filas.
 */
export function Derivation({ exercise, submitted, onChange }: RendererProps<DerivationExercise>) {
  const [assignment, setAssignment] = useState<ReadonlyMap<string, string>>(new Map());
  const [activeJustification, setActiveJustification] = useState<string | null>(null);

  const justificationById = useMemo(
    () => new Map(exercise.justifications.map((j) => [j.id, j.content])),
    [exercise.justifications],
  );
  // Banco de razones barajado una vez por intento.
  const justifications = useMemo(() => shuffle(exercise.justifications), [exercise]);

  useEffect(() => {
    const complete = exercise.rows.every((row) => assignment.has(row.id));
    onChange(complete ? Object.fromEntries(assignment) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment]);

  function assignRow(rowId: string): void {
    if (submitted || activeJustification === null) return;
    setAssignment((prev) => new Map(prev).set(rowId, activeJustification));
  }

  function slot(rowId: string, correctId: string): { variant: string; color?: string } {
    const chosen = assignment.get(rowId);
    if (submitted) {
      return chosen === correctId ? { variant: "light", color: "green" } : { variant: "light", color: "red" };
    }
    return chosen ? { variant: "light" } : { variant: "default" };
  }

  return (
    <Stack gap="md">
      {exercise.goal && (
        <Text size="sm" c="dimmed">
          Meta: <MathText>{exercise.goal}</MathText>
        </Text>
      )}

      <Stack gap="xs">
        {exercise.rows.map((row, index) => {
          const chosen = assignment.get(row.id);
          const { variant, color } = slot(row.id, row.justificationId);
          return (
            <Paper key={row.id} withBorder p="sm" radius="md">
              <Group justify="space-between" wrap="nowrap" gap="sm" align="center">
                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                  <Badge variant="default" size="sm" style={{ flexShrink: 0 }}>
                    {index + 1}
                  </Badge>
                  <Text style={{ minWidth: 0 }}>
                    <MathText>{row.statement}</MathText>
                  </Text>
                </Group>
                <Button
                  variant={variant}
                  {...(color ? { color } : {})}
                  size="compact-sm"
                  onClick={() => assignRow(row.id)}
                  style={{ flexShrink: 0, maxWidth: "45%", ...(submitted ? { pointerEvents: "none" } : {}) }}
                  styles={{ label: { whiteSpace: "normal" } }}
                >
                  {chosen ? <MathText>{justificationById.get(chosen) ?? ""}</MathText> : "elegir razón…"}
                </Button>
              </Group>
            </Paper>
          );
        })}
      </Stack>

      {!submitted && (
        <div>
          <Text size="xs" c="dimmed" mb={6}>
            Elige una razón y toca la fila que justifica:
          </Text>
          <Group gap="xs">
            {justifications.map((justification) => (
              <Button
                key={justification.id}
                size="compact-sm"
                variant={activeJustification === justification.id ? "filled" : "default"}
                onClick={() =>
                  setActiveJustification((prev) =>
                    prev === justification.id ? null : justification.id,
                  )
                }
                styles={{ label: { whiteSpace: "normal" } }}
              >
                <MathText>{justification.content}</MathText>
              </Button>
            ))}
          </Group>
        </div>
      )}
    </Stack>
  );
}
