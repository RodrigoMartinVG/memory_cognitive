import { useMemo } from "react";
import { Stack, Text } from "@mantine/core";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import {
  extractSlotIds,
  parseTemplate,
  type PuzzleDragExercise,
} from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { Bank, Slot, Token, TokenView, makeSlotCorrect, useSlotFilling } from "./slotFilling.tsx";
import type { RendererProps } from "./types.ts";

/**
 * Puzzle de rellenar huecos: arrastrar fichas del banco a los slots de una
 * plantilla de una línea. Usa la mecánica compartida de `slotFilling`.
 */
export function PuzzleDrag({ exercise, submitted, onChange }: RendererProps<PuzzleDragExercise>) {
  const segments = useMemo(() => parseTemplate(exercise.template), [exercise]);
  const slotIds = useMemo(() => extractSlotIds(exercise.template), [exercise]);

  const filling = useSlotFilling(exercise.tokens, slotIds, submitted, onChange);
  const slotCorrect = makeSlotCorrect(exercise.solution, exercise.commutativeGroups, filling.answer);

  return (
    <DndContext
      sensors={filling.sensors}
      onDragStart={filling.handleDragStart}
      onDragEnd={filling.handleDragEnd}
    >
      <Stack gap="md">
        <div className="puzzle-area">
          {segments.map((segment, index) =>
            segment.kind === "slot" ? (
              <Slot
                key={`slot-${segment.id}`}
                slotId={segment.id}
                tokenId={filling.placedTokenIdBySlot.get(segment.id) ?? null}
                valueByTokenId={filling.valueByTokenId}
                submitted={submitted}
                correct={submitted ? slotCorrect(segment.id) : null}
                onReturn={() => filling.returnToBank(segment.id)}
              />
            ) : (
              <span key={`text-${index}`} className="puzzle-text">
                <MathText>{segment.value}</MathText>
              </span>
            ),
          )}
        </div>

        {!submitted && filling.bankTokens.length > 0 && (
          <Text size="xs" c="dimmed">
            Arrastra una ficha a un hueco, o tócala para rellenar el siguiente.
          </Text>
        )}
        <Bank>
          {filling.bankTokens.map((token) => (
            <Token
              key={token.id}
              id={token.id}
              value={token.value}
              disabled={submitted}
              onClick={() => filling.placeInNextSlot(token.id)}
            />
          ))}
        </Bank>
      </Stack>

      <DragOverlay>{filling.activeValue ? <TokenView value={filling.activeValue} /> : null}</DragOverlay>
    </DndContext>
  );
}
