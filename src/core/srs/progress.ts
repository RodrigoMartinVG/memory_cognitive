/**
 * Agregación de progreso por categoría. Puro: recibe, por ejercicio, su ruta de
 * categoría y sus estadísticas de repaso, y construye un árbol donde cada nodo
 * resume su subárbol (total, pendientes de repaso, dominados, distribución de
 * cajas y progreso). Es lo que permite "saber a qué nivel estás" en una rama.
 */
import { MAX_BOX_LEVEL, isDue, type ExerciseStats } from "./leitner.ts";

export interface ProgressSummary {
  /** Nº de ejercicios en el subárbol. */
  readonly total: number;
  /** Nº que toca repasar ahora (`isDue`). */
  readonly due: number;
  /** Nº en la caja máxima (dominados). */
  readonly mastered: number;
  /** Nº bloqueados por prerrequisitos aún no cumplidos. */
  readonly locked: number;
  /** Recuento por caja, índice = boxLevel (longitud MAX_BOX_LEVEL + 1). */
  readonly boxDistribution: readonly number[];
  /** Progreso 0..1 = media de `boxLevel / MAX_BOX_LEVEL` en el subárbol. */
  readonly progress: number;
}

export interface CategoryNode extends ProgressSummary {
  /** Segmento de esta categoría (`""` en la raíz). */
  readonly name: string;
  /** Ruta completa hasta este nodo. */
  readonly path: readonly string[];
  /** Subcategorías, ordenadas alfabéticamente. */
  readonly children: readonly CategoryNode[];
}

export interface ProgressEntry {
  readonly path: readonly string[];
  readonly stats: ExerciseStats;
  /** Bloqueado por prerrequisitos aún no cumplidos. */
  readonly locked?: boolean;
}

interface MutableNode {
  name: string;
  path: string[];
  total: number;
  due: number;
  mastered: number;
  locked: number;
  boxDistribution: number[];
  boxSum: number;
  children: Map<string, MutableNode>;
}

/**
 * Construye el árbol de progreso. Cada ejercicio contribuye a la raíz y a todos
 * los nodos de su ruta, de modo que cada nodo agrega su subárbol completo.
 */
export function buildProgressTree(entries: readonly ProgressEntry[], now: number): CategoryNode {
  const root = emptyNode("", []);

  for (const entry of entries) {
    const due = isDue(entry.stats, now);
    const locked = entry.locked ?? false;
    let node = root;
    contribute(node, entry.stats, due, locked);
    for (const segment of entry.path) {
      let child = node.children.get(segment);
      if (!child) {
        child = emptyNode(segment, [...node.path, segment]);
        node.children.set(segment, child);
      }
      contribute(child, entry.stats, due, locked);
      node = child;
    }
  }

  return finalize(root);
}

function emptyNode(name: string, path: string[]): MutableNode {
  return {
    name,
    path,
    total: 0,
    due: 0,
    mastered: 0,
    locked: 0,
    boxDistribution: new Array<number>(MAX_BOX_LEVEL + 1).fill(0),
    boxSum: 0,
    children: new Map(),
  };
}

function contribute(node: MutableNode, stats: ExerciseStats, due: boolean, locked: boolean): void {
  node.total += 1;
  if (due) node.due += 1;
  if (locked) node.locked += 1;
  if (stats.boxLevel >= MAX_BOX_LEVEL) node.mastered += 1;
  const box = Math.max(0, Math.min(stats.boxLevel, MAX_BOX_LEVEL));
  node.boxDistribution[box] = (node.boxDistribution[box] ?? 0) + 1;
  node.boxSum += box;
}

function finalize(node: MutableNode): CategoryNode {
  const children = [...node.children.values()]
    .map(finalize)
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    name: node.name,
    path: node.path,
    total: node.total,
    due: node.due,
    mastered: node.mastered,
    locked: node.locked,
    boxDistribution: node.boxDistribution,
    progress: node.total === 0 ? 0 : node.boxSum / (node.total * MAX_BOX_LEVEL),
    children,
  };
}
