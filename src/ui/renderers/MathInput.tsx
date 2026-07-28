import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Group, SegmentedControl, Stack, Text, Textarea } from "@mantine/core";
import katex from "katex";
import { gradeMathInput, type MathInputExercise } from "../../core/format/index.ts";
import { MathText } from "../math/MathText.tsx";
import { asciiToLatex } from "../math/asciiToLatex.ts";
import { renderableLatex } from "../math/renderableLatex.ts";
import { MathToolbar } from "../math/MathToolbar.tsx";
import type { MathSymbol } from "../math/mathSymbols.ts";
import type { MathFieldHandle } from "../math/MathField.tsx";
import type { RendererProps } from "./types.ts";

// MathLive es pesado y conflictivo: se carga solo al elegir el modo visual.
const MathField = lazy(() => import("../math/MathField.tsx"));

type InputMode = "latex" | "ascii" | "visual";
const MODE_KEY = "oda:math-input-mode";

const readMode = (): InputMode => {
  const saved = localStorage.getItem(MODE_KEY);
  return saved === "ascii" || saved === "visual" ? saved : "latex";
};

/** Estado de la fórmula efectiva (ya en LaTeX) según el modo de entrada. */
type Effective =
  | { readonly state: "empty" }
  | { readonly state: "ok"; readonly latex: string }
  | { readonly state: "error" };

/**
 * El alumno **escribe** la fórmula en tres modos (toggle): **LaTeX** (`\sqrt{x}`),
 * **ASCII** (`sqrt(x)`, típico en matemática evaluada; se convierte con
 * `asciimath2tex`) o **Visual** (editor MathLive WYSIWYG, cargado en diferido).
 * Internamente todo es LaTeX; se ve renderizado en vivo (KaTeX) y se corrige
 * comparando con las respuestas aceptadas tras normalizar la escritura.
 *
 * `latex` es la fuente canónica compartida por los modos LaTeX y Visual (se
 * sincronizan). El modo ASCII usa su propio buffer que alimenta a LaTeX.
 */
