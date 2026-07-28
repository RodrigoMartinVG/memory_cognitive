import { describe, expect, it } from "vitest";
import { effectivePath } from "./taxonomy.ts";
import { parseDeck } from "./parse.ts";
import type { Deck, Exercise } from "./schema.ts";

const exercise = (path?: string[]): Exercise => ({
  id: "e",
  type: "multiple_choice",
  prompt: "x",
  options: [
    { id: "a", content: "A" },
    { id: "b", content: "B" },
  ],
  correctOptionIds: ["a"],
  ...(path ? { path } : {}),
});

const deck = (path?: string[]): Deck => ({
  schema: "oda-puzzle/0.1",
  title: "t",
  exercises: [exercise()],
  ...(path ? { path } : {}),
});

describe("effectivePath", () => {
  it("combina la ruta del deck con la sub-ruta del ejercicio", () => {
    expect(effectivePath(deck(["Mate", "Trig"]), exercise(["Identidades"]))).toEqual([
      "Mate",
      "Trig",
      "Identidades",
    ]);
  });

  it("usa solo la ruta del deck si el ejercicio no tiene", () => {
    expect(effectivePath(deck(["Mate"]), exercise())).toEqual(["Mate"]);
  });

  it("devuelve [] si ninguno define ruta", () => {
    expect(effectivePath(deck(), exercise())).toEqual([]);
  });
});

describe("schema con path", () => {
  it("acepta path en deck y en ejercicio", () => {
    const raw = {
      schema: "oda-puzzle/0.1",
      title: "t",
      path: ["Mate", "Trig"],
      exercises: [
        {
          id: "e",
          type: "multiple_choice",
          prompt: "x",
          path: ["Identidades"],
          options: [
            { id: "a", content: "A" },
            { id: "b", content: "B" },
          ],
          correctOptionIds: ["a"],
        },
      ],
    };
    expect(parseDeck(raw).ok).toBe(true);
  });
});
