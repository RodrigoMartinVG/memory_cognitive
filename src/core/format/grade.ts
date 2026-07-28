/**
 * Corrección de respuestas. Puro y sin dependencias de UI: dado un ejercicio
 * y la respuesta del usuario, decide si es correcta. Vive en el core (no en
 * los renderers) para que la lógica de acierto sea testeable de forma aislada.
 */
import { normalizeLatex } from "./latexNormalize.ts";
import type {
  ClozeExercise,
  DerivationExercise,
  Exercise,
  FormulaExercise,
  GraphPointExercise,
  MathInputExercise,
  HotspotExercise,
  LabelingExercise,
  MatchingExercise,
  MultipleChoiceExercise,
  NumericExercise,
  PuzzleDragExercise,
  SequenceOrderExercise,
  SyntaxTreeExercise,
  TextInputExercise,
} from "./schema.ts";

/**
 * Corrección genérica: despacha por tipo de ejercicio y aplica el grader que
 * corresponde. `answer` es la respuesta específica de ese tipo (el renderer del
 * tipo la produce, así que el cast por rama es seguro). Un `multi_part` es
 * correcto si todas sus partes lo son; su respuesta es `{ [partId]: respuesta }`.
 */
export function gradeExercise(exercise: Exercise, answer: unknown): boolean {
  switch (exercise.type) {
    case "puzzle_drag":
      return gradePuzzleDrag(exercise, (answer ?? {}) as PuzzleDragAnswer);
    case "sequence_order":
      return gradeSequenceOrder(exercise, (answer ?? []) as SequenceOrderAnswer);
    case "matching":
      return gradeMatching(exercise, (answer ?? {}) as MatchingAnswer);
    case "multiple_choice":
      return gradeMultipleChoice(exercise, (answer ?? []) as MultipleChoiceAnswer);
    case "labeling":
      return gradeLabeling(exercise, (answer ?? {}) as LabelingAnswer);
    case "syntax_tree":
      return exercise.mode === "build"
        ? gradeSyntaxTreeBuild(exercise, (answer ?? []) as SyntaxBuildAnswer)
        : gradeSyntaxTree(exercise, (answer ?? {}) as SyntaxTreeAnswer);
    case "text_input":
      return typeof answer === "string" && gradeTextInput(exercise, answer);
    case "numeric":
      return typeof answer === "number" && gradeNumeric(exercise, answer);
    case "math_input":
      return typeof answer === "string" && gradeMathInput(exercise, answer);
    case "hotspot":
      return gradeHotspot(exercise, (answer ?? {}) as HotspotAnswer);
    case "derivation":
      return gradeDerivation(exercise, (answer ?? {}) as DerivationAnswer);
    case "cloze":
      return gradeCloze(exercise, (answer ?? {}) as ClozeAnswer);
    case "formula":
      return gradeFormula(exercise, (answer ?? {}) as FormulaAnswer);
    case "graph_point":
      return gradeGraphPoint(exercise, (answer ?? {}) as GraphPointAnswer);
    case "multi_part": {
      const answers = (answer ?? {}) as Record<string, unknown>;
      return exercise.parts.every((part) => gradeExercise(part, answers[part.id]));
    }
  }
}

/** Respuesta de `puzzle_drag`: token colocado en cada slot (o `null` si vacío). */
export type PuzzleDragAnswer = Readonly<Record<string, string | null>>;

/**
 * Corrige un relleno de huecos (compartido por `puzzle_drag` y `cloze`). Un slot
 * dentro de un grupo conmutativo acepta cualquier permutación de las soluciones
 * de ese grupo; los slots fuera de todo grupo deben coincidir exactamente.
 */
export function gradeSlots(
  solution: Readonly<Record<string, string>>,
  commutativeGroups: readonly (readonly string[])[] | undefined,
  answer: PuzzleDragAnswer,
): boolean {
  const slotIds = Object.keys(solution);

  // Todos los slots deben estar rellenos.
  if (slotIds.some((slotId) => answer[slotId] == null)) return false;

  const groupedSlots = new Set<string>();
  for (const group of commutativeGroups ?? []) {
    const expected = group.map((slotId) => solution[slotId]);
    const actual = group.map((slotId) => answer[slotId]);
    if (!sameMultiset(expected, actual)) return false;
    for (const slotId of group) groupedSlots.add(slotId);
  }

  for (const slotId of slotIds) {
    if (groupedSlots.has(slotId)) continue;
    if (answer[slotId] !== solution[slotId]) return false;
  }

  return true;
}

