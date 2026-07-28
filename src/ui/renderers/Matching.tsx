import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, SimpleGrid, Stack } from "@mantine/core";
import type { MatchingExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { shuffle } from "../util/shuffle.ts";
import type { RendererProps } from "./types.ts";

interface Line {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly color: string;
}

/**
 * Emparejamiento por selección (táctil y accesible): se toca un elemento de la
 * izquierda y luego su pareja en la derecha. Una línea conecta cada pareja. La
 * columna derecha se muestra mezclada.
 */
export function Matching({ exercise, submitted, onChange }: RendererProps<MatchingExercise>) {
  const rightColumn = useMemo(() => shuffle(exercise.pairs), [exercise]);
  const [mapping, setMapping] = useState<ReadonlyMap<string, string>>(new Map());
  const [activeLeft, setActiveLeft] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const leftRefs = useRef<Map<string, HTMLElement>>(new Map());
  const rightRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [lines, setLines] = useState<readonly Line[]>([]);

  useEffect(() => {
    const complete = exercise.pairs.every((pair) => mapping.has(pair.id));
    onChange(complete ? Object.fromEntries(mapping) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapping]);

  // Dibuja una línea del borde derecho de cada izquierda al borde izquierdo de
  // su pareja. Se recalcula al cambiar el emparejamiento o el tamaño.
  useLayoutEffect(() => {
    function compute(): void {
      const container = containerRef.current;
      if (!container) return;
      const cb = container.getBoundingClientRect();
      const next: Line[] = [];
      for (const [leftId, rightId] of mapping) {
        const left = leftRefs.current.get(leftId);
        const right = rightRefs.current.get(rightId);
        if (!left || !right) continue;
        const lr = left.getBoundingClientRect();
        const rr = right.getBoundingClientRect();
        const color = submitted
          ? leftId === rightId
            ? "var(--mantine-color-green-6)"
            : "var(--mantine-color-red-6)"
          : "var(--mantine-color-dimmed)";
        next.push({
          x1: lr.right - cb.left,
          y1: lr.top + lr.height / 2 - cb.top,
          x2: rr.left - cb.left,
          y2: rr.top + rr.height / 2 - cb.top,
          color,
        });
      }
      setLines(next);
    }
    compute();
    const observer = new ResizeObserver(compute);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener("resize", compute);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [mapping, submitted, rightColumn]);

  const rightToLeft = new Map<string, string>();
  for (const [leftId, rightId] of mapping) rightToLeft.set(rightId, leftId);
  const rightContentById = new Map(exercise.pairs.map((p) => [p.id, p.right]));

  function selectLeft(leftId: string): void {
    if (submitted) return;
    setActiveLeft((prev) => (prev === leftId ? null : leftId));
  }

  function assignRight(rightId: string): void {
    if (submitted || activeLeft === null) return;
    setMapping((prev) => {
      const next = new Map(prev);
      const previousOwner = [...next].find(([, r]) => r === rightId)?.[0];
      if (previousOwner !== undefined) next.delete(previousOwner);
      next.set(activeLeft, rightId);
      return next;
    });
    setActiveLeft(null);
  }

  function leftVariant(leftId: string): { variant: string; color?: string } {
    if (submitted) {
      return mapping.get(leftId) === leftId
        ? { variant: "light", color: "green" }
        : { variant: "light", color: "red" };
    }
    if (activeLeft === leftId) return { variant: "filled" };
    if (mapping.has(leftId)) return { variant: "light" };
    return { variant: "default" };
  }

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <svg
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" }}
        aria-hidden
      >
        {lines.map((line, i) => (
          <line
            key={i}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={line.color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        ))}
      </svg>

      <SimpleGrid cols={2} spacing="xl">
        <Stack gap="xs">
          {exercise.pairs.map((pair) => {
            const pairedRight = mapping.get(pair.id);
            const { variant, color } = leftVariant(pair.id);
            return (
              <Button
                key={pair.id}
                ref={(el) => {
                  if (el) leftRefs.current.set(pair.id, el);
                }}
                variant={variant}
                {...(color ? { color } : {})}
                justify="space-between"
                fullWidth
                rightSection={
                  pairedRight ? (
                    <Badge variant="default" size="sm">
                      <MathText>{rightContentById.get(pairedRight) ?? ""}</MathText>
                    </Badge>
                  ) : null
                }
                onClick={() => selectLeft(pair.id)}
                style={submitted ? { pointerEvents: "none" } : undefined}
                styles={{ label: { whiteSpace: "normal", textAlign: "left" } }}
              >
                <MathText>{pair.left}</MathText>
              </Button>
            );
          })}
        </Stack>
        <Stack gap="xs">
          {rightColumn.map((pair) => {
            const used = rightToLeft.has(pair.id);
            return (
              <Button
                key={pair.id}
                ref={(el) => {
                  if (el) rightRefs.current.set(pair.id, el);
                }}
                variant={used ? "light" : "default"}
                justify="flex-start"
                fullWidth
                disabled={!submitted && activeLeft === null}
                onClick={() => assignRight(pair.id)}
                style={submitted ? { pointerEvents: "none" } : undefined}
                styles={{ label: { whiteSpace: "normal", textAlign: "left" } }}
              >
                <MathText>{pair.right}</MathText>
              </Button>
            );
          })}
        </Stack>
      </SimpleGrid>
    </div>
  );
}
