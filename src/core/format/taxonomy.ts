/**
 * Taxonomía: la ruta de categoría de un ejercicio. La ruta efectiva combina la
 * ruta base del deck con la sub-ruta relativa del ejercicio.
 */
import type { Deck, Exercise } from "./schema.ts";

/**
 * Ruta de categoría efectiva de un ejercicio: `deck.path` seguido del `path`
 * relativo del ejercicio. Devuelve `[]` si ninguno está definido (sin categoría).
 */
export function effectivePath(deck: Deck, exercise: Exercise): string[] {
  return [...(deck.path ?? []), ...(exercise.path ?? [])];
}
