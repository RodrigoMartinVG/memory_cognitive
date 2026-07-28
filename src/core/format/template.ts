/**
 * Parser de plantillas para ejercicios `puzzle_drag`.
 *
 * Sintaxis v0 (deuda técnica aceptada — ver oda-puzzle-engine-ideas.md §2):
 * la estructura de una expresión se describe como un *string* donde los
 * huecos se delimitan con dobles corchetes: `[[slotId]]`.
 *
 *   "[[left]] + [[right]] = 1"
 *
 * Todo lo que no sea un slot es texto estático. La migración futura a un
 * árbol de nodos (renderizable como HTML/KaTeX/SVG/PDF sin cambiar el
 * contenido) es un problema de transformación de datos, no una reescritura.
 */

/** Un segmento de una plantilla ya parseada. */
export type TemplateSegment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "slot"; readonly id: string };

const SLOT_PATTERN = /\[\[\s*([^\][]+?)\s*\]\]/g;

/**
 * Descompone una plantilla en segmentos de texto y slots, preservando el
 * orden. No valida unicidad ni integridad — de eso se encarga el schema.
 */
export function parseTemplate(template: string): TemplateSegment[] {
  const segments: TemplateSegment[] = [];
  let lastIndex = 0;

  for (const match of template.matchAll(SLOT_PATTERN)) {
    const matchStart = match.index;
    if (matchStart > lastIndex) {
      segments.push({ kind: "text", value: template.slice(lastIndex, matchStart) });
    }
    // El grupo 1 existe siempre que el patrón coincide.
    segments.push({ kind: "slot", id: match[1]! });
    lastIndex = matchStart + match[0].length;
  }

  if (lastIndex < template.length) {
    segments.push({ kind: "text", value: template.slice(lastIndex) });
  }

  return segments;
}

/** Devuelve los ids de los slots de una plantilla, en orden de aparición. */
export function extractSlotIds(template: string): string[] {
  return parseTemplate(template)
    .filter((segment): segment is Extract<TemplateSegment, { kind: "slot" }> => segment.kind === "slot")
    .map((segment) => segment.id);
}

/**
 * ¿Hay algún slot dentro de una región matemática `$...$`? No está permitido:
 * un slot rompe el emparejamiento de `$` y KaTeX no puede renderizar un
 * fragmento con un hueco. La convención es cerrar el `$` antes del slot y
 * reabrirlo después (cada fragmento `$...$` autocontenido).
 */
export function hasSlotInsideMath(template: string): boolean {
  let inMath = false;
  for (let i = 0; i < template.length; i++) {
    if (template[i] === "\\" && template[i + 1] === "$") {
      i++; // dólar escapado: literal, no alterna región
      continue;
    }
    if (template[i] === "$") {
      inMath = !inMath;
      continue;
    }
    if (template[i] === "[" && template[i + 1] === "[") {
      if (inMath) return true;
      const close = template.indexOf("]]", i + 2);
      if (close === -1) break;
      i = close + 1;
    }
  }
  return false;
}
