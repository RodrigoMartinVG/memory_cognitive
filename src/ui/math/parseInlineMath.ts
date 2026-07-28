/**
 * Convención de "texto enriquecido" del formato: dentro de cualquier cadena,
 * los fragmentos entre `$...$` son matemáticas inline (LaTeX) y los que van entre
 * `$$...$$` son matemáticas en bloque (display, centradas). El resto es texto.
 * `\$` es un signo de dólar literal.
 *
 *   "Como $a^2$ es par, tenemos $$2b^2 = a^2$$ y por tanto…"
 *
 * No cambia el schema (las cadenas siguen siendo cadenas); es presentación.
 * Parser puro y testeable, separado del render con KaTeX.
 */

export type InlineSegment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "math"; readonly value: string }
  | { readonly kind: "mathblock"; readonly value: string };

/**
 * Parte una cadena en segmentos de texto, matemáticas inline y en bloque. Un
 * delimitador sin cerrar se trata como texto literal (no se pierde contenido).
 * Los segmentos vacíos se omiten.
 */
export function parseInlineMath(input: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let buffer = "";
  let mode: "text" | "inline" | "block" = "text";

  const flush = (): void => {
    if (buffer.length === 0) return;
    const kind = mode === "block" ? "mathblock" : mode === "inline" ? "math" : "text";
    segments.push({ kind, value: buffer });
    buffer = "";
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i]!;

    if (char === "\\" && input[i + 1] === "$") {
      buffer += "$";
      i++;
      continue;
    }

    if (char === "$" && input[i + 1] === "$") {
      if (mode === "block") {
        flush();
        mode = "text";
      } else if (mode === "text") {
        flush();
        mode = "block";
      } else {
        // Dentro de inline: `$$` no tiene sentido; se trata como literal.
        buffer += "$$";
      }
      i++; // consume el segundo `$`
      continue;
    }

    if (char === "$") {
      if (mode === "inline") {
        flush();
        mode = "text";
      } else if (mode === "text") {
        flush();
        mode = "inline";
      } else {
        // Dentro de bloque: `$` suelto se trata como literal de la fórmula.
        buffer += "$";
      }
      continue;
    }

    buffer += char;
  }

  if (mode === "text") {
    flush();
  } else {
    // Delimitador sin cerrar: recuperamos el contenido como texto con su marca.
    segments.push({ kind: "text", value: (mode === "block" ? "$$" : "$") + buffer });
  }

  return segments;
}
