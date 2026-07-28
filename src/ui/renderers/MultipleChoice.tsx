import { useEffect, useMemo, useState } from "react";
import { Button, Stack, Text } from "@mantine/core";
import type { MultipleChoiceExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

interface MultipleChoiceProps extends RendererProps<MultipleChoiceExercise> {
  /** Atajos de teclado 1–9 (desactivar dentro de multi_part para evitar ambigüedad). */
  readonly keyboard?: boolean;
}

/**
 * Opción múltiple con explicación post-respuesta. Si hay más de una opción
 * correcta, permite selección múltiple; si no, selección única. Con `keyboard`,
 * las teclas 1–9 seleccionan la opción correspondiente.
 */
export function MultipleChoice({ exercise, submitted, onChange, keyboard = false }: MultipleChoiceProps) {
  const multi = exercise.correctOptionIds.length > 1;
  // Orden barajado una vez por intento (se rehace al remontar el ejercicio), para
  // que las opciones no aparezcan siempre en la misma posición.
  const options = useMemo(() => shuffle(exercise.options), [exercise]);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const correctSet = new Set(exercise.correctOptionIds);

  useEffect(() => {
    onChange(selected.size > 0 ? [...selected] : null);
    // onChange se omite a propósito: reportamos solo al cambiar la selección.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  function toggle(optionId: string): void {
    if (submitted) return;
    setSelected((prev) => {
      if (multi) {
        const next = new Set(prev);
        if (next.has(optionId)) next.delete(optionId);
        else next.add(optionId);
        return next;
      }
      return new Set([optionId]);
    });
  }

  // Teclas 1–9 → seleccionar opción por posición.
  useEffect(() => {
    if (!keyboard || submitted) return;
    function onKey(event: KeyboardEvent): void {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const n = Number(event.key);
      if (!Number.isInteger(n) || n < 1 || n > options.length) return;
      event.preventDefault();
      toggle(options[n - 1]!.id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboard, submitted, options]);

  function variantFor(optionId: string): { variant: string; color?: string } {
    const isSelected = selected.has(optionId);
    if (!submitted) return isSelected ? { variant: "light" } : { variant: "default" };
    if (correctSet.has(optionId)) return { variant: "light", color: "green" };
    if (isSelected) return { variant: "light", color: "red" };
    return { variant: "default" };
  }

  return (
    <Stack gap="sm">
      {multi && (
        <Text size="xs" c="dimmed">
          Puede haber más de una respuesta correcta.
        </Text>
      )}
      <Stack gap="xs">
        {options.map((option, index) => {
          const { variant, color } = variantFor(option.id);
          return (
            <Button
              key={option.id}
              variant={variant}
              {...(color ? { color } : {})}
              justify="flex-start"
              fullWidth
              aria-pressed={selected.has(option.id)}
              onClick={() => toggle(option.id)}
              style={submitted ? { pointerEvents: "none" } : undefined}
              styles={{ label: { whiteSpace: "normal", textAlign: "left" } }}
              {...(keyboard && !submitted
                ? {
                    leftSection: (
                      <Text span size="xs" c="dimmed" style={{ minWidth: "1ch" }}>
                        {index + 1}
                      </Text>
                    ),
                  }
                : {})}
            >
              <MathText>{option.content}</MathText>
            </Button>
          );
        })}
      </Stack>
    </Stack>
  );
}