/** Corrige un `puzzle_drag`. Ver `gradeSlots`. */
export function gradePuzzleDrag(exercise: PuzzleDragExercise, answer: PuzzleDragAnswer): boolean {
  return gradeSlots(exercise.solution, exercise.commutativeGroups, answer);
}

/** Respuesta de `cloze`: para cada slot, el token colocado (o `null`). */
export type ClozeAnswer = PuzzleDragAnswer;

/** Corrige un `cloze` (pasaje con huecos). Misma mecánica que `puzzle_drag`. */
export function gradeCloze(exercise: ClozeExercise, answer: ClozeAnswer): boolean {
  return gradeSlots(exercise.solution, exercise.commutativeGroups, answer);
}

/** Respuesta de `formula`: para cada hueco de la fórmula, el token colocado (o `null`). */
export type FormulaAnswer = PuzzleDragAnswer;

/** Corrige una reconstrucción de fórmula. Misma mecánica de huecos que `puzzle_drag`. */
export function gradeFormula(exercise: FormulaExercise, answer: FormulaAnswer): boolean {
  return gradeSlots(exercise.solution, exercise.commutativeGroups, answer);
}

/** Respuesta de `sequence_order`: ids de los pasos en el orden elegido. */
export type SequenceOrderAnswer = readonly string[];

/**
 * Corrige una secuenciación contra el orden del autor, admitiendo grupos de
 * pasos intercambiables: los miembros de un grupo deben ocupar las mismas
 * posiciones que en el orden canónico, pero en cualquier orden entre sí; los
 * pasos fuera de todo grupo deben ir en su posición exacta.
 */
export function gradeSequenceOrder(
  exercise: SequenceOrderExercise,
  orderedIds: SequenceOrderAnswer,
): boolean {
  const canonical = exercise.steps.map((step) => step.id);
  if (orderedIds.length !== canonical.length) return false;

  const groupedPositions = new Set<number>();
  for (const group of exercise.interchangeableGroups ?? []) {
    const members = new Set(group);
    const positions = canonical.flatMap((id, i) => (members.has(id) ? [i] : []));
    const placed = positions.map((i) => orderedIds[i]!);
    if (!sameSet(placed, group)) return false;
    for (const i of positions) groupedPositions.add(i);
  }

  for (let i = 0; i < canonical.length; i++) {
    if (groupedPositions.has(i)) continue;
    if (orderedIds[i] !== canonical[i]) return false;
  }
  return true;
}

/** Respuesta de `matching`: para cada `pair.id` de la izquierda, el `pair.id` derecho asignado. */
export type MatchingAnswer = Readonly<Record<string, string | null>>;

/** Corrige un emparejamiento: cada izquierda debe apuntar a su propia derecha. */
export function gradeMatching(
  exercise: MatchingExercise,
  answer: MatchingAnswer,
): boolean {
  return exercise.pairs.every((pair) => answer[pair.id] === pair.id);
}

/** Respuesta de `multiple_choice`: ids de las opciones seleccionadas. */
export type MultipleChoiceAnswer = readonly string[];

/** Corrige una opción múltiple por igualdad de conjuntos con las correctas. */
export function gradeMultipleChoice(
  exercise: MultipleChoiceExercise,
  selectedIds: MultipleChoiceAnswer,
): boolean {
  return sameSet(selectedIds, exercise.correctOptionIds);
}

/** Respuesta de `text_input`: el texto escrito. */
export type TextInputAnswer = string;

/** Corrige texto libre: coincidencia con alguna variante, normalizando espacios/mayúsculas. */
export function gradeTextInput(exercise: TextInputExercise, value: TextInputAnswer): boolean {
  const normalize = (s: string): string => {
    const collapsed = s.trim().replace(/\s+/g, " ");
    return exercise.caseSensitive ? collapsed : collapsed.toLowerCase();
  };
  const target = normalize(value);
  return target.length > 0 && exercise.answers.some((a) => normalize(a) === target);
}

/** Respuesta de `math_input`: la fórmula LaTeX escrita por el alumno. */
export type MathInputAnswer = string;

