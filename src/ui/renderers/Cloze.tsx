import { useMemo, type ReactNode } from "react";
import { Paper, Stack, Text } from "@mantine/core";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import {
  extractSlotIds,
  parseTemplate,
  type ClozeBlock,
  type ClozeExercise,
} from "../../core/format/index.ts";
import { KatexBlock, MathText } from "../math/MathText.tsx";
import { Bank, Slot, Token, TokenView, makeSlotCorrect, useSlotFilling } from "./slotFilling.tsx";
import type { RendererProps } from "./types.ts";

/**
 * Pasaje rico con huecos: una demostración "de libro" con prosa, matemáticas
 * inline y en bloque, notas, y huecos que se rellenan arrastrando fichas.
 * Reutiliza la mecánica de `slotFilling` (misma que `puzzle_drag`).
 */
export function Cloze({ exercise, submitted, onChange }: RendererProps<ClozeExercise>) {
  const slotIds = useMemo(
    () =>
      exercise.blocks.flatMap((block) =>
        block.kind === "text" ? extractSlotIds(block.content) : [],
      ),
    [exercise],
  );

  const filling = useSlotFilling(exercise.tokens, slotIds, submitted, onChange);
  const slotCorrect = makeSlotCorrect(exercise.solution, exercise.commutativeGroups, filling.answer);

  return (
    <DndContext
      sensors={filling.sensors}
      onDragStart={filling.handleDragStart}
      onDragEnd={filling.handleDragEnd}
    >
      <Stack gap="sm">
        <div className="cloze-passage">
          {exercise.blocks.map((block, index) => (
            <BlockView
              key={index}
              block={block}
              renderSlot={(slotId) => (
                <Slot
                  slotId={slotId}
                  tokenId={filling.placedTokenIdBySlot.get(slotId) ?? null}
                  valueByTokenId={filling.valueByTokenId}
                  submitted={submitted}
                  correct={submitted ? slotCorrect(slotId) : null}
                  onReturn={() => filling.returnToBank(slotId)}
                />
              )}
            />
          ))}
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

interface BlockViewProps {
  readonly block: ClozeBlock;
  readonly renderSlot: (slotId: string) => ReactNode;
}

function BlockView({ block, renderSlot }: BlockViewProps) {
  if (block.kind === "math") {
    return <KatexBlock latex={block.content} />;
  }
  if (block.kind === "note") {
    return (
      <Paper
        withBorder
        p="sm"
        radius="md"
        style={{ borderLeftWidth: 3, borderLeftColor: "var(--mantine-color-dimmed)" }}
      >
        <Text size="sm" c="dimmed">
          <MathText>{block.content}</MathText>
        </Text>
      </Paper>
    );
  }
  // Bloque de texto: prosa con huecos y matemáticas inline.
  const segments = parseTemplate(block.content);
  return (
    <p className="cloze-text">
      {segments.map((segment, i) =>
        segment.kind === "slot" ? (
          <span key={i} className="cloze-slot-wrap">
            {renderSlot(segment.id)}
          </span>
        ) : (
          <MathText key={i}>{segment.value}</MathText>
        ),
      )}
    </p>
  );
}
