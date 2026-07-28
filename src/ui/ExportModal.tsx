import { useMemo, useState } from "react";
import { Button, Group, Modal, Select, Stack, Text } from "@mantine/core";
import type { CategoryNode } from "../core/srs/index.ts";
import {
  buildExportDeck,
  filterByPath,
  groupByChildCategory,
  type PoolItem,
} from "../library/library.ts";
import { downloadTextFile, downloadZip, slug } from "./download.ts";

interface ExportModalProps {
  readonly opened: boolean;
  readonly onClose: () => void;
  readonly pool: readonly PoolItem[];
  readonly tree: CategoryNode;
}

type SplitMode = "single" | "byCategory" | "byExercise";


/** Modal para exportar material (todo / materia / categoría) en uno o varios archivos. */
export function ExportModal({ opened, onClose, pool, tree }: ExportModalProps) {
  const scopeOptions = useMemo(() => flattenScopes(tree), [tree]);
  const [scopeValue, setScopeValue] = useState<string>("");
  const [split, setSplit] = useState<SplitMode>("single");
  const [busy, setBusy] = useState(false);

  // El valor del Select es la ruta serializada con JSON ("" = todo el material).
  const scopePath: string[] = scopeValue ? (JSON.parse(scopeValue) as string[]) : [];
  const items = useMemo(() => filterByPath(pool, scopePath), [pool, scopeValue]);
  const title = scopePath.length > 0 ? scopePath[scopePath.length - 1]! : "Oda Puzzle — todo";

  async function handleExport(): Promise<void> {
    if (items.length === 0) return;
    setBusy(true);
    try {
      const pretty = (obj: unknown): string => JSON.stringify(obj, null, 2);

      if (split === "single") {
        downloadTextFile(`${slug(title)}.json`, pretty(buildExportDeck(items, title, scopePath)));
      } else if (split === "byCategory") {
        const files = groupByChildCategory(items, scopePath).map((group) => ({
          name: `${slug(group.name)}.json`,
          content: pretty(buildExportDeck(group.items, group.name, group.path)),
        }));
        await downloadZip(`${slug(title)}.zip`, files);
      } else {
        const files = items.map((item) => ({
          name: `${slug(item.exercise.id)}.json`,
          content: pretty(buildExportDeck([item], item.exercise.id, item.path)),
        }));
        await downloadZip(`${slug(title)}-ejercicios.zip`, files);
      }
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Exportar material" size="lg" centered>
      <Stack gap="md">
        <Select
          label="Qué exportar"
          data={scopeOptions}
          value={scopeValue}
          onChange={(value) => setScopeValue(value ?? "")}
          allowDeselect={false}
          comboboxProps={{ withinPortal: true }}
        />

        <div>
          <Text size="sm" fw={500} mb={6}>
            En cuántos archivos
          </Text>
          <Stack gap="xs">
            <SplitOption
              value="single"
              current={split}
              onSelect={setSplit}
              label="Un solo archivo"
              hint="Todo lo seleccionado en un único deck .json (reimportable)."
            />
            <SplitOption
              value="byCategory"
              current={split}
              onSelect={setSplit}
              label="Un archivo por categoría"
              hint="Un .json por subcategoría inmediata, en un ZIP."
            />
            <SplitOption
              value="byExercise"
              current={split}
              onSelect={setSplit}
              label="Un archivo por ejercicio"
              hint="Un .json por ejercicio, en un ZIP."
            />
          </Stack>
        </div>

        <Group justify="space-between" align="center">
          <Text size="sm" c="dimmed">
            {items.length} ejercicio{items.length === 1 ? "" : "s"} a exportar
          </Text>
          <Group>
            <Button variant="default" onClick={onClose}>
              Cerrar
            </Button>
            <Button disabled={items.length === 0} loading={busy} onClick={handleExport}>
              Exportar
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
}

function SplitOption({
  value,
  current,
  onSelect,
  label,
  hint,
}: {
  value: SplitMode;
  current: SplitMode;
  onSelect: (value: SplitMode) => void;
  label: string;
  hint: string;
}) {
  return (
    <Button
      variant={current === value ? "light" : "default"}
      justify="flex-start"
      fullWidth
      onClick={() => onSelect(value)}
      styles={{ label: { whiteSpace: "normal", textAlign: "left" } }}
    >
      <div>
        <Text fw={500} size="sm">
          {label}
        </Text>
        <Text size="xs" c="dimmed">
          {hint}
        </Text>
      </div>
    </Button>
  );
}

/** Aplana el árbol en opciones de Select (raíz = "Todo", hijos indentados). */
function flattenScopes(tree: CategoryNode): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [
    { value: "", label: `Todo el material (${tree.total})` },
  ];
  const walk = (node: CategoryNode, depth: number): void => {
    for (const child of node.children) {
      options.push({
        value: JSON.stringify(child.path),
        label: `${" ".repeat(depth * 2)}${child.name} (${child.total})`,
      });
      walk(child, depth + 1);
    }
  };
  walk(tree, 0);
  return options;
}
