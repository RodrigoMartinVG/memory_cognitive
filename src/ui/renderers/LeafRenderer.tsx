import type { LeafExercise } from "../../core/format/index.ts";
import { PuzzleDrag } from "./PuzzleDrag.tsx";
import { SequenceOrder } from "./SequenceOrder.tsx";
import { Matching } from "./Matching.tsx";
import { MultipleChoice } from "./MultipleChoice.tsx";
import { Labeling } from "./Labeling.tsx";
import { TextInput } from "./TextInput.tsx";
import { Numeric } from "./Numeric.tsx";
import { Hotspot } from "./Hotspot.tsx";
import { Derivation } from "./Derivation.tsx";
import { Cloze } from "./Cloze.tsx";
import { Formula } from "./Formula.tsx";
import { MathInput } from "./MathInput.tsx";
import { SyntaxTree } from "./SyntaxTree.tsx";
import { GraphPoint } from "./GraphPoint.tsx";

interface LeafRendererProps {
  readonly exercise: LeafExercise;
  readonly submitted: boolean;
  readonly onChange: (answer: unknown) => void;
  /** Habilita atajos de teclado (desactivar en partes de multi_part). Por defecto true. */
  readonly keyboard?: boolean;
}

/**
 * Registro de renderers para los tipos hoja (despacho por `type` con narrowing).
 * Lo usan tanto `ExercisePlayer` (para un ejercicio suelto) como `MultiPart`
 * (para cada parte, con `keyboard` desactivado).
 */
export function LeafRenderer({ exercise, submitted, onChange, keyboard = true }: LeafRendererProps) {
  switch (exercise.type) {
    case "puzzle_drag":
      return <PuzzleDrag exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "sequence_order":
      return <SequenceOrder exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "matching":
      return <Matching exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "multiple_choice":
      return (
        <MultipleChoice
          exercise={exercise}
          submitted={submitted}
          onChange={onChange}
          keyboard={keyboard}
        />
      );
    case "labeling":
      return <Labeling exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "text_input":
      return <TextInput exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "numeric":
      return <Numeric exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "hotspot":
      return <Hotspot exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "derivation":
      return <Derivation exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "cloze":
      return <Cloze exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "formula":
      return <Formula exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "math_input":
      return <MathInput exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "syntax_tree":
      return <SyntaxTree exercise={exercise} submitted={submitted} onChange={onChange} />;
    case "graph_point":
      return <GraphPoint exercise={exercise} submitted={submitted} onChange={onChange} />;
  }
}
