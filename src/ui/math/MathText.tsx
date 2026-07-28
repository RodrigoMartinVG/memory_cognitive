import { Fragment, useMemo, type ReactNode } from "react";
import katex from "katex";
import { parseInlineMath } from "./parseInlineMath.ts";

/** Renderiza `**negrita**` dentro de un fragmento de texto plano. */
function renderBold(text: string): ReactNode {
  const parts = text.split("**");
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>,
  );
}

interface MathTextProps {
  /** Texto enriquecido: prosa con fragmentos `$...$` en LaTeX. */
  readonly children: string;
  /** Si es `true`, todo el contenido se interpreta como una única fórmula. */
  readonly display?: boolean;
}

/**
 * Renderiza texto con matemáticas inline (`$...$`) y en bloque (`$$...$$`). La
 * prosa va como texto normal; cada fragmento se compila con KaTeX (síncrono,
 * `throwOnError: false` para no romper la UI ante LaTeX inválido — se muestra en
 * rojo en su lugar).
 */
export function MathText({ children, display = false }: MathTextProps) {
  const segments = useMemo(() => parseInlineMath(children), [children]);

  // Envuelto en un único span: si el contenedor es flex (p. ej. el label de un
  // botón), evita que cada segmento sea un flex item cuyos espacios de borde se
  // recortan (colapsando el espacio alrededor de las fórmulas inline).
  return (
    <span className="math-text">
      {segments.map((segment, index) => {
        if (segment.kind === "text") return <span key={index}>{renderBold(segment.value)}</span>;
        if (segment.kind === "mathblock")
          return <KatexBlock key={index} latex={segment.value} />;
        return <KatexSpan key={index} latex={segment.value} display={display} />;
      })}
    </span>
  );
}

/** Renderiza una única expresión LaTeX. Útil para fichas puramente matemáticas. */
export function MathFormula({ latex, display = false }: { latex: string; display?: boolean }) {
  return <KatexSpan latex={latex} display={display} />;
}

function KatexSpan({ latex, display }: { latex: string; display: boolean }) {
  const html = useMemo(
    () =>
      katex.renderToString(latex, {
        throwOnError: false,
        displayMode: display,
      }),
    [latex, display],
  );
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Fórmula en bloque (display), centrada en su propia línea. */
export function KatexBlock({ latex }: { latex: string }) {
  const html = useMemo(
    () => katex.renderToString(latex, { throwOnError: false, displayMode: true }),
    [latex],
  );
  return (
    <span
      style={{ display: "block", margin: "0.5rem 0", textAlign: "center" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
