/**
 * Capa de biblioteca: reúne los ejercicios de todos los decks en un "pool"
 * común, calcula la ruta de categoría de cada uno y prepara sesiones de
 * práctica (por deck o por rama del árbol). Puentea el formato + el SRS + la
 * persistencia, pero sin lógica de UI.
 *
 * Identidad global de un ejercicio = `deckKey::exerciseId`, para poder mezclar
 * ejercicios de distintos decks sin colisiones de id.
 */
import { effectivePath, type Deck, type Exercise, type TheoryNote } from "../core/format/index.ts";
import {
  DEFAULT_DIFFICULTY,
  buildQueue,
  estimatedRetention,
  initStats,
  isDue,
  memoryHealth,
  type ExerciseStats,
  type MemoryHealth,
  type PracticeItem,
  type PracticeMode,
  type ProgressEntry,
} from "../core/srs/index.ts";
import type { LoadedDeck } from "../content/loadDecks.ts";
import { loadStats } from "../persistence/statsStore.ts";

export interface PoolItem {
  readonly deckKey: string;
  readonly exercise: Exercise;
  /** Ruta de categoría efectiva (deck.path + exercise.path). */
  readonly path: readonly string[];
  readonly difficulty: number;
  /** Ids de prerrequisitos (ejercicios del mismo deck). */
  readonly requires: readonly string[];
  /** Notas teóricas del deck (para resolver `theoryRefs`). */
  readonly theory: readonly TheoryNote[];
}

export type StatsByDeck = ReadonlyMap<string, ReadonlyMap<string, ExerciseStats>>;

/** Aplana todos los decks en un pool de ejercicios con su ruta y dificultad. */
export function collectPool(decks: readonly LoadedDeck[]): PoolItem[] {
  const pool: PoolItem[] = [];
  for (const { key, deck } of decks) {
    for (const exercise of deck.exercises) {
      pool.push({
        deckKey: key,
        exercise,
        path: effectivePath(deck, exercise),
        difficulty: exercise.difficulty ?? DEFAULT_DIFFICULTY,
        requires: exercise.requires ?? [],
        theory: deck.theory ?? [],
      });
    }
  }
  return pool;
}

/** Carga las estadísticas de repaso de cada deck desde la persistencia. */
export function loadStatsByDeck(decks: readonly LoadedDeck[]): Map<string, Map<string, ExerciseStats>> {
  return new Map(decks.map(({ key }) => [key, loadStats(key)]));
}

/**
 * ¿Está desbloqueado el ejercicio? Lo está si todos sus prerrequisitos (del
 * mismo deck) se han acertado al menos una vez (`timesCorrect > 0`).
 */
export function isUnlocked(item: PoolItem, statsByDeck: StatsByDeck): boolean {
  if (item.requires.length === 0) return true;
  const deckStats = statsByDeck.get(item.deckKey);
  return item.requires.every((reqId) => (deckStats?.get(reqId)?.timesCorrect ?? 0) > 0);
}

/** Entradas para el árbol de progreso: ruta, estadísticas y si está bloqueado. */
export function progressEntries(pool: readonly PoolItem[], statsByDeck: StatsByDeck): ProgressEntry[] {
  return pool.map((item) => ({
    path: item.path,
    stats: statsFor(item, statsByDeck),
    locked: !isUnlocked(item, statsByDeck),
  }));
}

/** Ejercicios cuya ruta efectiva empieza por `prefix` (la rama seleccionada). */
export function filterByPath(pool: readonly PoolItem[], prefix: readonly string[]): PoolItem[] {
  return pool.filter((item) => pathStartsWith(item.path, prefix));
}

interface TheoryEntry {
  readonly note: TheoryNote;
  readonly path: string[];
}

/** Reúne las notas teóricas de todos los decks con su ruta de categoría efectiva. */
export function collectTheory(decks: readonly LoadedDeck[]): TheoryEntry[] {
  const entries: TheoryEntry[] = [];
  for (const { deck } of decks) {
    for (const note of deck.theory ?? []) {
      entries.push({ note, path: [...(deck.path ?? []), ...(note.path ?? [])] });
    }
  }
  return entries;
}

/**
 * Notas teóricas relevantes a una categoría: las que están en la misma rama que
 * `path` (una es prefijo de la otra) → se ven la teoría general de la materia y
 * la específica de la subcategoría en la que se está.
 */
export function theoryOnBranch(entries: readonly TheoryEntry[], path: readonly string[]): TheoryNote[] {
  return entries
    .filter((e) => pathStartsWith(e.path, path) || pathStartsWith(path, e.path))
    .map((e) => e.note);
}

export interface ExerciseHealth {
  readonly item: PoolItem;
  readonly health: MemoryHealth;
  /** Retención estimada 0..1 (curva del olvido) en `now`. */
  readonly retention: number;
  readonly stats: ExerciseStats;
  readonly locked: boolean;
}

/**
 * Ejercicios que están directamente en `path` (no en subcategorías), con su
 * estado de salud en memoria, retención estimada y si están bloqueados.
 */
export function exercisesAt(
  pool: readonly PoolItem[],
  statsByDeck: StatsByDeck,
  path: readonly string[],
  now: number,
): ExerciseHealth[] {
  return pool
    .filter((item) => item.path.length === path.length && pathStartsWith(item.path, path))
    .map((item) => {
      const stats = statsFor(item, statsByDeck);
      return {
        item,
        health: memoryHealth(stats, now),
        retention: estimatedRetention(stats, now),
        stats,
        locked: !isUnlocked(item, statsByDeck),
      };
    });
}

/**
 * Ordena un conjunto de ejercicios en una cola de práctica según el modo,
 * usando la identidad global para no colisionar entre decks. **Incluye los
 * bloqueados**: al elegir explícitamente una categoría, el alumno puede practicar
 * todo (los candados solo condicionan el repaso automático global, `buildReviewQueue`).
 */
