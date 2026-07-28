/**
 * Adaptador de persistencia de estadísticas de repaso en `localStorage`.
 * Aislado del core de SRS (que es puro): aquí vive el único acoplamiento al
 * navegador. Degrada con elegancia si `localStorage` no está disponible o el
 * contenido está corrupto.
 */
import type { ExerciseStats } from "../core/srs/index.ts";

const PREFIX = "oda:stats:";

function keyFor(deckKey: string): string {
  return PREFIX + deckKey;
}

/** Carga las estadísticas de un deck. Devuelve un mapa vacío si no hay o falla. */
export function loadStats(deckKey: string): Map<string, ExerciseStats> {
  try {
    const raw = localStorage.getItem(keyFor(deckKey));
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as Record<string, ExerciseStats>;
    // Normaliza datos guardados antes de que existieran `timesCorrect`/`history`.
    return new Map(
      Object.entries(parsed).map(([id, stats]) => [
        id,
        {
          ...stats,
          timesCorrect: stats.timesCorrect ?? (stats.boxLevel > 0 ? 1 : 0),
          history: Array.isArray(stats.history) ? stats.history : [],
        },
      ]),
    );
  } catch {
    return new Map();
  }
}

/** Guarda las estadísticas de un deck. Silencioso ante fallos de escritura. */
export function saveStats(deckKey: string, stats: ReadonlyMap<string, ExerciseStats>): void {
  try {
    localStorage.setItem(keyFor(deckKey), JSON.stringify(Object.fromEntries(stats)));
  } catch {
    // Cuota llena o almacenamiento no disponible: no es fatal para practicar.
  }
}

/** Borra las estadísticas de un deck (p. ej. al eliminar un deck subido). */
export function clearStats(deckKey: string): void {
  try {
    localStorage.removeItem(keyFor(deckKey));
  } catch {
    // No es fatal.
  }
}
