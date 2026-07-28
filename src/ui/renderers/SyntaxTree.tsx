import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, Group, Stack, Text } from "@mantine/core";
import type { SyntaxTreeExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

type Constituent = SyntaxTreeExercise["constituents"][number];
type Span = { readonly from: number; readonly to: number };

/** Colores por defecto si el constituyente no declara `color` (nombres Mantine). */
const PALETTE = ["grape", "teal", "orange", "green", "pink", "blue", "lime", "cyan", "red", "indigo", "yellow"];

function colorFor(name: string | undefined, index: number): string {
  const value = name ?? PALETTE[index % PALETTE.length]!;
  return value.startsWith("#") ? value : `var(--mantine-color-${value}-6)`;
}

/** Profundidad de anidamiento de cada elemento dentro de una lista (por contención). */
function depthList(items: readonly Span[]): number[] {
  return items.map((c, ci) => {
    let depth = 0;
    items.forEach((o, oi) => {
      if (oi === ci) return;
      if (o.from <= c.from && c.to <= o.to) {
        const strict = o.from < c.from || c.to < o.to;
        const sameOuter = o.from === c.from && o.to === c.to && oi < ci;
        if (strict || sameOuter) depth++;
      }
    });
    return depth;
  });
}

/**
 * Análisis sintáctico por constituyentes. Dos modos:
 *  - `label` (por defecto): el autor da los corchetes y el alumno los **etiqueta**
 *    (estilo escolar: funciones en corchetes arriba y subrayados abajo).
 *  - `build`: el alumno **define el rango** (desde-hasta) de cada estructura y la
 *    etiqueta, reconstruyendo el árbol.
 */
export function SyntaxTree(props: RendererProps<SyntaxTreeExercise>) {
  return props.exercise.mode === "build" ? <SyntaxBuild {...props} /> : <SyntaxLabel {...props} />;
}

// ----------------------- Modo etiquetar -----------------------

function SyntaxLabel({ exercise, submitted, onChange }: RendererProps<SyntaxTreeExercise>) {
  const [assignment, setAssignment] = useState<ReadonlyMap<string, string>>(new Map());
  const [activeLabel, setActiveLabel] = useState<string | null>(null);

  const labels = useMemo(() => shuffle(exercise.labels), [exercise]);
  const labelById = useMemo(() => new Map(exercise.labels.map((l) => [l.id, l.content])), [exercise.labels]);
  const colorById = useMemo(
    () => new Map(exercise.constituents.map((c, i) => [c.id, colorFor(c.color, i)])),
    [exercise.constituents],
  );

  const above = exercise.constituents.filter((c) => c.side !== "below");
  const below = exercise.constituents.filter((c) => c.side === "below");
  const depthById = useMemo(() => {
    const map = new Map<string, number>();
    depthList(above).forEach((d, i) => map.set(above[i]!.id, d));
    depthList(below).forEach((d, i) => map.set(below[i]!.id, d));
    return map;
  }, [exercise.constituents]);
  const aboveLevels = Math.max(0, ...above.map((c) => (depthById.get(c.id) ?? 0) + 1));
  const wordsRow = aboveLevels + 1;

  useEffect(() => {
    const complete = exercise.constituents.every((c) => assignment.has(c.id));
    onChange(complete ? Object.fromEntries(assignment) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment]);

  function assign(id: string): void {
    if (submitted || activeLabel === null) return;
    setAssignment((prev) => new Map(prev).set(id, activeLabel));
  }

  function slot(c: Constituent): ReactNode {
    const assigned = assignment.get(c.id);
    const correct = submitted ? assigned === c.labelId : null;
    return (
      <div className="syn-slot-wrap">
        <button
          type="button"
          className={`syn-label ${correct === false ? "incorrect" : ""}`}
          style={{ color: colorById.get(c.id) }}
          onClick={() => assign(c.id)}
          disabled={submitted}
          title={assigned ? undefined : "Elige una etiqueta y toca aquí"}
        >
          {assigned ? <MathText>{labelById.get(assigned) ?? assigned}</MathText> : <span className="syn-empty">?</span>}
        </button>
        {correct === false && (
          <span className="syn-correct">
            <MathText>{labelById.get(c.labelId) ?? c.labelId}</MathText>
          </span>
        )}
      </div>
    );
  }

  const n = exercise.tokens.length;
  return (
    <Stack gap="md">
      <div className="syntax-grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(2.6em, 1fr))` }}>
        {above.map((c) => (
          <div key={c.id} className="syn-cell syn-above" style={{ gridColumn: `${c.from + 1} / ${c.to + 2}`, gridRow: (depthById.get(c.id) ?? 0) + 1 }}>
            {slot(c)}
            <div className="syn-bracket down" style={{ borderColor: colorById.get(c.id) }} />
          </div>
        ))}
        {exercise.tokens.map((token, i) => (
          <div key={`w${i}`} className="syntax-word" style={{ gridColumn: `${i + 1} / ${i + 2}`, gridRow: wordsRow }}>
            <MathText>{token}</MathText>
          </div>
        ))}
        {below.map((c) => (
          <div key={c.id} className="syn-cell syn-below" style={{ gridColumn: `${c.from + 1} / ${c.to + 2}`, gridRow: wordsRow + 1 + (depthById.get(c.id) ?? 0) }}>
            <div className="syn-bracket up" style={{ borderColor: colorById.get(c.id) }} />
            {slot(c)}
          </div>
        ))}
      </div>

      {!submitted && (
        <div>
          <Text size="xs" c="dimmed" mb={6}>
            Elige una etiqueta y toca el corchete que le corresponde:
          </Text>
          <Group gap="xs">
            {labels.map((label) => (
              <Button key={label.id} size="compact-sm" variant={activeLabel === label.id ? "filled" : "default"} onClick={() => setActiveLabel((prev) => (prev === label.id ? null : label.id))}>
                <MathText>{label.content}</MathText>
              </Button>
            ))}
          </Group>
        </div>
      )}
    </Stack>
  );
}

// ----------------------- Modo construir -----------------------

interface Built extends Span {
  readonly labelId: string;
}

function SyntaxBuild({ exercise, submitted, onChange }: RendererProps<SyntaxTreeExercise>) {
  const [built, setBuilt] = useState<readonly Built[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const [range, setRange] = useState<Span | null>(null);

  const labels = useMemo(() => shuffle(exercise.labels), [exercise]);
  const labelById = useMemo(() => new Map(exercise.labels.map((l) => [l.id, l.content])), [exercise.labels]);
  const targetKeys = useMemo(
    () => new Set(exercise.constituents.map((c) => `${c.from}:${c.to}:${c.labelId}`)),
    [exercise.constituents],
  );

  const depths = useMemo(() => depthList(built), [built]);
  const maxDepth = Math.max(0, ...depths);
  const wordsRow = maxDepth + 2;

  useEffect(() => {
    onChange(built.length > 0 ? built.map((b) => ({ from: b.from, to: b.to, labelId: b.labelId })) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [built]);

  const selection: Span | null = range ?? (start !== null ? { from: start, to: start } : null);

  function clickWord(i: number): void {
    if (submitted) return;
    if (range !== null) {
      setRange(null);
      setStart(i);
    } else if (start === null) {
      setStart(i);
    } else {
      setRange({ from: Math.min(start, i), to: Math.max(start, i) });
      setStart(null);
    }
  }

  function createWith(labelId: string): void {
    if (submitted || !selection) return;
    setBuilt((prev) => [...prev, { ...selection, labelId }]);
    setRange(null);
    setStart(null);
  }

  function remove(index: number): void {
    if (submitted) return;
    setBuilt((prev) => prev.filter((_, i) => i !== index));
  }

  const n = exercise.tokens.length;
  return (
    <Stack gap="md">
      <div className="syntax-grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(2.6em, 1fr))` }}>
        {built.map((b, i) => {
          const ok = submitted ? targetKeys.has(`${b.from}:${b.to}:${b.labelId}`) : null;
          const state = ok === null ? "" : ok ? "correct" : "incorrect";
          return (
            <div key={i} className={`syn-cell syn-above ${state}`} style={{ gridColumn: `${b.from + 1} / ${b.to + 2}`, gridRow: depths[i]! + 1 }}>
              <div className="syn-slot-wrap">
                <span className="syn-label" style={{ color: colorFor(undefined, i) }}>
                  <MathText>{labelById.get(b.labelId) ?? b.labelId}</MathText>
                  {!submitted && (
                    <button type="button" className="syn-remove" title="Quitar" onClick={() => remove(i)}>
                      ×
                    </button>
                  )}
                  {submitted && <span className="syn-mark">{ok ? " ✓" : " ✗"}</span>}
                </span>
              </div>
              <div className="syn-bracket down" style={{ borderColor: colorFor(undefined, i) }} />
            </div>
          );
        })}
        {exercise.tokens.map((token, i) => {
          const inSel = selection !== null && i >= selection.from && i <= selection.to;
          return (
            <button
              key={`w${i}`}
              type="button"
              className={`syntax-word syn-word-btn ${inSel ? "sel" : ""}`}
              style={{ gridColumn: `${i + 1} / ${i + 2}`, gridRow: wordsRow }}
              onClick={() => clickWord(i)}
              disabled={submitted}
            >
              <MathText>{token}</MathText>
            </button>
          );
        })}
      </div>

      {!submitted && (
        <Stack gap="xs">
          <Text size="xs" c="dimmed">
            Toca la primera y la última palabra de una estructura y luego su etiqueta. Marcadas:{" "}
            {built.length}/{exercise.constituents.length}
            {selection && ` · selección: ${selection.from === selection.to ? `«${exercise.tokens[selection.from]}»` : `${selection.to - selection.from + 1} palabras`}`}
          </Text>
          <Group gap="xs">
            {labels.map((label) => (
              <Button key={label.id} size="compact-sm" variant="default" disabled={!selection} onClick={() => createWith(label.id)}>
                <MathText>{label.content}</MathText>
              </Button>
            ))}
          </Group>
        </Stack>
      )}
    </Stack>
  );
}
