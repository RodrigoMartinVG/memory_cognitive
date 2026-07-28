import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";

/**
 * Mecánica compartida de "rellenar huecos arrastrando fichas", usada por
 * `puzzle_drag` (una plantilla) y `cloze` (un pasaje de varios bloques). Cada
 * ficha tiene identidad propia (admite valores repetidos); arrastrar a un slot
 * ocupado devuelve la ficha previa al banco.
 */

export const BANK_ID = "__bank__";

export type SlotAnswer = Readonly<Record<string, string | null>>;

export interface SlotFilling {
  readonly answer: SlotAnswer;
  readonly complete: boolean;
  readonly sensors: ReturnType<typeof useSensors>;
  readonly bankTokens: readonly { id: string; value: string }[];
  readonly valueByTokenId: ReadonlyMap<string, string>;
  readonly placedTokenIdBySlot: ReadonlyMap<string, string>;
  readonly handleDragStart: (event: DragStartEvent) => void;
  readonly handleDragEnd: (event: DragEndEvent) => void;
  readonly returnToBank: (slotId: string) => void;
  readonly placeInNextSlot: (tokenId: string) => void;
  /** Valor de la ficha en arrastre (para el `DragOverlay`), o `null`. */
  readonly activeValue: string | null;
}

/** Estado e interacción del relleno de huecos. `slotIds` es el orden de los slots. */
export function useSlotFilling(
  tokens: readonly string[],
  slotIds: readonly string[],
  submitted: boolean,
  onChange: (answer: unknown) => void,
): SlotFilling {
  const tokenList = useMemo(
    () => shuffle(tokens.map((value, index) => ({ id: `t${index}`, value }))),
    [tokens],
  );
  const valueByTokenId = useMemo(() => new Map(tokenList.map((t) => [t.id, t.value])), [tokenList]);
  const [placement, setPlacement] = useState<ReadonlyMap<string, string>>(new Map());
  const [activeId, setActiveId] = useState<string | null>(null);

  const answer: SlotAnswer = useMemo(
    () =>
      Object.fromEntries(
        slotIds.map((slotId) => {
          const tokenId = placement.get(slotId);
          return [slotId, tokenId ? (valueByTokenId.get(tokenId) ?? null) : null];
        }),
      ),
    [slotIds, placement, valueByTokenId],
  );
  const complete = slotIds.every((slotId) => placement.has(slotId));

  useEffect(() => {
    onChange(complete ? answer : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer, complete]);

  // Activación por distancia: un toque corto es un click (rellenar siguiente
  // hueco), y solo a partir de 8px se inicia el arrastre.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const placedTokenIds = new Set(placement.values());
  const bankTokens = tokenList.filter((t) => !placedTokenIds.has(t.id));

  function handleDragStart(event: DragStartEvent): void {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent): void {
    setActiveId(null);
    if (submitted) return;
    const { active, over } = event;
    if (!over) return;
    const tokenId = String(active.id);
    const target = String(over.id);
    setPlacement((prev) => {
      const next = new Map(prev);
      for (const [slotId, held] of next) if (held === tokenId) next.delete(slotId);
      if (target !== BANK_ID) next.set(target, tokenId);
      return next;
    });
  }

  function returnToBank(slotId: string): void {
    if (submitted) return;
    setPlacement((prev) => {
      const next = new Map(prev);
      next.delete(slotId);
      return next;
    });
  }

  /** Coloca la ficha en el primer hueco vacío (en orden). Para rellenar con click. */
  function placeInNextSlot(tokenId: string): void {
    if (submitted) return;
    setPlacement((prev) => {
      const nextSlot = slotIds.find((slotId) => !prev.has(slotId));
      if (nextSlot === undefined) return prev; // no quedan huecos libres
      const next = new Map(prev);
      for (const [slotId, held] of next) if (held === tokenId) next.delete(slotId);
      next.set(nextSlot, tokenId);
      return next;
    });
  }

  return {
    answer,
    complete,
    sensors,
    bankTokens,
    valueByTokenId,
    placedTokenIdBySlot: placement,
    handleDragStart,
    handleDragEnd,
    returnToBank,
    placeInNextSlot,
    activeValue: activeId ? (valueByTokenId.get(activeId) ?? null) : null,
  };
}

/** Predicado de acierto por slot, considerando grupos conmutativos. */
export function makeSlotCorrect(
  solution: Readonly<Record<string, string>>,
  commutativeGroups: readonly (readonly string[])[] | undefined,
  answer: SlotAnswer,
): (slotId: string) => boolean {
  return (slotId) => {
    const placed = answer[slotId];
    if (placed == null) return false;
    const group = (commutativeGroups ?? []).find((g) => g.includes(slotId));
    if (group) {
      const accepted = new Set(group.map((s) => solution[s]));
      return accepted.has(placed);
    }
    return placed === solution[slotId];
  };
}

// --- Componentes de presentación ---

interface SlotProps {
  readonly slotId: string;
  readonly tokenId: string | null;
  readonly valueByTokenId: ReadonlyMap<string, string>;
  readonly submitted: boolean;
  readonly correct: boolean | null;
  readonly onReturn: () => void;
}

export function Slot({ slotId, tokenId, valueByTokenId, submitted, correct, onReturn }: SlotProps) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId, disabled: submitted });
  const stateClass = correct === null ? "" : correct ? "correct" : "incorrect";
  return (
    <span
      ref={setNodeRef}
      className={`puzzle-slot ${isOver ? "over" : ""} ${tokenId ? "filled" : ""} ${stateClass}`}
      onClick={tokenId && !submitted ? onReturn : undefined}
      title={tokenId && !submitted ? "Clic para devolver la ficha" : undefined}
    >
      {tokenId ? (
        <Token id={tokenId} value={valueByTokenId.get(tokenId) ?? ""} disabled={submitted} />
      ) : (
        <span className="puzzle-slot-empty" aria-hidden />
      )}
    </span>
  );
}

export function Bank({ children }: { children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: BANK_ID });
  return (
    <div ref={setNodeRef} className={`puzzle-bank ${isOver ? "over" : ""}`}>
      {children}
    </div>
  );
}

interface TokenProps {
  readonly id: string;
  readonly value: string;
  readonly disabled: boolean;
  /** Click sin arrastre (p. ej. rellenar el siguiente hueco). */
  readonly onClick?: () => void;
}

export function Token({ id, value, disabled, onClick }: TokenProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, disabled });
  return (
    <span
      ref={setNodeRef}
      // El original se atenúa mientras se arrastra; el DragOverlay muestra la copia flotante.
      style={{ opacity: isDragging ? 0.35 : 1 }}
      className={`puzzle-token ${disabled ? "" : "draggable"}`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <MathText>{value}</MathText>
    </span>
  );
}

/** Presentación de una ficha sin comportamiento (para el `DragOverlay`). */
export function TokenView({ value }: { value: string }) {
  return (
    <span className="puzzle-token dragging">
      <MathText>{value}</MathText>
    </span>
  );
}
