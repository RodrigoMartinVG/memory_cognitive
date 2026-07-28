import { useEffect, useRef, useState } from "react";
import { Badge, Button, Group, Paper, Progress, Stack, Text, Title } from "@mantine/core";
import confetti from "canvas-confetti";
import { initStats, memoryHealth, recordResult, type ExerciseStats, type MemoryHealth } from "../core/srs/index.ts";
import { loadStats, saveStats } from "../persistence/statsStore.ts";
import type { PoolItem } from "../library/library.ts";
import { MathText } from "./math/MathText.tsx";
import { PlantIndicator } from "./PlantIndicator.tsx";
import { playCorrect, playWrong } from "./sound.ts";
import { ExercisePlayer } from "./ExercisePlayer.tsx";

/** Modo de juego: cómo se vive la sesión (independiente del orden de la cola). */
export type GameMode = "normal" | "timed" | "lives" | "exam";

const POINTS_CORRECT = 10;
const STREAK_BONUS = 2;
const INITIAL_LIVES = 3;
const SECONDS_PER_EXERCISE = 20;

interface PracticeProps {
  readonly title: string;
  readonly session: readonly PoolItem[];
  readonly gameMode: GameMode;
  /** Reinsertar al final los ejercicios fallados para reintentarlos. */
  readonly retryOnFail: boolean;
  readonly soundEnabled: boolean;
  readonly onExit: () => void;
}