export function MathInput({ exercise, submitted, onChange }: RendererProps<MathInputExercise>) {
  const [latex, setLatex] = useState("");
  const [ascii, setAscii] = useState("");
  const [mode, setMode] = useState<InputMode>(readMode);

  const taRef = useRef<HTMLTextAreaElement>(null);
  const mfRef = useRef<MathFieldHandle>(null);
  const pendingCaret = useRef<number | null>(null);

  // Tras insertar en el textarea, restaura el cursor en la posición calculada.
  useLayoutEffect(() => {
    const ta = taRef.current;
    if (pendingCaret.current !== null && ta) {
      const pos = pendingCaret.current;
      ta.focus();
      ta.setSelectionRange(pos, pos);
      pendingCaret.current = null;
    }
  });

  function insertSymbol(symbol: MathSymbol): void {
    if (submitted) return;
    if (mode === "visual") {
      mfRef.current?.insert(symbol.latex.replace(/\$0/g, "#?"));
      return;
    }
    const snippet = mode === "ascii" ? symbol.ascii : symbol.latex;
    const parts = snippet.split("$0");
    const before = parts[0] ?? "";
    const after = parts.length > 1 ? parts.slice(1).join("$0") : "";
    const text = before + after;
    const ta = taRef.current;
    const current = mode === "ascii" ? ascii : latex;
    const start = ta?.selectionStart ?? current.length;
    const end = ta?.selectionEnd ?? start;
    const next = current.slice(0, start) + text + current.slice(end);
    pendingCaret.current = start + before.length;
    (mode === "ascii" ? setAscii : setLatex)(next);
  }

  const effective = useMemo<Effective>(() => {
    if (mode === "ascii") {
      if (!ascii.trim()) return { state: "empty" };
      try {
        return { state: "ok", latex: asciiToLatex(ascii) };
      } catch {
        return { state: "error" };
      }
    }
    if (!latex.trim()) return { state: "empty" };
    return { state: "ok", latex: renderableLatex(latex) };
  }, [mode, latex, ascii]);

  const effectiveLatex = effective.state === "ok" ? effective.latex : "";

  useEffect(() => {
    onChange(effective.state === "ok" && effectiveLatex.trim().length > 0 ? effectiveLatex : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveLatex, effective.state]);

  function changeMode(next: InputMode): void {
    // Al SALIR de ASCII con contenido, se conserva la fórmula convirtiéndola a
    // LaTeX (dirección fiable con asciimath2tex), que es el estado compartido por
    // LaTeX y Visual. La inversa (LaTeX→ASCII) no tiene conversor fiable en
    // MathLive 0.109, así que no se hace: la fórmula no se pierde (sigue en
    // `latex` y reaparece al volver), solo no se muestra convertida en ASCII.
    if (mode === "ascii" && next !== "ascii" && ascii.trim()) {
      try {
        setLatex(asciiToLatex(ascii));
      } catch {
        // ASCII incompleto: se mantiene el último LaTeX válido.
      }
    }
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
  }

  const correct = submitted ? gradeMathInput(exercise, effectiveLatex) : null;

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        {exercise.expectedForm ? (
          <Text size="sm" c="dimmed">
            Forma esperada: <MathText>{`$${exercise.expectedForm}$`}</MathText>
          </Text>
        ) : (
          <span />
        )}
        <SegmentedControl
          size="xs"
          value={mode}
          onChange={(v) => changeMode(v as InputMode)}
          disabled={submitted}
          data={[
            { label: "LaTeX", value: "latex" },
            { label: "ASCII", value: "ascii" },
            { label: "Visual", value: "visual" },
          ]}
        />
      </Group>

      {!submitted && (
        <MathToolbar
          onInsert={insertSymbol}
          {...(exercise.symbols ? { primaryIds: exercise.symbols } : {})}
        />
      )}

      {mode === "visual" ? (
        <Suspense fallback={<Text size="sm" c="dimmed">Cargando editor…</Text>}>
          <MathField ref={mfRef} value={latex} onChange={setLatex} readOnly={submitted} />
        </Suspense>
      ) : (
        <Textarea
          ref={taRef}
          value={mode === "ascii" ? ascii : latex}
          onChange={(e) => (mode === "ascii" ? setAscii : setLatex)(e.currentTarget.value)}
          readOnly={submitted}
          autosize
          minRows={2}
          placeholder={
            exercise.placeholder ??
            (mode === "ascii" ? "Escribe en ASCII, p. ej. (a)/(b)" : "Escribe en LaTeX, p. ej. \\dfrac{a}{b}")
          }
          spellCheck={false}
          error={correct === false}
          styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
        />
      )}

      <MathPreview effective={effective} />

      {correct === false && (
        <Text size="sm" c="dimmed">
          Respuesta esperada: <MathText>{`$${exercise.answers[0]}$`}</MathText>
        </Text>
      )}
    </Stack>
  );
}

/** Vista previa en vivo: renderiza el LaTeX efectivo; si es inválido, lo señala sin romper. */
function MathPreview({ effective }: { effective: Effective }) {
  const render = useMemo(() => {
    if (effective.state === "empty") return { state: "empty" as const };
    if (effective.state === "error") return { state: "error" as const };
    try {
      return {
        state: "ok" as const,
        html: katex.renderToString(effective.latex, { throwOnError: true, displayMode: true }),
      };
    } catch {
      return { state: "error" as const };
    }
  }, [effective]);

  return (
    <div className="math-input-preview">
      {render.state === "empty" && (
        <Text c="dimmed" size="sm" ta="center">
          La vista previa aparecerá aquí mientras escribes.
        </Text>
      )}
      {render.state === "error" && (
        <Text c="dimmed" size="sm" ta="center">
          Fórmula incompleta o inválida…
        </Text>
      )}
      {render.state === "ok" && <div dangerouslySetInnerHTML={{ __html: render.html }} />}
    </div>
  );
}
