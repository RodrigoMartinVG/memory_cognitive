import { describe, expect, it } from "vitest";
import { parseDeckJson } from "./parse.ts";

/**
 * Carga los decks reales como texto crudo mediante `import.meta.glob` de Vite
 * (el mismo mecanismo que usará la app), sin depender de APIs de Node. Esto
 * garantiza que el contenido de `content/` siempre sea válido según el schema.
 */
const rawDecks = import.meta.glob("../../../content/*.json", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const entries = Object.entries(rawDecks).map(
  ([path, raw]) => [path.split("/").pop() ?? path, raw] as const,
);

describe("contenido real en content/", () => {
  it("hay al menos un deck", () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it.each(entries)("%s es un deck válido según el schema", (file, raw) => {
    const result = parseDeckJson(raw);
    if (!result.ok) {
      throw new Error(
        `${file} inválido:\n` +
          result.errors.map((e) => `  · ${e.path}: ${e.message}`).join("\n"),
      );
    }
    expect(result.ok).toBe(true);
  });
});
