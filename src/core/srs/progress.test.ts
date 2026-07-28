import { describe, expect, it } from "vitest";
import { buildProgressTree, type ProgressEntry } from "./progress.ts";
import { MAX_BOX_LEVEL, initStats, recordResult, type ExerciseStats } from "./leitner.ts";

const T0 = 1_000_000_000_000;

function statsAt(id: string, box: number): ExerciseStats {
  let s = initStats(id);
  for (let i = 0; i < box; i++) s = recordResult(s, true, T0);
  return s;
}

function findNode(root: ReturnType<typeof buildProgressTree>, path: string[]) {
  let node = root;
  for (const seg of path) {
    const child = node.children.find((c) => c.name === seg);
    if (!child) throw new Error(`No existe el nodo ${path.join("/")}`);
    node = child;
  }
  return node;
}

describe("buildProgressTree", () => {
  const entries: ProgressEntry[] = [
    { path: ["Mate", "Trig"], stats: statsAt("a", MAX_BOX_LEVEL) },
    { path: ["Mate", "Trig"], stats: statsAt("b", 0) },
    { path: ["Mate", "Álgebra"], stats: statsAt("c", 2) },
    { path: ["CS", "Algoritmos"], stats: statsAt("d", 1) },
  ];

  it("la raíz agrega todos los ejercicios", () => {
    const root = buildProgressTree(entries, T0);
    expect(root.total).toBe(4);
  });

  it("cada nodo agrega su subárbol", () => {
    const root = buildProgressTree(entries, T0);
    expect(findNode(root, ["Mate"]).total).toBe(3);
    expect(findNode(root, ["Mate", "Trig"]).total).toBe(2);
    expect(findNode(root, ["CS"]).total).toBe(1);
  });

  it("cuenta los dominados (caja máxima)", () => {
    const root = buildProgressTree(entries, T0);
    expect(findNode(root, ["Mate", "Trig"]).mastered).toBe(1);
    expect(findNode(root, ["Mate", "Álgebra"]).mastered).toBe(0);
  });

  it("cuenta los pendientes de repaso", () => {
    // Justo tras subir de caja no tocan; el nuevo (box 0) sí toca.
    const root = buildProgressTree(entries, T0 + 1);
    expect(findNode(root, ["Mate", "Trig"]).due).toBe(1); // solo 'b' (nuevo)
  });

  it("progreso 0..1 según media de cajas", () => {
    const root = buildProgressTree(entries, T0);
    const trig = findNode(root, ["Mate", "Trig"]);
    // (MAX + 0) / (2 * MAX) = 0.5
    expect(trig.progress).toBeCloseTo(0.5);
  });

  it("ordena las subcategorías alfabéticamente", () => {
    const root = buildProgressTree(entries, T0);
    expect(findNode(root, ["Mate"]).children.map((c) => c.name)).toEqual(["Álgebra", "Trig"]);
  });

  it("árbol vacío da raíz con total 0 y progreso 0", () => {
    const root = buildProgressTree([], T0);
    expect(root.total).toBe(0);
    expect(root.progress).toBe(0);
  });

  it("agrega el recuento de bloqueados por rama", () => {
    const withLocks: ProgressEntry[] = [
      { path: ["Mate"], stats: statsAt("a", 0), locked: false },
      { path: ["Mate"], stats: statsAt("b", 0), locked: true },
      { path: ["Mate"], stats: statsAt("c", 0), locked: true },
    ];
    const root = buildProgressTree(withLocks, T0);
    expect(root.locked).toBe(2);
    expect(findNode(root, ["Mate"]).locked).toBe(2);
  });
});
