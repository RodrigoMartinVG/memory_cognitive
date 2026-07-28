import { describe, expect, it } from "vitest";
import { buildQueue, type PracticeItem } from "./session.ts";
import { initStats, recordResult, type ExerciseStats } from "./leitner.ts";

const T0 = 1_000_000_000_000;

const items: PracticeItem[] = [
  { exerciseId: "a", difficulty: 1 },
  { exerciseId: "b", difficulty: 3 },
  { exerciseId: "c", difficulty: 5 },
];

function statsMap(...entries: ExerciseStats[]): Map<string, ExerciseStats> {
  return new Map(entries.map((s) => [s.exerciseId, s]));
}

describe("buildQueue", () => {
  it("modo sequential conserva el orden del autor", () => {
    expect(buildQueue(items, new Map(), "sequential", T0)).toEqual(["a", "b", "c"]);
  });

  it("modo due excluye los que aún no tocan", () => {
    // 'a' recién acertado (no toca); 'b' y 'c' nuevos (tocan).
    const stats = statsMap(recordResult(initStats("a"), true, T0));
    expect(buildQueue(items, stats, "due", T0 + 1)).toEqual(["b", "c"]);
  });

  it("modo reinforce ordena por prioridad: lo más flojo primero", () => {
    // 'a' con muchos fallos debería ir antes que 'b' y 'c' nuevos.
    let a = initStats("a");
    a = recordResult(a, false, T0);
    a = recordResult(a, false, T0);
    const queue = buildQueue(items, statsMap(a), "reinforce", T0);
    expect(queue[0]).toBe("a");
  });

  it("los ejercicios sin estadísticas se tratan como nuevos", () => {
    expect(buildQueue(items, new Map(), "due", T0)).toEqual(["a", "b", "c"]);
  });
});
