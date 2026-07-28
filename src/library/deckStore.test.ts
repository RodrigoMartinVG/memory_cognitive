import { describe, expect, it } from "vitest";
import { deckStoreKey, upsertStored, type StoredDeck } from "./deckStore.ts";
import type { Deck } from "../core/format/index.ts";

function deck(partial: Partial<Deck>): Deck {
  return {
    schema: "oda-puzzle/0.1",
    title: "t",
    exercises: [
      {
        id: "e",
        type: "multiple_choice",
        prompt: "x",
        options: [
          { id: "a", content: "A" },
          { id: "b", content: "B" },
        ],
        correctOptionIds: ["a"],
      },
    ],
    ...partial,
  };
}

describe("deckStoreKey", () => {
  it("usa el id declarado del deck, estable", () => {
    expect(deckStoreKey(deck({ id: "algebra-1" }))).toBe("id:algebra-1");
  });

  it("genera una clave para decks sin id", () => {
    const key = deckStoreKey(deck({}));
    expect(key.startsWith("gen:")).toBe(true);
    // Dos generaciones sin id no colisionan.
    expect(key).not.toBe(deckStoreKey(deck({})));
  });
});

describe("upsertStored", () => {
  const a: StoredDeck = { key: "id:a", raw: "1" };
  const b: StoredDeck = { key: "id:b", raw: "2" };

  it("añade una entrada nueva", () => {
    expect(upsertStored([a], b)).toEqual([a, b]);
  });

  it("reemplaza por clave existente conservando el orden al final", () => {
    const updated: StoredDeck = { key: "id:a", raw: "999" };
    expect(upsertStored([a, b], updated)).toEqual([b, updated]);
  });
});
