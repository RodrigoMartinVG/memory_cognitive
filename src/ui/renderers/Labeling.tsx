import { useEffect, useMemo, useState } from "react";
import { Button, Group, Paper, Stack, Text } from "@mantine/core";
import type { LabelingExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

/**
 * Etiquetado: cada elemento recibe una etiqueta de un conjunto compartido. Cada
 * elemento se muestra con el juego de etiquetas como botones (recuperación
 * activa, táctil y accesible). Varios elementos pueden compartir etiqueta.
 */
export function Labeling({ exercise, submitted, onChange }: RendererProps<LabelingExercise>) {
  // Etiquetas barajadas una vez por intento (mismo orden para todos los items).
  const labels = useMemo(() => shuffle(exercise.labels), [exercise]);
  const [assignment, setAssignment] = useState<ReadonlyMap<string, string>>(new Map());

  useEffect(() => {
    const complete = exercise.items.every((item) => assignment.has(item.id));
    onChange(complete ? Object.fromEntries(assignment) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment]);

  function assign(itemId: string, labelId: string): void {
    if (submitted) return;
    setAssignment((prev) => new Map(prev).set(itemId, labelId));
  }

  function variantFor(
    itemId: string,
    labelId: string,
    correctLabelId: string,
  ): { variant: string; color?: string } {
    const selected = assignment.get(itemId) === labelId;
    if (!submitted) return selected ? { variant: "filled" } : { variant: "default" };
    if (labelId === correctLabelId) return { variant: "light", color: "green" };
    if (selected) return { variant: "light", color: "red" };
    return { variant: "default" };
  }

  return (
    <Stack gap="xs">
      {exercise.items.map((item) => (
        <Paper key={item.id} withBorder p="sm" radius="md">
          <Group justify="space-between" wrap="wrap" gap="sm">
            <Text fw={500}>
              <MathText>{item.content}</MathText>
            </Text>
            <Group gap="xs">
              {labels.map((label) => {
                const { variant, color } = variantFor(item.id, label.id, item.labelId);
                return (
                  <Button
                    key={label.id}
                    size="compact-sm"
                    variant={variant}
                    {...(color ? { color } : {})}
                    onClick={() => assign(item.id, label.id)}
                    style={submitted ? { pointerEvents: "none" } : undefined}
                  >
                    <MathText>{label.content}</MathText>
                  </Button>
                );
              })}
            </Group>
          </Group>
        </Paper>
      ))}
    </Stack>
  );
}
