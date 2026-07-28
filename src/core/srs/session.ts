/**
 * Construcción de la cola de práctica a partir de las estadísticas de repaso.
 * Puro: recibe los ítems, sus estadísticas y el instante `now`, y devuelve el
 * orden de ejercicios a practicar. No conoce el formato ni el DOM.
 */
import { initStats, isDue, reviewPriority, type ExerciseStats } from "./leitner.ts";

/** Dificultad por defecto cuando el autor no la especificó. */
export const DEFAULT_DIFFICULTY = 3;

/** Un ejercicio candidato a practicar, con su dificultad manual. */
export interface PracticeItem {
  readonly exerciseId: string;
  /** Dificultad 1-5; si el autor la omitió, usar `DEFAULT_DIFFICULTY`. */
  readonly difficulty: number;
}

export type PracticeMode =
  /** Orden del autor, tal cual. */
  | "sequential"
  /** Sólo los que tocan repasar hoy, en orden del autor. */
  | "due"
  /** Todos, ordenados por prioridad de refuerzo (los más flojos primero). */
  | "reinforce";

/**
 * Devuelve los ids de ejercicio en el orden en que deben practicarse según el
 * modo. Los ejercicios sin estadísticas se tratan como nuevos (siempre tocan).
 */
export function buildQueue(
  items: readonly PracticeItem[],
  statsById: ReadonlyMap<string, ExerciseStats>,
  mode: PracticeMode,
  now: number,
): string[] {
  const statsFor = (item: PracticeItem): ExerciseStats =>
    statsById.get(item.exerciseId) ?? initStats(item.exerciseId);

  switch (mode) {
    case "sequential":
      return items.map((item) => item.exerciseId);

    case "due":
      return items
        .filter((item) => isDue(statsFor(item), now))
        .map((item) => item.exerciseId);

    case "reinforce":
      return [...items]
        .map((item) => ({
          id: item.exerciseId,
          priority: reviewPriority(statsFor(item), item.difficulty, now),
        }))
        .sort((a, b) => b.priority - a.priority)
        .map((entry) => entry.id);
  }
}
