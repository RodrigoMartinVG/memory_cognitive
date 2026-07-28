import { useMemo, useState } from "react";
import {
  ActionIcon,
  Button,
  ColorSwatch,
  Container,
  Group,
  Menu,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  Title,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { loadBundledDecks } from "./content/loadDecks.ts";
import { loadUploadedDecks } from "./library/deckStore.ts";
import { buildProgressTree, type PracticeMode } from "./core/srs/index.ts";
import {
  buildReviewQueue,
  capSession,
  collectPool,
  collectTheory,
  exercisesAt,
  filterByPath,
  inReviewScope,
  loadStatsByDeck,
  orderSession,
  progressEntries,
  theoryOnBranch,
  type PoolItem,
} from "./library/library.ts";
import { CategoryBrowser } from "./ui/CategoryBrowser.tsx";
import { ReviewScopeModal } from "./ui/ReviewScopeModal.tsx";
import { AddDeckModal } from "./ui/AddDeckModal.tsx";
import { ExportModal } from "./ui/ExportModal.tsx";
import { ACCENTS, useAccent } from "./ui/ThemeRoot.tsx";
import { StatsPanel } from "./ui/StatsPanel.tsx";
import { Practice, type GameMode } from "./ui/Practice.tsx";

interface Session {
  readonly title: string;
  readonly items: readonly PoolItem[];
}

const MODES: readonly { value: PracticeMode; label: string; hint: string }[] = [
  { value: "sequential", label: "En orden", hint: "Todos los ejercicios en el orden del autor." },
  { value: "due", label: "Toca repasar", hint: "Solo lo que el sistema marca para hoy." },
  { value: "reinforce", label: "Refuerzo activo", hint: "Prioriza lo que más te cuesta." },
];

const SESSION_LIMITS: readonly { value: string; label: string; n: number | null }[] = [
  { value: "10", label: "10", n: 10 },
  { value: "20", label: "20", n: 20 },
  { value: "40", label: "40", n: 40 },
  { value: "all", label: "Todos", n: null },
];

const GAME_MODES: readonly { value: GameMode; label: string; hint: string }[] = [
  { value: "normal", label: "Normal", hint: "Comprueba cada respuesta y ve la explicación." },
  { value: "timed", label: "Contrarreloj", hint: "Carrera contra el tiempo." },
  { value: "lives", label: "Vidas", hint: "Tres vidas: cada fallo cuesta una." },
  { value: "exam", label: "Examen", hint: "Sin feedback hasta el final." },
];

export function App() {
  const bundled = useMemo(() => loadBundledDecks(), []);
  // Se incrementa al subir/borrar material o volver de una práctica, para recargar.
  const [refresh, setRefresh] = useState(0);
  const uploaded = useMemo(() => loadUploadedDecks(), [refresh]);
  const decks = useMemo(() => [...bundled, ...uploaded], [bundled, uploaded]);
  const pool = useMemo(() => collectPool(decks), [decks]);
  const theoryPool = useMemo(() => collectTheory(decks), [decks]);

  const [mode, setMode] = useState<PracticeMode>("sequential");
  const [gameMode, setGameMode] = useState<GameMode>("normal");
  const [sessionLimitKey, setSessionLimitKey] = useState<string>(
    () => localStorage.getItem("oda:session-limit") ?? "20",
  );
  const sessionLimit = SESSION_LIMITS.find((s) => s.value === sessionLimitKey)?.n ?? null;
  const [retryOnFail, setRetryOnFail] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem("oda:sound") === "1";
    } catch {
      return false;
    }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [excluded, setExcluded] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem("oda:review-excluded");
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  const statsByDeck = useMemo(() => loadStatsByDeck(decks), [decks]);
  const tree = useMemo(
    () => buildProgressTree(progressEntries(pool, statsByDeck), Date.now()),
    [pool, statsByDeck],
  );

  const activeMode = MODES.find((m) => m.value === mode);
  const activeGameMode = GAME_MODES.find((m) => m.value === gameMode);

  const { setColorScheme } = useMantineColorScheme();
  const computedScheme = useComputedColorScheme("light");
  const toggleScheme = (): void => setColorScheme(computedScheme === "dark" ? "light" : "dark");
  const { accent, setAccent } = useAccent();

  function toggleSound(): void {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("oda:sound", next ? "1" : "0");
      } catch {
        // no fatal
      }
      return next;
    });
  }

  function changeSessionLimit(value: string): void {
    setSessionLimitKey(value);
    localStorage.setItem("oda:session-limit", value);
  }

  function startPractice(path: readonly string[], label: string): void {
    const ordered = orderSession(filterByPath(pool, path), statsByDeck, mode, Date.now());
    setSession({ title: label, items: capSession(ordered, sessionLimit) });
  }

  function changeExcluded(next: Set<string>): void {
    setExcluded(next);
    try {
      localStorage.setItem("oda:review-excluded", JSON.stringify([...next]));
    } catch {
      // no fatal
    }
  }

  function practiceDue(): void {
    // Repaso global consciente de cobertura (vencidos + menos vistos), acotado y
    // limitado al alcance elegido (categorías no excluidas).
    const scoped = pool.filter((item) => inReviewScope(item, excluded));
    const items = buildReviewQueue(scoped, statsByDeck, Date.now(), sessionLimit);
    setSession({ title: "Repaso pendiente", items });
  }

  function practiceItem(item: PoolItem): void {
    setSession({ title: "Ejercicio", items: [item] });
  }

  if (session) {
    return (
      <Container size="sm" py="xl">
        <Practice
          title={session.title}
          session={session.items}
          gameMode={gameMode}
          retryOnFail={retryOnFail}
          soundEnabled={soundEnabled}
          onExit={() => {
            setSession(null);
            setRefresh((r) => r + 1);
          }}
        />
      </Container>
    );
  }

  return (
    <Container size="sm" py="xl">
      <AddDeckModal
        opened={addOpen}
        onClose={() => setAddOpen(false)}
        uploaded={uploaded}
        onChanged={() => setRefresh((r) => r + 1)}
      />
      <ExportModal opened={exportOpen} onClose={() => setExportOpen(false)} pool={pool} tree={tree} />
      <ReviewScopeModal
        opened={scopeOpen}
        onClose={() => setScopeOpen(false)}
        root={tree}
        excluded={excluded}
        onChange={changeExcluded}
      />

      <Stack gap="xl">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={2}>Oda Puzzle Engine</Title>
            <Text c="dimmed" size="sm">
              Aprendizaje activo: construir, ordenar y conectar.
            </Text>
          </div>
          <Group gap="xs">
            <ActionIcon
              variant="subtle"
              color="gray"
              onClick={toggleScheme}
              aria-label="Cambiar tema claro/oscuro"
            >
              {computedScheme === "dark" ? "☀" : "🌙"}
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              color="gray"
              onClick={toggleSound}
              aria-label={soundEnabled ? "Silenciar" : "Activar sonido"}
            >
              {soundEnabled ? "🔊" : "🔇"}
            </ActionIcon>
            <Menu shadow="md" position="bottom-end">
              <Menu.Target>
                <ActionIcon variant="subtle" color="gray" aria-label="Color de acento">
                  🎨
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Group gap="xs" p="xs" style={{ maxWidth: 180 }}>
                  {ACCENTS.map((c) => (
                    <ColorSwatch
                      key={c}
                      color={`var(--mantine-color-${c}-6)`}
                      size={22}
                      style={{
                        cursor: "pointer",
                        outline: c === accent ? "2px solid var(--mantine-color-text)" : "none",
                        outlineOffset: 2,
                      }}
                      onClick={() => setAccent(c)}
                    />
                  ))}
                </Group>
              </Menu.Dropdown>
            </Menu>
            <Button variant="subtle" color="gray" onClick={() => setExportOpen(true)}>
              Exportar
            </Button>
            <Button variant="light" onClick={() => setAddOpen(true)}>
              + Añadir material
            </Button>
          </Group>
        </Group>

        <StatsPanel root={tree} onPracticeDue={practiceDue} />

        <Group justify="flex-end" mt={-8}>
          <Button variant="subtle" color="gray" size="compact-sm" onClick={() => setScopeOpen(true)}>
            ⚙ Alcance del repaso{excluded.size > 0 ? " · filtrado" : ""}
          </Button>
        </Group>

        <Stack gap="xs">
          <Text fw={600} size="sm" c="dimmed" tt="uppercase">
            Qué practicar
          </Text>
          <SegmentedControl
            fullWidth
            value={mode}
            onChange={(value) => setMode(value as PracticeMode)}
            data={MODES.map((m) => ({ value: m.value, label: m.label }))}
          />
          {activeMode && (
            <Text size="sm" c="dimmed">
              {activeMode.hint}
            </Text>
          )}
          <Group justify="space-between" align="center" mt="xs" wrap="nowrap">
            <Text size="sm" c="dimmed">
              Ejercicios por sesión
            </Text>
            <SegmentedControl
              size="xs"
              value={sessionLimitKey}
              onChange={changeSessionLimit}
              data={SESSION_LIMITS.map((s) => ({ value: s.value, label: s.label }))}
            />
          </Group>
        </Stack>

        <Stack gap="xs">
          <Text fw={600} size="sm" c="dimmed" tt="uppercase">
            Modo de juego
          </Text>
          <SegmentedControl
            fullWidth
            value={gameMode}
            onChange={(value) => setGameMode(value as GameMode)}
            data={GAME_MODES.map((m) => ({ value: m.value, label: m.label }))}
          />
          {activeGameMode && (
            <Text size="sm" c="dimmed">
              {activeGameMode.hint}
            </Text>
          )}
          <Switch
            mt="xs"
            checked={retryOnFail}
            onChange={(e) => setRetryOnFail(e.currentTarget.checked)}
            label="Reintentar los ejercicios fallados al final de la sesión"
          />
        </Stack>

        <Stack gap="sm">
          <Text fw={600} size="sm" c="dimmed" tt="uppercase">
            Materias
          </Text>
          <CategoryBrowser
            root={tree}
            onPractice={startPractice}
            getExercises={(path) => exercisesAt(pool, statsByDeck, path, Date.now())}
            onPracticeItem={practiceItem}
            getTheory={(path) => theoryOnBranch(theoryPool, path)}
          />
        </Stack>
      </Stack>
    </Container>
  );
}
