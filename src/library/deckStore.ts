/**
 * Almacén de decks subidos por el usuario, persistidos en `localStorage`. La
 * lógica pura (clave de persistencia y upsert del registro) se separa de la I/O
 * para poder testearla sin navegador.
 *
 * Clave de persistencia: si el deck declara `id`, se usa `id:<id>` (estable,
 * permite reemplazarlo por una versión nueva conservando el progreso); si no,
 * se genera `gen:<uuid>` (cada subida es una tanda nueva).
 */
import { parseDeckJson, type Deck, type ParseError } from "../core/format/index.ts";
import type { LoadedDeck } from "../content/loadDecks.ts";
import { clearStats } from "../persistence/statsStore.ts";

const STORAGE_KEY = "oda:decks";

export interface StoredDeck {
  readonly key: string;
  readonly raw: string;
}

// --- Lógica pura (testeable sin localStorage) ---

/** Clave de persistencia de un deck: estable si declara `id`, generada si no. */
export function deckStoreKey(deck: Deck): string {
  return deck.id ? `id:${deck.id}` : `gen:${crypto.randomUUID()}`;
}

/** Inserta o reemplaza (por `key`) una entrada en el registro. */
export function upsertStored(list: readonly StoredDeck[], entry: StoredDeck): StoredDeck[] {
  return [...list.filter((d) => d.key !== entry.key), entry];
}

// --- I/O con localStorage ---

function readRegistry(): StoredDeck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredDeck[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRegistry(list: readonly StoredDeck[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Cuota llena o almacenamiento no disponible: no es fatal.
  }
}

/** Carga los decks subidos, descartando los que ya no validan. */
export function loadUploadedDecks(): LoadedDeck[] {
  return readRegistry().flatMap(({ key, raw }) => {
    const result = parseDeckJson(raw);
    return result.ok ? [{ key, deck: result.deck }] : [];
  });
}

export type AddDeckResult =
  | { readonly ok: true; readonly deck: LoadedDeck }
  | { readonly ok: false; readonly errors: readonly ParseError[] };

/** Valida y guarda un deck desde su JSON crudo. Devuelve errores si es inválido. */
export function addUploadedDeck(raw: string): AddDeckResult {
  const result = parseDeckJson(raw);
  if (!result.ok) return { ok: false, errors: result.errors };
  const key = deckStoreKey(result.deck);
  writeRegistry(upsertStored(readRegistry(), { key, raw }));
  return { ok: true, deck: { key, deck: result.deck } };
}

/** Elimina un deck subido y su progreso SRS asociado. */
export function removeUploadedDeck(key: string): void {
  writeRegistry(readRegistry().filter((d) => d.key !== key));
  clearStats(key);
}