/** Bucle de práctica con modos de juego: normal, contrarreloj, vidas y examen. */
export function Practice({ title, session, gameMode, retryOnFail, soundEnabled, onExit }: PracticeProps) {
  const statsCacheRef = useRef<Map<string, Map<string, ExerciseStats>>>(new Map());
  // Cola de práctica; puede crecer si se reinsertan los fallados.
  const [queue, setQueue] = useState<readonly PoolItem[]>(() => [...session]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<readonly boolean[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(INITIAL_LIVES);
  const [timeLeft, setTimeLeft] = useState(() => session.length * SECONDS_PER_EXERCISE);
  const [endedEarly, setEndedEarly] = useState(false);
  // Estado de la plantita del ejercicio actual y su animación al resolver.
  const [plantHealth, setPlantHealth] = useState<MemoryHealth>({ status: "new", strength: 0 });
  const [plantAnim, setPlantAnim] = useState<"" | "grow" | "wilt">("");
  const [plantTick, setPlantTick] = useState(0);

  const over = queue.length === 0 || index >= queue.length || endedEarly;

  // Al entrar en cada ejercicio, la plantita muestra su estado actual (pre-respuesta).
  useEffect(() => {
    const cur = queue[index];
    if (!cur) return;
    const stats = deckStats(cur.deckKey).get(cur.exercise.id) ?? initStats(cur.exercise.id);
    setPlantHealth(memoryHealth(stats, Date.now()));
    setPlantAnim("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Contrarreloj: descuenta un segundo cada vez; al llegar a 0, termina.
  useEffect(() => {
    if (gameMode !== "timed" || over) return;
    if (timeLeft <= 0) {
      setEndedEarly(true);
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [gameMode, over, timeLeft]);

  function deckStats(deckKey: string): Map<string, ExerciseStats> {
    let cached = statsCacheRef.current.get(deckKey);
    if (!cached) {
      cached = loadStats(deckKey);
      statsCacheRef.current.set(deckKey, cached);
    }
    return cached;
  }

  if (session.length === 0) {
    return (
      <Paper withBorder p="xl" radius="md" ta="center">
        <Text mb="md">No hay ejercicios para practicar aquí ahora mismo.</Text>
        <Button variant="default" onClick={onExit}>
          Volver
        </Button>
      </Paper>
    );
  }

  if (over) {
    return <Summary title={title} session={queue} results={results} score={score} bestStreak={bestStreak} gameMode={gameMode} endedEarly={endedEarly} lives={lives} onExit={onExit} />;
  }

  const item = queue[index]!;

  function handleGraded(correct: boolean): void {
    setResults((prev) => {
      const next = [...prev];
      next[index] = correct;
      return next;
    });
    if (!correct && retryOnFail && gameMode !== "exam") {
      setQueue((q) => [...q, item]);
    }
    if (soundEnabled && gameMode !== "exam") {
      if (correct) playCorrect();
      else playWrong();
    }
    if (correct) {
      setStreak((s) => {
        const ns = s + 1;
        setBestStreak((b) => Math.max(b, ns));
        setScore((sc) => sc + POINTS_CORRECT + s * STREAK_BONUS);
        return ns;
      });
    } else {
      setStreak(0);
      if (gameMode === "lives") setLives((l) => Math.max(0, l - 1));
    }
    const cache = deckStats(item.deckKey);
    const current = cache.get(item.exercise.id) ?? initStats(item.exercise.id);
    const now = Date.now();
    const updated = recordResult(current, correct, now);
    cache.set(item.exercise.id, updated);
    saveStats(item.deckKey, cache);

    // La plantita cambia de estado como parte del feedback (salvo en examen, que
    // no revela el resultado hasta el final).
    if (gameMode !== "exam") {
      setPlantHealth(memoryHealth(updated, now));
      setPlantAnim(correct ? "grow" : "wilt");
      setPlantTick((t) => t + 1);
    }
  }

  function handleNext(): void {
    if (gameMode === "lives" && lives <= 0) {
      setEndedEarly(true);
      return;
    }
    setIndex((i) => i + 1);
  }

  const willEnd = index === queue.length - 1 || (gameMode === "lives" && lives <= 0);

  return (
    <Stack gap="lg">
      <div>
        <Group justify="space-between" mb="xs" wrap="nowrap">
          <Group gap="xs" wrap="nowrap" align="center">
            <Button variant="subtle" color="gray" size="compact-sm" onClick={onExit}>
              ← Salir
            </Button>
            <span key={plantTick} className={`practice-plant ${plantAnim}`}>
              <PlantIndicator health={plantHealth} size="1.6rem" />
            </span>
          </Group>
          <Group gap="sm" wrap="nowrap">
            {streak > 1 && (
              <Badge variant="light" color="orange" size="sm">
                🔥 {streak}
              </Badge>
            )}
            {gameMode === "lives" && (
              <Text size="sm" title="Vidas">
                {"♥".repeat(lives)}
                <Text span c="dimmed">
                  {"♡".repeat(INITIAL_LIVES - lives)}
                </Text>
              </Text>
            )}
            {gameMode === "timed" && (
              <Badge variant="light" color={timeLeft <= 10 ? "red" : "gray"} size="sm">
                ⏱ {formatTime(timeLeft)}
              </Badge>
            )}
            <Text size="sm" c="dimmed" style={{ fontVariantNumeric: "tabular-nums" }}>
              {score} pts · {index + 1}/{queue.length}
            </Text>
          </Group>
        </Group>
        <Progress value={((index + 1) / queue.length) * 100} size="xs" color="gray" />
      </div>

      <div key={`${item.deckKey}-${item.exercise.id}-${index}`} className="exercise-enter">
        <ExercisePlayer
          exercise={item.exercise}
          onGraded={handleGraded}
          onNext={handleNext}
          nextLabel={willEnd ? "Terminar" : "Siguiente"}
          revealFeedback={gameMode !== "exam"}
          theory={item.theory.filter((n) => (item.exercise.theoryRefs ?? []).includes(n.id))}
        />
      </div>
    </Stack>
  );
}

function Summary({
  title,
  session,
  results,
  score,
  bestStreak,
  gameMode,
  endedEarly,
  lives,
  onExit,
}: {
  title: string;
  session: readonly PoolItem[];
  results: readonly boolean[];
  score: number;
  bestStreak: number;
  gameMode: GameMode;
  endedEarly: boolean;
  lives: number;
  onExit: () => void;
}) {
  const answered = results.length;
  const correct = results.filter(Boolean).length;
  const perfect = answered > 0 && correct === session.length;

  useEffect(() => {
    if (perfect) {
      void confetti({ particleCount: 130, spread: 75, origin: { y: 0.6 }, disableForReducedMotion: true });
    }
  }, [perfect]);

  let heading = "Sesión completada";
  if (endedEarly && gameMode === "lives" && lives <= 0) heading = "Sin vidas 💔";
  else if (endedEarly && gameMode === "timed") heading = "¡Se acabó el tiempo!";
  else if (perfect) heading = "¡Perfecto! 🎉";

  return (
    <Paper withBorder p="xl" radius="md" className={perfect ? "exercise-success" : undefined}>
      <Stack align="center" gap="xs">
        <Title order={3} c="dimmed" tt="uppercase" fz="sm">
          {heading}
        </Title>
        <Text size="xs" c="dimmed">
          {title}
        </Text>
        <Text fz={40} fw={700} style={{ fontVariantNumeric: "tabular-nums" }}>
          {correct} / {session.length}
        </Text>
        <Group gap="lg" mb="sm">
          <Text c="dimmed" size="sm">
            {score} puntos
          </Text>
          {bestStreak > 1 && (
            <Text c="dimmed" size="sm">
              Mejor racha 🔥 {bestStreak}
            </Text>
          )}
        </Group>
      </Stack>

      <Stack gap={4} mb="md">
        {session.map((item, i) => {
          const answeredThis = i < results.length;
          const ok = results[i] === true;
          return (
            <Group key={`${item.deckKey}-${item.exercise.id}`} gap="xs" wrap="nowrap">
              <Text style={{ width: "1.4em", flexShrink: 0 }}>
                {!answeredThis ? "·" : ok ? "✓" : "✗"}
              </Text>
              <Text
                size="sm"
                lineClamp={1}
                c={!answeredThis ? "dimmed" : ok ? "green" : "red"}
                style={{ minWidth: 0 }}
              >
                <MathText>{item.exercise.prompt}</MathText>
              </Text>
            </Group>
          );
        })}
      </Stack>

      <Group justify="center">
        <Button onClick={onExit}>Volver</Button>
      </Group>
    </Paper>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
