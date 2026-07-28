import { describe, expect, it } from "vitest";
import {
  buildExportDeck,
  buildReviewQueue,
  capSession,
  inReviewScope,
  isUnlocked,
  type PoolItem,
  type StatsByDeck,
} from "./library.ts";
import { initStats, recordResult, type ExerciseStats } from "../core/srs/index.ts";
import { parseDeck, type Exercise } from "../core/format/index.ts";

const T0 = 1_000_000_000_000;

const exercise: Exercise = {
  id: "x",
  type: "multiple_choice",
  prompt: "p",
  options: [
    { id: "a", content: "A" },
    { id: "b", content: "B" },
  ],
  correctOptionIds: ["a"],
};

function item(requires: string[]): PoolItem {
  return { deckKey: "d", exercise, path: [], difficulty: 3, requires, theory: [] };
}

function statsByDeck(...correctIds: string[]): StatsByDeck {
  const deck = new Map<string, ExerciseStats>();
  for (const id of correctIds) deck.set(id, recordResult(initStats(id), true, T0));
  return new Map([["d", deck]]);
}

describe("isUnlocked", () => {
  it("sin prerrequisitos, siempre desbloqueado", () => {
    expect(isUnlocked(item([]), new Map())).toBe(true);
  });

  it("bloqueado si un prerrequisito no se ha acertado nunca", () => {
    expect(isUnlocked(item(["a", "b"]), statsByDeck("a"))).toBe(false);
  });

  it("desbloqueado cuando todos los prerrequisitos se acertaron al menos una vez", () => {
    expect(isUnlocked(item(["a", "b"]), statsByDeck("a", "b"))).toBe(true);
  });

  it("un prerrequisito fallado (nunca acertado) mantiene el bloqueo", () => {
    const deck = new Map<string, ExerciseStats>([
      ["a", recordResult(initStats("a"), false, T0)],
    ]);
    expect(isUnlocked(item(["a"]), new Map([["d", deck]]))).toBe(false);
  });
});

describe("buildReviewQueue (repaso global con cobertura)", () => {
  const ex = (id: string): Exercise => ({ ...exercise, id });
  const pi = (id: string, path: string[]): PoolItem => ({ deckKey: "d", exercise: ex(id), path, difficulty: 3, requires: [], theory: [] });
  const stat = (id: string, lastReviewed: number, dueAt: number): [string, ExerciseStats] => [
    id,
    { ...initStats(id), lastReviewed, dueAt, timesCorrect: 1 },
  ];

  // a: nunca practicado (vencido, el más antiguo). b: reciente y no vencido. c: antiguo y vencido.
  const items = [pi("a", ["M"]), pi("b", ["M"]), pi("c", ["M"])];
  const stats: StatsByDeck = new Map([
    ["d", new Map([stat("b", T0, T0 + 100_000), stat("c", T0 - 50_000, T0 - 1)])],
  ]);

  it("ordena vencidos primero y, dentro, el menos visto antes", () => {
    const order = buildReviewQueue(items, stats, T0, null).map((i) => i.exercise.id);
    expect(order).toEqual(["a", "c", "b"]);
  });

  it("acota a la longitud de sesión", () => {
    const order = buildReviewQueue(items, stats, T0, 2).map((i) => i.exercise.id);
    expect(order).toEqual(["a", "c"]);
  });

  it("excluye los ejercicios bloqueados por prerrequisitos", () => {
    const locked: PoolItem = { ...pi("z", ["M"]), requires: ["nunca"] };
    const order = buildReviewQueue([...items, locked], stats, T0, null).map((i) => i.exercise.id);
    expect(order).not.toContain("z");
  });
});

describe("inReviewScope", () => {
  const it0 = (path: string[]): PoolItem => ({ deckKey: "d", exercise: exercise, path, difficulty: 3, requires: [], theory: [] });

  it("sin exclusiones, todo entra", () => {
    expect(inReviewScope(it0(["Mate", "Trig"]), new Set())).toBe(true);
  });

  it("excluir una categoría deja fuera su rama (ancestro o ella misma)", () => {
    expect(inReviewScope(it0(["Mate", "Trig"]), new Set(["Mate"]))).toBe(false);
    expect(inReviewScope(it0(["Mate", "Trig"]), new Set(["Mate/Trig"]))).toBe(false);
  });

  it("otra rama excluida no afecta", () => {
    expect(inReviewScope(it0(["Mate", "Trig"]), new Set(["Mate/Álgebra"]))).toBe(true);
  });
});

describe("capSession", () => {
  const pi = (id: string): PoolItem => ({ deckKey: "d", exercise: { ...exercise, id }, path: [], difficulty: 3, requires: [], theory: [] });
  it("acota o deja pasar todo según el tope", () => {
    const items = [pi("a"), pi("b"), pi("c")];
    expect(capSession(items, 2).map((i) => i.exercise.id)).toEqual(["a", "b"]);
    expect(capSession(items, null)).toHaveLength(3);
  });
});

describe("buildExportDeck", () => {
  const mc = (id: string): Exercise => ({
    id,
    type: "multiple_choice",
    prompt: "p",
    options: [
      { id: "a", content: "A" },
      { id: "b", content: "B" },
    ],
    correctOptionIds: ["a"],
  });

  function poolItem(deckKey: string, exercise: Exercise, path: string[]): PoolItem {
    return { deckKey, exercise, path, difficulty: 3, requires: exercise.requires ?? [], theory: [] };
  }

  it("produce un deck reimportable con rutas relativas al basePath", () => {
    const items = [poolItem("d", mc("uno"), ["Mate", "Trig", "Ident"])];
    const deck = buildExportDeck(items, "Trig", ["Mate", "Trig"]);
    expect(deck.path).toEqual(["Mate", "Trig"]);
    expect(deck.exercises[0]!.path).toEqual(["Ident"]);
    expect(parseDeck(deck).ok).toBe(true);
  });

  it("conserva requires cuando el prerrequisito está en el subconjunto", () => {
    const dep: Exercise = { ...mc("b"), requires: ["a"] };
    const items = [poolItem("d", mc("a"), ["M"]), poolItem("d", dep, ["M"])];
    const deck = buildExportDeck(items, "T", []);
    const exported = deck.exercises.find((e) => e.id === "b");
    expect(exported?.requires).toEqual(["a"]);
    expect(parseDeck(deck).ok).toBe(true);
  });

  it("descarta requires que apuntan fuera del subconjunto exportado", () => {
    const dep: Exercise = { ...mc("b"), requires: ["a"] };
    const deck = buildExportDeck([poolItem("d", dep, ["M"])], "T", []);
    expect(deck.exercises[0]!.requires).toBeUndefined();
    expect(parseDeck(deck).ok).toBe(true);
  });

  it("hace únicos los ids al cruzar decks (evita duplicados)", () => {
    const items = [poolItem("d1", mc("x"), ["M"]), poolItem("d2", mc("x"), ["M"])];
    const deck = buildExportDeck(items, "T", []);
    const ids = deck.exercises.map((e) => e.id);
    expect(new Set(ids).size).toBe(2);
    expect(parseDeck(deck).ok).toBe(true);
  });
});
