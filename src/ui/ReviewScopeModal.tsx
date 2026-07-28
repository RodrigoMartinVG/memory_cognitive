import { Button, Checkbox, Group, Modal, Stack, Text } from "@mantine/core";
import type { CategoryNode } from "../core/srs/index.ts";

/**
 * Elige qué categorías entran en el **repaso global** (árbol completo con
 * casillas). El alcance se representa por **exclusión**: `excluded` es el conjunto
 * de rutas apagadas (por defecto vacío = todo incluido). Marcar/desmarcar una
 * categoría afecta a toda su rama; si un ancestro está apagado, sus hijos quedan
 * deshabilitados (ya excluidos por la rama).
 */
export function ReviewScopeModal({
  opened,
  onClose,
  root,
  excluded,
  onChange,
}: {
  readonly opened: boolean;
  readonly onClose: () => void;
  readonly root: CategoryNode;
  readonly excluded: ReadonlySet<string>;
  readonly onChange: (next: Set<string>) => void;
}) {
  function toggle(node: CategoryNode): void {
    const key = node.path.join("/");
    const next = new Set(excluded);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
      // Los descendientes ya quedan cubiertos por esta exclusión: se limpian.
      for (const k of [...next]) if (k !== key && k.startsWith(`${key}/`)) next.delete(k);
    }
    onChange(next);
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Alcance del repaso global" size="md">
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Marca las categorías que quieres incluir en el repaso con repetición espaciada.
        </Text>

        {root.children.length === 0 ? (
          <Text size="sm" c="dimmed">
            Aún no hay categorías.
          </Text>
        ) : (
          <Stack gap={6}>
            {root.children.map((child) => (
              <ScopeNode key={child.name} node={child} excluded={excluded} ancestorOff={false} depth={0} onToggle={toggle} />
            ))}
          </Stack>
        )}

        <Group justify="flex-end" mt="sm">
          <Button variant="default" size="compact-sm" onClick={() => onChange(new Set())}>
            Incluir todo
          </Button>
          <Button size="compact-sm" onClick={onClose}>
            Listo
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

function hasExcludedDescendant(node: CategoryNode, excluded: ReadonlySet<string>): boolean {
  const prefix = `${node.path.join("/")}/`;
  for (const key of excluded) if (key.startsWith(prefix)) return true;
  return false;
}

function ScopeNode({
  node,
  excluded,
  ancestorOff,
  depth,
  onToggle,
}: {
  readonly node: CategoryNode;
  readonly excluded: ReadonlySet<string>;
  readonly ancestorOff: boolean;
  readonly depth: number;
  readonly onToggle: (node: CategoryNode) => void;
}) {
  const selfOff = excluded.has(node.path.join("/"));
  const off = selfOff || ancestorOff;
  const indeterminate = !off && hasExcludedDescendant(node, excluded);

  return (
    <div style={{ paddingLeft: depth * 18 }}>
      <Checkbox
        size="sm"
        checked={!off}
        indeterminate={indeterminate}
        disabled={ancestorOff}
        onChange={() => onToggle(node)}
        label={
          <Group gap="xs" wrap="nowrap">
            <Text size="sm">{node.name}</Text>
            <Text size="xs" c="dimmed">
              {node.total}
            </Text>
          </Group>
        }
      />
      {node.children.length > 0 && (
        <Stack gap={4} mt={4}>
          {node.children.map((child) => (
            <ScopeNode
              key={child.name}
              node={child}
              excluded={excluded}
              ancestorOff={off}
              depth={depth + 1}
              onToggle={onToggle}
            />
          ))}
        </Stack>
      )}
    </div>
  );
}
