import { Box, Button, Group, Paper, Progress, SimpleGrid, Stack, Text } from "@mantine/core";
import { MAX_BOX_LEVEL, type CategoryNode } from "../core/srs/index.ts";

interface StatsPanelProps {
  /** Nodo raíz del árbol de progreso (agrega todo el material). */
  readonly root: CategoryNode;
  /** Practicar todo lo que toca repasar hoy. */
  readonly onPracticeDue: () => void;
}

/**
 * Panel-resumen del estudio: números clave (stat tiles) + distribución por caja
 * de Leitner (barra secuencial de un solo tono: gris = nuevo → verde = dominado)
 * + acceso directo al repaso pendiente.
 */
export function StatsPanel({ root, onPracticeDue }: StatsPanelProps) {
  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="md">
        <SimpleGrid cols={3}>
          <Tile value={root.total} label="Ejercicios" />
          <Tile value={root.mastered} label="Dominados" />
          <Tile value={root.due} label="Por repasar" />
        </SimpleGrid>

        <div>
          <Group justify="space-between" mb={6}>
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Distribución por caja
            </Text>
            <Text size="xs" c="dimmed">
              nuevo → dominado
            </Text>
          </Group>
          <BoxDistribution distribution={root.boxDistribution} total={root.total} />
        </div>

        {root.due > 0 && (
          <Button variant="light" onClick={onPracticeDue}>
            Repasar lo pendiente ({root.due})
          </Button>
        )}
      </Stack>
    </Paper>
  );
}

function Tile({ value, label }: { value: number; label: string }) {
  return (
    <Stack gap={0} align="center">
      <Text fz={30} fw={700} lh={1.1} style={{ fontVariantNumeric: "tabular-nums" }}>
        {value}
      </Text>
      <Text size="xs" c="dimmed" tt="uppercase" ta="center">
        {label}
      </Text>
    </Stack>
  );
}

/** Rampa secuencial de un solo tono (con gris neutro en el extremo "nuevo"). */
const BOX_COLORS = [
  "var(--mantine-color-gray-4)",
  "var(--mantine-color-green-3)",
  "var(--mantine-color-green-5)",
  "var(--mantine-color-green-7)",
  "var(--mantine-color-green-9)",
];

function BoxDistribution({
  distribution,
  total,
}: {
  distribution: readonly number[];
  total: number;
}) {
  if (total === 0) {
    return (
      <Text size="sm" c="dimmed">
        Aún no has practicado nada.
      </Text>
    );
  }
  return (
    <Stack gap={6}>
      <Progress.Root size="lg">
        {distribution.map((count, box) => (
          <Progress.Section
            key={box}
            value={(count / total) * 100}
            color={BOX_COLORS[Math.min(box, BOX_COLORS.length - 1)]!}
          />
        ))}
      </Progress.Root>
      <Group gap="md">
        {distribution.map((count, box) => (
          <Group key={box} gap={5} wrap="nowrap">
            <Box
              w={10}
              h={10}
              style={{
                borderRadius: 2,
                background: BOX_COLORS[Math.min(box, BOX_COLORS.length - 1)],
              }}
            />
            <Text size="xs" c="dimmed" style={{ fontVariantNumeric: "tabular-nums" }}>
              {box === 0 ? "Nuevo" : box === MAX_BOX_LEVEL ? "Dominado" : `Caja ${box}`}: {count}
            </Text>
          </Group>
        ))}
      </Group>
    </Stack>
  );
}
