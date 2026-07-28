import { useEffect, useState } from "react";
import { Divider, Paper, Stack, Text } from "@mantine/core";
import type { MultiPartExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { FigureView } from "../FigureView.tsx";
import { LeafRenderer } from "./LeafRenderer.tsx";
import type { RendererProps } from "./types.ts";

/**
 * Ejercicio compuesto: contexto común (en el `prompt`, que muestra el
 * `ExercisePlayer`) y varias partes, cada una un ejercicio hoja. Agrega las
 * respuestas de las partes y reporta una respuesta completa solo cuando todas
 * lo están; la corrección (todas correctas) la hace `gradeExercise`.
 */
export function MultiPart({ exercise, submitted, onChange }: RendererProps<MultiPartExercise>) {
  const [answers, setAnswers] = useState<ReadonlyMap<string, unknown>>(new Map());

  useEffect(() => {
    const complete = exercise.parts.every((part) => answers.has(part.id));
    onChange(complete ? Object.fromEntries(answers) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  function handlePartChange(partId: string, value: unknown): void {
    setAnswers((prev) => {
      const next = new Map(prev);
      if (value === null) next.delete(partId);
      else next.set(partId, value);
      return next;
    });
  }

  return (
    <Stack gap="md">
      {exercise.parts.map((part, index) => (
        <Paper key={part.id} withBorder p="md" radius="md">
          <Stack gap="sm">
            <Text fw={500} c="dimmed" size="sm">
              {index + 1}. <MathText>{part.prompt}</MathText>
            </Text>
            <Divider />
            {part.figure && part.type !== "hotspot" && part.type !== "graph_point" && (
              <FigureView figure={part.figure} />
            )}
            <LeafRenderer
              exercise={part}
              submitted={submitted}
              onChange={(value) => handlePartChange(part.id, value)}
              keyboard={false}
            />
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
