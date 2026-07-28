/**
 * Repetición espaciada — sistema Leitner modificado (ideas §5-A).
 *
 * Módulo puro y determinista: no lee reloj ni almacenamiento por su cuenta —
 * el instante `now` se inyecta siempre. La persistencia (localStorage) vive en
 * un adaptador aparte, fuera del core, para no acoplar el algoritmo al navegador.
 *
 * FSRS (§5-B) es la evolución futura; se pospone hasta tener datos de uso reales
 * que calibrar. La `difficulty` manual (1-5) del autor ya alimenta la prioridad.
 */

/** Un repaso registrado, para el historial temporal de retención. */
export interface ReviewEvent {
  /** Instante del repaso, epoch ms. */
  readonly at: number;
  readonly correct: boolean;
  /** Caja resultante tras el repaso. */
  readonly boxLevel: number;
}

/** Estadísticas de repaso de un ejercicio. */
export interface ExerciseStats {
  readonly exerciseId: string;
  /** Errores acumulados a lo largo del tiempo. */
  readonly failures: number;
  /** Aciertos consecutivos (se reinicia a 0 al fallar). */
  readonly successStreak: number;
  /** Aciertos totales acumulados (monótono; nunca decrece). Base de los prerrequisitos. */
  readonly timesCorrect: number;
  /** Caja de Leitner (0 = recién fallado o nuevo, MAX = dominado). */
  readonly boxLevel: number;
  /** Última interacción, epoch ms. `null` si nunca se practicó. */
  readonly lastReviewed: number | null;
  /** Momento en que vuelve a tocar repaso, epoch ms. `null` = pendiente ya. */
  readonly dueAt: number | null;
  /** Historial de repasos (acotado), para la curva temporal de retención. */
  readonly history: readonly ReviewEvent[];
}

export const MAX_BOX_LEVEL = 4;

/** Máximo de repasos guardados en el historial por ejercicio. */
const MAX_HISTORY = 40;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Intervalo de espera por caja, en ms. La caja 0 vuelve en la misma sesión
 * (intervalo 0); cada caja superior espacia más el repaso.
 * Índice = boxLevel, de 0 a MAX_BOX_LEVEL.
 */
export const BOX_INTERVALS_MS: readonly number[] = [
  0,
  1 * DAY_MS,
  3 * DAY_MS,
  7 * DAY_MS,
  16 * DAY_MS,
];

/** Crea estadísticas iniciales para un ejercicio nunca practicado. */
export function initStats(exerciseId: string): ExerciseStats {
  return {
    exerciseId,
    failures: 0,
    successStreak: 0,
    timesCorrect: 0,
    boxLevel: 0,
    lastReviewed: null,
    dueAt: null,
    history: [],
  };
}

/**
 * Devuelve nuevas estadísticas tras un intento. Acertar sube una caja (hasta
 * el máximo); fallar reinicia a la caja 0 y aumenta el contador de errores.
 */
export function recordResult(
  stats: ExerciseStats,
  correct: boolean,
  now: number,
): ExerciseStats {
  const boxLevel = correct ? Math.min(stats.boxLevel + 1, MAX_BOX_LEVEL) : 0;
  const event: ReviewEvent = { at: now, correct, boxLevel };
  return {
    ...stats,
    failures: correct ? stats.failures : stats.failures + 1,
    successStreak: correct ? stats.successStreak + 1 : 0,
    timesCorrect: correct ? stats.timesCorrect + 1 : stats.timesCorrect,
    boxLevel,
    lastReviewed: now,
    dueAt: now + intervalForBox(boxLevel),
    history: [...stats.history, event].slice(-MAX_HISTORY),
  };
}

/** ¿Toca repasar este ejercicio en `now`? Los nunca practicados siempre tocan. */
export function isDue(stats: ExerciseStats, now: number): boolean {
  return stats.dueAt === null || stats.dueAt <= now;
}

