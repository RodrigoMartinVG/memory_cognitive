/**
 * Carga los decks incluidos en `content/*.json`, validándolos contra el schema.
 * Usa `import.meta.glob` (mismo mecanismo que el test de contenido). Los decks
 * inválidos se descartan con un aviso en consola en vez de romper la app.
 */
import { parseDeckJson, type Deck } from "../core/format/index.ts";

export interface LoadedDeck {
  /** Clave estable (nombre de archivo sin extensión), usada para persistencia. */
  readonly key: string;
  readonly deck: Deck;
}

const rawDecks = import.meta.glob("../../content/*.json", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function loadBundledDecks(): LoadedDeck[] {
  const loaded: LoadedDeck[] = [];
  for (const [path, raw] of Object.entries(rawDecks)) {
    const key = path.split("/").pop()?.replace(/\.json$/, "") ?? path;
    const result = parseDeckJson(raw);
    if (result.ok) {
      loaded.push({ key, deck: result.deck });
    } else {
      console.warn(`Deck inválido descartado: ${key}`, result.errors);
    }
  }
  return loaded.sort((a, b) => a.deck.title.localeCompare(b.deck.title));
}
