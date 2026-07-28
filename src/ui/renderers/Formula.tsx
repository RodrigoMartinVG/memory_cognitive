import { useLayoutEffect, useMemo, useRef, useState } from "react";
import katex from "katex";
import { Stack, Text } from "@mantine/core";
import { DndContext, DragOverlay, useDroppable } from "@dnd-kit/core";
import { extractSlotIds, type FormulaExercise } from "../../core/format/index.ts";
import { Bank, Token, TokenView, makeSlotCorrect, useSlotFilling } from "./slotFilling.tsx";
import type { RendererProps } from "./types.ts";

const SLOT_PATTERN = /\[\[\s*([^\][]+?)\s*\]\]/g;

/** Quita los `$...$` de un token rich-text para incrustarlo como LaTeX crudo. */
function toRawLatex(token: string): string {
  const math = token.match(/^\$(.*)\$$/s);
  return math ? (math[1] ?? "") : `\\text{${token}}`;
}

interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Reconstrucción de una fórmula: KaTeX renderiza la expresión **completa** como
 * una sola pieza 2D, con las fichas ya colocadas incrustadas como matemática
 * nativa en su sitio (numerador de una fracción, exponente…) y los huecos vacíos
 * como cajas. React solo superpone, medidas por `getBoundingClientRect`, las
 * zonas de arrastre/click sobre cada hueco. Reutiliza la mecánica de `slotFilling`.
 */
export function Formula({ exercise, submitted, onChange }: RendererProps<FormulaExercise>) {
  const slotIds = useMemo(() => extractSlotIds(exercise.latex), [exercise]);
  const filling = useSlotFilling(exercise.tokens, slotIds, submitted, onChange);
  const slotCorrect = makeSlotCorrect(exercise.solution, exercise.commutativeGroups, filling.answer);

  // LaTeX a mostrar: cada hueco lleno se sustituye por su ficha (LaTeX crudo);
  // los vacíos, por una caja identificable. Se re-renderiza al colocar/quitar.
  const displayLatex = useMemo(
    () =>
      exercise.latex.replace(SLOT_PATTERN, (_match, rawId: string) => {
        const id = rawId.trim();
        const tokenId = filling.placedTokenIdBySlot.get(id);
        const value = tokenId ? filling.valueByTokenId.get(tokenId) : undefined;
        const body = value ? toRawLatex(value) : "\\boxed{\\phantom{xy}}";
        return `\\htmlId{oda-slot-${id}}{${body}}`;
      }),
    [exercise.latex, filling.placedTokenIdBySlot, filling.valueByTokenId],
  );

  const html = useMemo(
    () =>
      katex.renderToString(displayLatex, {
        throwOnError: false,
        trust: true,
        strict: false,
        displayMode: true,
      }),
    [displayLatex],
  );

  const canvasRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<ReadonlyMap<string, Rect>>(new Map());

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const origin = canvas.getBoundingClientRect();
    const next = new Map<string, Rect>();
    for (const id of slotIds) {
      const el = canvas.querySelector<HTMLElement>(`[id="oda-slot-${id}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      next.set(id, {
        left: r.left - origin.left + canvas.scrollLeft,
        top: r.top - origin.top + canvas.scrollTop,
        width: r.width,
        height: r.height,
      });
    }
    setRects(next);
  }, [html, slotIds]);

  return (
    <DndContext
      sensors={filling.sensors}
      onDragStart={filling.handleDragStart}
      onDragEnd={filling.handleDragEnd}
    >
      <Stack gap="md">
        <div className="formula-canvas" ref={canvasRef}>
          <div dangerouslySetInnerHTML={{ __html: html }} />
          {slotIds.map((id) => {
            const rect = rects.get(id);
            if (!rect) return null;
            const filled = filling.placedTokenIdBySlot.has(id);
            return (
              <SlotOverlay
                key={id}
                slotId={id}
                rect={rect}
                filled={filled}
                submitted={submitted}
                correct={submitted && filled ? slotCorrect(id) : null}
                onReturn={() => filling.returnToBank(id)}
              />
            );
          })}
        </div>

        {!submitted && filling.bankTokens.length > 0 && (
          <Text size="xs" c="dimmed">
            Arrastra una ficha a un hueco de la fórmula, o tócala para rellenar el siguiente.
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

interface SlotOverlayProps {
  readonly slotId: string;
  readonly rect: Rect;
  readonly filled: boolean;
  readonly submitted: boolean;
  readonly correct: boolean | null;
  readonly onReturn: () => void;
}

/** Zona interactiva superpuesta a un hueco de la fórmula (arrastrar/soltar/quitar). */
function SlotOverlay({ slotId, rect, filled, submitted, correct, onReturn }: SlotOverlayProps) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId, disabled: submitted });
  const state = correct === null ? "" : correct ? "correct" : "incorrect";
  const pad = 4;
  return (
    <div
      ref={setNodeRef}
      className={`formula-slot-ov ${filled ? "filled" : "empty"} ${isOver ? "over" : ""} ${state}`}
      onClick={filled && !submitted ? onReturn : undefined}
      title={filled && !submitted ? "Clic para devolver la ficha" : undefined}
      style={{
        left: rect.left - pad,
        top: rect.top - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }}
    />
  );
}