/**
 * Prioridad para el modo "Refuerzo Activo": cuanto mayor, más urgente. Es una
 * heurística deliberadamente simple y ajustable, combinando tres señales:
 *  - tasa de error (failures / (racha + 1)): lo que más cuesta, primero;
 *  - retraso respecto a la fecha de repaso (en días);
 *  - dificultad manual del autor (1-5), normalizada.
 */
export function reviewPriority(
  stats: ExerciseStats,
  difficulty: number,
  now: number,
): number {
  const failureRate = stats.failures / (stats.successStreak + 1);
  const overdueDays =
    stats.dueAt === null ? 1 : Math.max(0, now - stats.dueAt) / DAY_MS;
  const difficultyWeight = difficulty / 3;
  return failureRate * 2 + overdueDays + difficultyWeight;
}

/** Estado de "salud" de un ítem según su fuerza en memoria. */
export type MemoryStatus = "new" | "learning" | "due" | "mastered";

export interface MemoryHealth {
  readonly status: MemoryStatus;
  /** Fuerza 0..1 (caja actual / caja máxima). */
  readonly strength: number;
}

/**
 * Traduce las estadísticas a un estado legible:
 *  - `new`: nunca practicado.
 *  - `mastered`: en la caja máxima y sin tocar repaso.
 *  - `due`: toca repasar (memoria debilitándose).
 *  - `learning`: en progreso, aún no dominado.
 */
export function memoryHealth(stats: ExerciseStats, now: number): MemoryHealth {
  if (stats.lastReviewed === null) return { status: "new", strength: 0 };
  const strength = stats.boxLevel / MAX_BOX_LEVEL;
  if (stats.boxLevel >= MAX_BOX_LEVEL && !isDue(stats, now)) {
    return { status: "mastered", strength: 1 };
  }
  if (isDue(stats, now)) return { status: "due", strength };
  return { status: "learning", strength };
}

/**
 * Retención estimada (0..1) según una curva del olvido exponencial:
 * `R = exp(-Δt / S)`, donde la estabilidad `S` es el intervalo de la caja
 * actual (a mayor caja, decae más lento). En el último repaso R=1; al llegar a
 * la fecha de repaso, R ≈ 0.37. Es una aproximación, no FSRS.
 */
export function estimatedRetention(stats: ExerciseStats, now: number): number {
  if (stats.lastReviewed === null) return 0;
  const elapsed = Math.max(0, now - stats.lastReviewed);
  return Math.exp(-elapsed / stabilityForBox(stats.boxLevel));
}

function stabilityForBox(boxLevel: number): number {
  const box = Math.max(0, Math.min(boxLevel, BOX_INTERVALS_MS.length - 1));
  return Math.max(BOX_INTERVALS_MS[box] ?? 0, DAY_MS / 4);
}

export interface RetentionPoint {
  readonly t: number;
  readonly r: number;
}

/**
 * Muestrea la retención estimada a lo largo del tiempo a partir del historial:
 * en cada repaso la retención salta a 1 y decae con la estabilidad de su caja
 * hasta el siguiente repaso (o `now`). Produce el "diente de sierra" del olvido
 * y refuerzo. Vacío si no hay historial.
 */
export function retentionHistory(stats: ExerciseStats, now: number): RetentionPoint[] {
  const events = stats.history;
  if (events.length === 0) return [];
  const points: RetentionPoint[] = [];
  const STEPS = 6;
  for (let i = 0; i < events.length; i++) {
    const start = events[i]!.at;
    const stability = stabilityForBox(events[i]!.boxLevel);
    const end = i < events.length - 1 ? events[i + 1]!.at : Math.max(now, start);
    for (let k = 0; k <= STEPS; k++) {
      const t = start + ((end - start) * k) / STEPS;
      points.push({ t, r: Math.exp(-(t - start) / stability) });
    }
  }
  return points;
}

function intervalForBox(boxLevel: number): number {
  const clamped = Math.max(0, Math.min(boxLevel, BOX_INTERVALS_MS.length - 1));
  // Seguro por el clamp anterior sobre un array no vacío.
  return BOX_INTERVALS_MS[clamped]!;
}