/** Corrige una fórmula escrita: coincide con alguna respuesta tras normalizar la escritura. */
export function gradeMathInput(exercise: MathInputExercise, value: MathInputAnswer): boolean {
  const target = normalizeLatex(value);
  return target.length > 0 && exercise.answers.some((a) => normalizeLatex(a) === target);
}

/** Respuesta de `numeric`: el número introducido. */
export type NumericAnswer = number;

/** Corrige un valor numérico dentro de la tolerancia absoluta (exacto por defecto). */
export function gradeNumeric(exercise: NumericExercise, value: NumericAnswer): boolean {
  if (!Number.isFinite(value)) return false;
  return Math.abs(value - exercise.answer) <= (exercise.tolerance ?? 0);
}

/** Respuesta de `derivation`: para cada `row.id`, la justificación elegida (o `null`). */
export type DerivationAnswer = Readonly<Record<string, string | null>>;

/** Corrige una derivación: cada fila debe llevar su justificación correcta. */
export function gradeDerivation(exercise: DerivationExercise, answer: DerivationAnswer): boolean {
  return exercise.rows.every((row) => answer[row.id] === row.justificationId);
}

/** Respuesta de `graph_point`: para cada punto, su posición `[x, y]` actual. */
export type GraphPointAnswer = Readonly<Record<string, readonly [number, number]>>;

/** Corrige una figura interactiva: cada punto debe caer dentro de su tolerancia. */
export function gradeGraphPoint(exercise: GraphPointExercise, answer: GraphPointAnswer): boolean {
  return exercise.points.every((point) => {
    const pos = answer[point.id];
    if (!pos) return false;
    const tol = point.tolerance ?? 0.5;
    return Math.hypot(pos[0] - point.target[0], pos[1] - point.target[1]) <= tol;
  });
}

/** Respuesta de `hotspot`: para cada `target.id`, la etiqueta asignada (o `null`). */
export type HotspotAnswer = Readonly<Record<string, string | null>>;

/** Corrige un diagrama etiquetado: cada punto debe llevar su etiqueta correcta. */
export function gradeHotspot(exercise: HotspotExercise, answer: HotspotAnswer): boolean {
  return exercise.targets.every((target) => answer[target.id] === target.labelId);
}

/** Respuesta de `labeling`: para cada `item.id`, la etiqueta asignada (o `null`). */
export type LabelingAnswer = Readonly<Record<string, string | null>>;

/** Corrige un etiquetado: cada elemento debe llevar su etiqueta correcta. */
export function gradeLabeling(exercise: LabelingExercise, answer: LabelingAnswer): boolean {
  return exercise.items.every((item) => answer[item.id] === item.labelId);
}

/** Respuesta de `syntax_tree`: para cada constituyente, la etiqueta asignada (o `null`). */
export type SyntaxTreeAnswer = Readonly<Record<string, string | null>>;

/** Corrige un análisis sintáctico (modo `label`): cada constituyente lleva su etiqueta correcta. */
export function gradeSyntaxTree(exercise: SyntaxTreeExercise, answer: SyntaxTreeAnswer): boolean {
  return exercise.constituents.every((c) => answer[c.id] === c.labelId);
}

/** Respuesta de `syntax_tree` modo `build`: las estructuras que ha marcado el alumno. */
export type SyntaxBuildAnswer = readonly { readonly from: number; readonly to: number; readonly labelId: string }[];

/** Corrige el modo `build`: el conjunto de `(from, to, labelId)` debe coincidir con el objetivo. */
export function gradeSyntaxTreeBuild(exercise: SyntaxTreeExercise, answer: SyntaxBuildAnswer): boolean {
  const key = (c: { from: number; to: number; labelId: string }): string => `${c.from}:${c.to}:${c.labelId}`;
  const target = new Set(exercise.constituents.map(key));
  const student = new Set(answer.map(key));
  return target.size === student.size && [...target].every((k) => student.has(k));
}

// --- Helpers ---

function sameMultiset<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a.length !== b.length) return false;
  const counts = new Map<T, number>();
  for (const value of a) counts.set(value, (counts.get(value) ?? 0) + 1);
  for (const value of b) {
    const remaining = counts.get(value);
    if (!remaining) return false;
    counts.set(value, remaining - 1);
  }
  return true;
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return set.size === b.length && b.every((value) => set.has(value));
}
