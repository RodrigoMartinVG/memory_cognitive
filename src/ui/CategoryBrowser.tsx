import { useState } from "react";
import {
  Anchor,
  Badge,
  Breadcrumbs,
  Button,
  Group,
  Paper,
  Progress,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { MAX_BOX_LEVEL, retentionHistory, type CategoryNode, type MemoryStatus } from "../core/srs/index.ts";
import type { ExerciseHealth, PoolItem } from "../library/library.ts";
import type { ExerciseType, TheoryNote } from "../core/format/index.ts";
import { MathText } from "./math/MathText.tsx";
import { RetentionChart } from "./RetentionChart.tsx";
import { PlantIndicator } from "./PlantIndicator.tsx";
import { TheoryModal } from "./TheoryModal.tsx";

interface CategoryBrowserProps {
  readonly root: CategoryNode;
  /** Iniciar práctica de una rama: recibe su ruta y una etiqueta legible. */
  readonly onPractice: (path: readonly string[], label: string) => void;
  /** Ejercicios directos de una categoría (para listarlos con su salud). */
  readonly getExercises: (path: readonly string[]) => ExerciseHealth[];
  /** Practicar un ejercicio concreto. */
  readonly onPracticeItem: (item: PoolItem) => void;
  /** Notas teóricas relevantes a una categoría (para verlas fuera de la práctica). */
  readonly getTheory: (path: readonly string[]) => TheoryNote[];
}

/**
 * Navegador de categorías: se entra en una categoría (drill-in con migas de pan)
 * y se ven sus subcategorías y sus ejercicios (con estado de salud en memoria y
 * opción de practicar uno puntual). Compacto por defecto.
 */
export function CategoryBrowser({
  root,
  onPractice,
  getExercises,
  onPracticeItem,
  getTheory,
}: CategoryBrowserProps) {
  const [focus, setFocus] = useState<readonly string[]>([]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [theoryOpen, setTheoryOpen] = useState(false);
  const focused = nodeAt(root, focus);
  const theoryHere = getTheory(focused.path);

  function toggle(key: string): void {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  if (root.children.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        Aún no hay categorías. Añade `path` a los decks para organizarlos.
      </Text>
    );
  }

  const exercisesHere = getExercises(focused.path);

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="nowrap">
        <Breadcrumbs separator="›">
          <Anchor
            component="button"
            type="button"
            {...(focus.length === 0 ? { c: "dimmed" } : {})}
            onClick={() => setFocus([])}
          >
            Todo
          </Anchor>
          {focus.map((seg, i) => (
            <Anchor
              component="button"
              type="button"
              key={`${seg}-${i}`}
              {...(i === focus.length - 1 ? { c: "dimmed" } : {})}
              onClick={() => setFocus(focus.slice(0, i + 1))}
            >
              {seg}
            </Anchor>
          ))}
        </Breadcrumbs>
        <Group gap="xs" wrap="nowrap">
          {theoryHere.length > 0 && (
            <Button
              size="compact-sm"
              variant="default"
              onClick={() => setTheoryOpen(true)}
            >
              📖 Teoría
            </Button>
          )}
          <Button size="compact-sm" onClick={() => onPractice(focused.path, focused.name || "Todo")}>
            Practicar todo
          </Button>
        </Group>
      </Group>

      {theoryHere.length > 0 && (
        <TheoryModal opened={theoryOpen} onClose={() => setTheoryOpen(false)} notes={theoryHere} />
      )}

      <Text size="xs" c="dimmed">
        {focused.mastered}/{focused.total} dominados · {focused.due} por repasar
      </Text>

      {focused.children.length > 0 && (
        <Stack gap="xs">
          {focused.children.map((child) => (
            <CategoryItem
              key={child.name}
              node={child}
              depth={0}
              expanded={expanded}
              onToggle={toggle}
              onEnter={setFocus}
              onPractice={onPractice}
            />
          ))}
        </Stack>
      )}

      {exercisesHere.length > 0 && (
        <Stack gap="xs">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Ejercicios
          </Text>
          {exercisesHere.map((entry) => (
            <ExerciseRow
              key={`${entry.item.deckKey}::${entry.item.exercise.id}`}
              entry={entry}
              onPractice={onPracticeItem}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}

interface CategoryItemProps {
  readonly node: CategoryNode;
  readonly depth: number;
  readonly expanded: ReadonlySet<string>;
  readonly onToggle: (key: string) => void;
  readonly onEnter: (path: readonly string[]) => void;
  readonly onPractice: (path: readonly string[], label: string) => void;
}

function CategoryItem({ node, depth, expanded, onToggle, onEnter, onPractice }: CategoryItemProps) {
  const key = node.path.join("/");
  const hasChildren = node.children.length > 0;
  const isOpen = expanded.has(key);

  return (
    <div style={{ paddingLeft: depth * 14 }}>
      <Paper withBorder p="sm" radius="md">
        <Group justify="space-between" wrap="nowrap" gap="sm">
          <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
            {hasChildren ? (
              <UnstyledButton
                onClick={() => onToggle(key)}
                aria-label={isOpen ? "Colapsar" : "Expandir"}
                style={{ width: 16, textAlign: "center", flexShrink: 0 }}
              >
                <Text c="dimmed">{isOpen ? "▾" : "▸"}</Text>
              </UnstyledButton>
            ) : (
              <span style={{ width: 16, flexShrink: 0 }} />
            )}
            <div style={{ minWidth: 0 }}>
              {/* Entrar en la categoría (también las hoja, para ver sus ejercicios). */}
              <UnstyledButton onClick={() => onEnter(node.path)}>
                <Text fw={500} truncate>
                  {node.name}
                </Text>
              </UnstyledButton>
              <Group gap="xs" mt={2}>
                <Text size="xs" c="dimmed">
                  {node.mastered}/{node.total} dominados
                </Text>
                {node.due > 0 && (
                  <Badge size="sm" variant="light" color="gray">
                    {node.due} por repasar
                  </Badge>
                )}
                {node.locked > 0 && (
                  <Badge size="sm" variant="outline" color="gray">
                    🔒 {node.locked}
                  </Badge>
                )}
              </Group>
            </div>
          </Group>
          <Button
            size="compact-sm"
            variant="light"
            onClick={() => onPractice(node.path, node.name)}
            style={{ flexShrink: 0 }}
          >
            Practicar
          </Button>
        </Group>
        <Progress mt={8} size="sm" value={node.progress * 100} color={node.progress >= 1 ? "green" : "gray"} />
      </Paper>

      {hasChildren && isOpen && (
        <Stack gap="xs" mt="xs">
          {node.children.map((child) => (
            <CategoryItem
              key={child.name}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              onToggle={onToggle}
              onEnter={onEnter}
              onPractice={onPractice}
            />
          ))}
        </Stack>
      )}
    </div>
  );
}

const HEALTH: Record<MemoryStatus, { label: string; color: string }> = {
  new: { label: "Nuevo", color: "gray" },
  learning: { label: "Aprendiendo", color: "blue" },
  due: { label: "Repasar", color: "orange" },
  mastered: { label: "Dominado", color: "green" },
};

const TYPE_LABEL: Record<ExerciseType, string> = {
  puzzle_drag: "Rellenar",
  sequence_order: "Ordenar",
  matching: "Emparejar",
  multiple_choice: "Opción múltiple",
  labeling: "Etiquetar",
  text_input: "Respuesta",
  numeric: "Numérico",
  hotspot: "Diagrama",
  derivation: "Demostración",
  cloze: "Demostración (prosa)",
  formula: "Reconstruir fórmula",
  math_input: "Escribir fórmula",
  syntax_tree: "Análisis sintáctico",
  graph_point: "Gráfica interactiva",
  multi_part: "Compuesto",
};

function ExerciseRow({
  entry,
  onPractice,
}: {
  entry: ExerciseHealth;
  onPractice: (item: PoolItem) => void;
}) {
  const { item, health, retention, stats, locked } = entry;
  const h = HEALTH[health.status];
  const [open, setOpen] = useState(false);
  const now = Date.now();

  return (
    <Paper withBorder p="xs" radius="sm">
      <Group justify="space-between" wrap="nowrap" gap="sm">
        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
          <UnstyledButton
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Ocultar detalle" : "Ver detalle"}
            style={{ width: 16, flexShrink: 0, textAlign: "center" }}
          >
            <Text c="dimmed" size="sm">
              {open ? "▾" : "▸"}
            </Text>
          </UnstyledButton>
          <PlantIndicator health={health} retention={retention} />
          <div style={{ minWidth: 0 }}>
            <Text size="sm" lineClamp={1}>
              <MathText>{item.exercise.prompt}</MathText>
            </Text>
            <Group gap="xs" mt={4} align="center">
              <Text size="xs" c="dimmed">
                {h.label}
              </Text>
              <Text size="xs" c="dimmed">
                · {TYPE_LABEL[item.exercise.type]}
              </Text>
              {locked && (
                <Badge
                  size="xs"
                  variant="outline"
                  color="gray"
                  title="Bloqueado por prerrequisitos (aún no acertaste los ejercicios previos de su ruta). Puedes practicarlo igualmente pulsando «Practicar»."
                >
                  🔒 bloqueado
                </Badge>
              )}
            </Group>
          </div>
        </Group>
        <Button
          size="compact-xs"
          variant={locked ? "default" : "light"}
          onClick={() => onPractice(item)}
          style={{ flexShrink: 0 }}
          title={locked ? "Bloqueado en las rutas automáticas, pero puedes practicarlo ahora." : undefined}
        >
          Practicar
        </Button>
      </Group>

      {open && (
        <Stack gap={6} mt="sm" pl={24}>
          <Group justify="space-between">
            <Text size="xs" c="dimmed">
              Recuerdo estimado (curva del olvido)
            </Text>
            <Text size="xs" c="dimmed" style={{ fontVariantNumeric: "tabular-nums" }}>
              {Math.round(retention * 100)}%
            </Text>
          </Group>
          {stats.history.length > 0 ? (
            <RetentionChart
              points={retentionHistory(stats, now)}
              events={stats.history}
              color={h.color}
            />
          ) : (
            <>
              <Progress value={retention * 100} size="sm" color={h.color} />
              <Text size="xs" c="dimmed">
                Practica este ejercicio para ver su curva de progreso en el tiempo.
              </Text>
            </>
          )}
          <Group gap="lg" mt={4}>
            <Text size="xs" c="dimmed">
              Caja {stats.boxLevel}/{MAX_BOX_LEVEL}
            </Text>
            <Text size="xs" c="dimmed">
              Aciertos: {stats.timesCorrect}
            </Text>
            <Text size="xs" c="dimmed">
              Próximo repaso: {formatDue(stats.dueAt, now)}
            </Text>
          </Group>
        </Stack>
      )}
    </Paper>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

function formatDue(dueAt: number | null, now: number): string {
  if (dueAt === null) return "sin programar";
  if (dueAt <= now) return "ahora";
  const days = Math.round((dueAt - now) / DAY_MS);
  if (days >= 1) return `en ${days} día${days > 1 ? "s" : ""}`;
  const hours = Math.round((dueAt - now) / (60 * 60 * 1000));
  return hours >= 1 ? `en ${hours} h` : "en breve";
}

function nodeAt(root: CategoryNode, path: readonly string[]): CategoryNode {
  let node = root;
  for (const seg of path) {
    const child = node.children.find((c) => c.name === seg);
    if (!child) break;
    node = child;
  }
  return node;
}
