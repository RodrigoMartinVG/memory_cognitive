import { useEffect, useState } from "react";
import { NumberInput, Stack, Text } from "@mantine/core";
import { gradeNumeric, type NumericExercise } from "../../core/format/index.ts";
import type { RendererProps } from "./types.ts";

/**
 * Respuesta numérica con tolerancia. Reporta el número (o `null` si el campo
 * está vacío / no es un número). Tras comprobar, marca acierto/error y muestra
 * la respuesta esperada si falla.
 */
export function Numeric({ exercise, submitted, onChange }: RendererProps<NumericExercise>) {
  const [value, setValue] = useState<number | string>("");

  const numeric = typeof value === "number" && Number.isFinite(value) ? value : null;

  useEffect(() => {
    onChange(numeric);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numeric]);

  const correct = submitted && numeric !== null ? gradeNumeric(exercise, numeric) : submitted ? false : null;

  return (
    <Stack gap="xs">
      <NumberInput
        value={value}
        onChange={setValue}
        readOnly={submitted}
        placeholder="Tu respuesta…"
        hideControls
        {...(exercise.unit ? { rightSection: <Text size="sm" c="dimmed" pr="xs">{exercise.unit}</Text> } : {})}
        error={correct === false}
        {...(correct === true
          ? { styles: { input: { borderColor: "var(--mantine-color-green-6)" } } }
          : {})}
      />
      {correct === false && (
        <Text size="sm" c="dimmed">
          Respuesta esperada: {exercise.answer}
          {exercise.unit ? ` ${exercise.unit}` : ""}
          {exercise.tolerance ? ` (± ${exercise.tolerance})` : ""}
        </Text>
      )}
    </Stack>
  );
}
