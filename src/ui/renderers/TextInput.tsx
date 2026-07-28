import { useEffect, useState } from "react";
import { Stack, Text, TextInput as MantineTextInput } from "@mantine/core";
import { gradeTextInput, type TextInputExercise } from "../../core/format/index.ts";
import type { RendererProps } from "./types.ts";

/**
 * Respuesta de texto libre: se escribe y se compara (normalizando) con las
 * variantes aceptadas. Tras comprobar, marca acierto/error y, si falla, muestra
 * la respuesta esperada.
 */
export function TextInput({ exercise, submitted, onChange }: RendererProps<TextInputExercise>) {
  const [value, setValue] = useState("");

  useEffect(() => {
    onChange(value.trim().length > 0 ? value : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const correct = submitted ? gradeTextInput(exercise, value) : null;

  return (
    <Stack gap="xs">
      <MantineTextInput
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        readOnly={submitted}
        placeholder="Escribe tu respuesta…"
        error={correct === false}
        {...(correct === true
          ? { styles: { input: { borderColor: "var(--mantine-color-green-6)" } } }
          : {})}
      />
      {correct === false && (
        <Text size="sm" c="dimmed">
          Respuesta esperada: {exercise.answers[0]}
        </Text>
      )}
    </Stack>
  );
}
