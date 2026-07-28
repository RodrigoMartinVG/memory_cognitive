import { useEffect, useMemo, useState } from "react";
import { Group, Paper, Stack } from "@mantine/core";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { SequenceOrderExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

/**
 * Secuenciación: ordenar pasos arrastrándolos verticalmente. Soporta ratón,
 * táctil y teclado (dnd-kit). Siempre hay un orden completo, así que reporta su
 * respuesta desde el montaje.
 */
export function SequenceOrder({
  exercise,
  submitted,
  onChange,
}: RendererProps<SequenceOrderExercise>) {
  const initial = useMemo(() => shuffle(exercise.steps.map((s) => s.id)), [exercise]);
  const [order, setOrder] = useState<string[]>(initial);
  const contentById = useMemo(
    () => new Map(exercise.steps.map((s) => [s.id, s.content])),
    [exercise],
  );

  useEffect(() => {
    onChange(order);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent): void {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrder((prev) => {
      const from = prev.indexOf(String(active.id));
      const to = prev.indexOf(String(over.id));
      return arrayMove(prev, from, to);
    });
  }

  function borderColor(stepId: string, index: number): string | undefined {
    if (!submitted) return undefined;
    return exercise.steps[index]?.id === stepId
      ? "var(--mantine-color-green-6)"
      : "var(--mantine-color-red-6)";
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={order} strategy={verticalListSortingStrategy}>
        <Stack gap="xs">
          {order.map((stepId, index) => (
            <SortableStep
              key={stepId}
              id={stepId}
              content={contentById.get(stepId) ?? ""}
              borderColor={borderColor(stepId, index)}
              disabled={submitted}
            />
          ))}
        </Stack>
      </SortableContext>
    </DndContext>
  );
}

interface SortableStepProps {
  readonly id: string;
  readonly content: string;
  readonly borderColor: string | undefined;
  readonly disabled: boolean;
}

function SortableStep({ id, content, borderColor, disabled }: SortableStepProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    ...(borderColor ? { borderColor } : {}),
    cursor: disabled ? "default" : "grab",
  };
  return (
    <Paper ref={setNodeRef} withBorder p="sm" style={style} {...attributes} {...listeners}>
      <Group gap="sm" wrap="nowrap">
        <span aria-hidden style={{ color: "var(--mantine-color-dimmed)" }}>
          ⠿
        </span>
        <MathText>{content}</MathText>
      </Group>
    </Paper>
  );
}
