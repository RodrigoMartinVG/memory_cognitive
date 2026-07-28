import { useEffect, useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { gradeExercise, type Exercise, type TheoryNote } from "../core/format/index.ts";
import { MathText } from "./math/MathText.tsx";
import { FigureView } from "./FigureView.tsx";
import { TheoryModal } from "./TheoryModal.tsx";
import { LeafRenderer } from "./renderers/LeafRenderer.tsx";
import { MultiPart } from "./renderers/MultiPart.tsx";

interface ExercisePlayerProps {
  readonly exercise: Exercise;
  /** Se llama una vez, con el resultado (al comprobar, o al avanzar en examen). */
  readonly onGraded: (correct: boolean) => void;
  /** Avanzar al siguiente ejercicio. */
  readonly onNext: () => void;
  /** Etiqueta del botón de avance. */
  readonly nextLabel: string;
  /**
   * Si es `true` (por defecto), muestra feedback + explicación tras comprobar.
   * En modo examen (`false`) no revela nada: se responde y se avanza.
   */
  readonly revealFeedback?: boolean;
  /** Notas teóricas referenciadas por el ejercicio (para el popup "Teoría"). */
  readonly theory?: readonly TheoryNote[];
}

/**
 * Orquesta un ejercicio: consigna + renderer (recogiendo la respuesta) + botón
 * "Comprobar" y corrección. En modo normal muestra feedback; en modo examen
 * solo recoge la respuesta y avanza (la corrección se ve al final).
 */
export function ExercisePlayer({
  exercise,
  onGraded,
  onNext,
  nextLabel,
  revealFeedback = true,
  theory = [],
}: ExercisePlayerProps) {
  const [answer, setAnswer] = useState<unknown>(null);
  const [result, setResult] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [theoryOpen, setTheoryOpen] = useState(false);
  const submitted = result !== null;

  function handleCheck(): void {
    const correct = gradeExercise(exercise, answer);
    setResult(correct);
    onGraded(correct);
  }

  function handleExamNext(): void {
    onGraded(gradeExercise(exercise, answer));
    onNext();
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if (event.key !== "Enter" || event.shiftKey) return;
      if (!revealFeedback) {
        if (answer !== null) {
          event.preventDefault();
          handleExamNext();
        }
        return;
      }
      if (!submitted && answer !== null) {
        event.preventDefault();
        handleCheck();
      } else if (submitted) {
        event.preventDefault();
        onNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer, submitted, revealFeedback]);

  const feedbackClass = result === null ? undefined : result ? "exercise-success" : "exercise-error";

  return (
    <Paper withBorder p="xl" radius="md" className={feedbackClass}>
      {theory.length > 0 && (
        <TheoryModal opened={theoryOpen} onClose={() => setTheoryOpen(false)} notes={theory} />
      )}

      <Group justify="space-between" align="flex-start" wrap="nowrap" mb="lg" gap="sm">
        <Text size="lg">
          <MathText>{exercise.prompt}</MathText>
        </Text>
        {theory.length > 0 && (
          <Button
            variant="subtle"
            color="gray"
            size="compact-sm"
            style={{ flexShrink: 0 }}
            onClick={() => setTheoryOpen(true)}
          >
            📖 Teoría
          </Button>
        )}
      </Group>

      {exercise.figure && exercise.type !== "hotspot" && exercise.type !== "graph_point" && (
        <div style={{ marginBottom: "var(--mantine-spacing-md)" }}>
          <FigureView figure={exercise.figure} />
        </div>
      )}

      {exercise.type === "multi_part" ? (
        <MultiPart exercise={exercise} submitted={submitted} onChange={setAnswer} />
      ) : (
        <LeafRenderer exercise={exercise} submitted={submitted} onChange={setAnswer} />
      )}

      {!submitted && exercise.hint && (
        <div>
          {showHint ? (
            <Alert mt="lg" color="gray" variant="light" title="Pista">
              <Text size="sm">
                <MathText>{exercise.hint}</MathText>
              </Text>
            </Alert>
          ) : (
            <Button mt="lg" variant="subtle" color="gray" size="compact-sm" onClick={() => setShowHint(true)}>
              Ver pista
            </Button>
          )}
        </div>
      )}

      {!revealFeedback ? (
        <Button mt="lg" disabled={answer === null} onClick={handleExamNext}>
          {nextLabel}
        </Button>
      ) : !submitted ? (
        <Button mt="lg" disabled={answer === null} onClick={handleCheck}>
          Comprobar
        </Button>
      ) : (
        <Alert
          mt="lg"
          color={result ? "green" : "red"}
          title={result ? "¡Correcto!" : "No es correcto."}
        >
          <Stack gap="sm">
            {exercise.explanation && (
              <Text size="sm">
                <MathText>{exercise.explanation}</MathText>
              </Text>
            )}
            <div>
              <Button color={result ? "green" : "red"} onClick={onNext}>
                {nextLabel}
              </Button>
            </div>
          </Stack>
        </Alert>
      )}
    </Paper>
  );
}