export function orderSession(
  items: readonly PoolItem[],
  statsByDeck: StatsByDeck,
  mode: PracticeMode,
  now: number,
): PoolItem[] {
  const byGlobalId = new Map(items.map((item) => [globalId(item), item]));
  const practiceItems: PracticeItem[] = items.map((item) => ({
    exerciseId: globalId(item),
    difficulty: item.difficulty,
  }));
  const statsMap = new Map(items.map((item) => [globalId(item), statsFor(item, statsByDeck)]));
  const ordered = buildQueue(practiceItems, statsMap, mode, now);
  return ordered.flatMap((id) => {
    const item = byGlobalId.get(id);
    return item ? [item] : [];
  });
}

export function globalId(item: PoolItem): string {
  return `${item.deckKey}::${item.exercise.id}`;
}

/**
 * Cola del **repaso global** consciente de cobertura: prioriza lo que **toca
 * repasar** (vencido) y, para completar, lo **menos visto recientemente** (los
 * nunca practicados cuentan como los más antiguos). Así, sesión a sesión, se van
 * **barriendo todos** los ejercicios en vez de repetir siempre los mismos.
 * `limit` acota la longitud de la sesión (`null` = sin tope). Excluye lo bloqueado.
 */
export function buildReviewQueue(
  items: readonly PoolItem[],
  statsByDeck: StatsByDeck,
  now: number,
  limit: number | null,
): PoolItem[] {
  const scored = items
    .filter((item) => isUnlocked(item, statsByDeck))
    .map((item) => {
      const stats = statsFor(item, statsByDeck);
      return { item, due: isDue(stats, now), last: stats.lastReviewed ?? 0 };
    });
  // Vencidos primero; dentro de cada grupo, el menos-recientemente-repasado primero.
  scored.sort((a, b) => Number(b.due) - Number(a.due) || a.last - b.last);
  const ordered = scored.map((s) => s.item);
  return limit === null ? ordered : ordered.slice(0, limit);
}

/** Acota una cola ya ordenada a la longitud de sesión (`null` = sin tope). */
export function capSession(items: readonly PoolItem[], limit: number | null): PoolItem[] {
  return limit === null ? [...items] : items.slice(0, limit);
}

/**
 * ¿Entra el ejercicio en el alcance del repaso global? El alcance se guarda como
 * un conjunto de rutas de categoría **excluidas** (por defecto vacío = todo
 * incluido). Un ejercicio queda fuera si alguna categoría de su ruta (o ella
 * misma) está excluida. Las claves de ruta son `path.join("/")`.
 */
export function inReviewScope(item: PoolItem, excluded: ReadonlySet<string>): boolean {
  if (excluded.size === 0) return true;
  for (let i = 1; i <= item.path.length; i++) {
    if (excluded.has(item.path.slice(0, i).join("/"))) return false;
  }
  return true;
}

// --- Exportación ---

/**
 * Construye un deck reimportable a partir de un subconjunto de ejercicios.
 * Garantiza ids únicos (los subconjuntos pueden cruzar decks), remapea
 * `requires` a los nuevos ids (descartando los que apunten fuera del
 * subconjunto) y reescribe cada `path` como relativo a `basePath`.
 */
export function buildExportDeck(
  items: readonly PoolItem[],
  title: string,
  basePath: readonly string[],
): Deck {
  const idByGlobal = new Map<string, string>();
  const used = new Set<string>();
  for (const item of items) {
    let id = item.exercise.id;
    while (used.has(id)) id += "_";
    used.add(id);
    idByGlobal.set(globalId(item), id);
  }

  const exercises = items.map((item): Exercise => {
    const clone = structuredClone(item.exercise) as Exercise;
    delete clone.path;
    delete clone.requires;

    const result: Exercise = { ...clone, id: idByGlobal.get(globalId(item))! };

    const remainder = item.path.slice(basePath.length);
    if (remainder.length > 0) result.path = remainder;

    const requires = item.exercise.requires
      ?.map((r) => idByGlobal.get(`${item.deckKey}::${r}`))
      .filter((x): x is string => x !== undefined);
    if (requires && requires.length > 0) result.requires = requires;

    return result;
  });

  return {
    schema: "oda-puzzle/0.1",
    title,
    ...(basePath.length > 0 ? { path: [...basePath] } : {}),
    exercises,
  };
}

export interface CategoryGroup {
  readonly name: string;
  readonly path: string[];
  readonly items: PoolItem[];
}

/** Agrupa los ejercicios por su categoría hija inmediata bajo `basePath`. */
export function groupByChildCategory(
  items: readonly PoolItem[],
  basePath: readonly string[],
): CategoryGroup[] {
  const groups = new Map<string, PoolItem[]>();
  for (const item of items) {
    const remainder = item.path.slice(basePath.length);
    const key = remainder[0] ?? "General";
    let group = groups.get(key);
    if (!group) {
      group = [];
      groups.set(key, group);
    }
    group.push(item);
  }
  return [...groups.entries()].map(([name, groupItems]) => ({
    name,
    // "General" agrupa los ejercicios que están directamente en `basePath`.
    path: name === "General" ? [...basePath] : [...basePath, name],
    items: groupItems,
  }));
}

function statsFor(item: PoolItem, statsByDeck: StatsByDeck): ExerciseStats {
  return statsByDeck.get(item.deckKey)?.get(item.exercise.id) ?? initStats(item.exercise.id);
}

function pathStartsWith(path: readonly string[], prefix: readonly string[]): boolean {
  return prefix.length <= path.length && prefix.every((seg, i) => path[i] === seg);
}
