/**
 * Schema v0 del formato Oda Puzzle.
 *
 * zod es la ÚNICA fuente de verdad: los tipos TypeScript se infieren desde
 * aquí (`z.infer`), nunca se escriben a mano en paralelo. Así el formato no
 * puede divergir entre validación en runtime y tipos en compilación.
 *
 * El schema es interno y evoluciona libremente como `0.x` — todavía no hay
 * versión pública ni garantía de compatibilidad (ver ideas §7).
 *
 * Nota de diseño: los miembros de la unión son `z.object` planos (sin
 * refinamientos), porque `z.discriminatedUnion` sólo acepta objetos. La
 * integridad referencial (que las soluciones apunten a slots reales, que las
 * opciones correctas existan, etc.) se centraliza en un único `superRefine`
 * sobre la unión, donde `ex` ya está estrechado por `type`.
 */
import { z } from "zod";
import { extractSlotIds, hasSlotInsideMath } from "./template.ts";
import { compileExpr } from "../plot/expr.ts";

/** Dificultad manual puesta por el autor (1 = trivial, 5 = muy difícil). */
export const difficultySchema = z.number().int().min(1).max(5);

const figurePointSchema = z.tuple([z.number(), z.number()]);

/**
 * `figure` (plot): una gráfica descrita con datos (no fórmulas) en coordenadas
 * del plano. Se puede adjuntar a cualquier ejercicio para reforzarlo con una
 * gráfica (funciones, cónicas, análisis…). Componentes: series (polilíneas,
 * opcionalmente cerradas), segmentos (asíntotas/ejes), marcadores (focos,
 * vértices, extremos) y etiquetas de texto.
 */
export const figureSchema = z.object({
  kind: z.literal("plot"),
  xRange: z.tuple([z.number(), z.number()]),
  yRange: z.tuple([z.number(), z.number()]),
  series: z
    .array(
      z
        .object({
          /** Puntos precalculados de la curva. */
          points: z.array(figurePointSchema).min(2).optional(),
          /** Fórmula `y = f(x)` (se muestrea automáticamente). Alternativa a `points`. */
          fn: z.string().min(1).optional(),
          /** Dominio de muestreo para `fn` (por defecto, `xRange`). */
          domain: z.tuple([z.number(), z.number()]).optional(),
          /** Nº de muestras para `fn` (por defecto ~140). */
          samples: z.number().int().min(2).max(1000).optional(),
          color: z.string().min(1).optional(),
          dashed: z.boolean().optional(),
          /** Cierra la curva uniendo el último punto con el primero (elipse, círculo). */
          closed: z.boolean().optional(),
        })
        .refine(
          (serie) => {
            if (serie.points === undefined && serie.fn === undefined) return false;
            if (serie.fn !== undefined) {
              try {
                compileExpr(serie.fn);
              } catch {
                return false;
              }
            }
            return true;
          },
          { message: "Cada serie necesita `points` o un `fn` (fórmula) válido." },
        ),
    )
    .optional(),
  lines: z
    .array(
      z.object({
        from: figurePointSchema,
        to: figurePointSchema,
        color: z.string().min(1).optional(),
        dashed: z.boolean().optional(),
      }),
    )
    .optional(),
  markers: z
    .array(
      z.object({
        x: z.number(),
        y: z.number(),
        label: z.string().min(1).optional(),
        color: z.string().min(1).optional(),
        /** Punto hueco (p. ej. discontinuidad evitable). */
        open: z.boolean().optional(),
      }),
    )
    .optional(),
  labels: z
    .array(z.object({ x: z.number(), y: z.number(), text: z.string().min(1) }))
    .optional(),
  /** Mostrar rejilla (por defecto true). */
  grid: z.boolean().optional(),
});

export type Figure = z.infer<typeof figureSchema>;

/** Campos comunes a todo ejercicio, sea cual sea su `type`. */
const baseExerciseShape = {
  /** Gráfica opcional que acompaña al ejercicio (se muestra bajo la consigna). */
  figure: figureSchema.optional(),
  /** Identificador único dentro del deck. */
  id: z.string().min(1),
  /** Consigna mostrada al alumno. */
  prompt: z.string().min(1),
  /**
   * Gancho opcional hacia un futuro modelo de "Objetos de Conocimiento".
   * Agrupa ejercicios por concepto sin comprometer el schema a ello todavía.
   */
  conceptId: z.string().min(1).optional(),
  difficulty: difficultySchema.optional(),
  /** Explicación mostrada tras responder (correcto o no). */
  explanation: z.string().optional(),
  /** Pista opcional, revelable por el alumno antes de responder. */
  hint: z.string().min(1).optional(),
  /**
   * Sub-ruta de categoría *relativa* al `path` del deck. La ruta efectiva del
   * ejercicio es `deck.path` seguido de este `path`. Permite que un solo deck
   * (p. ej. una unidad) reparta sus ejercicios en subcategorías.
   */
  path: z.array(z.string().min(1)).optional(),
  /**
   * Prerrequisitos: ids de otros ejercicios del mismo deck que deben acertarse
   * antes de que este se desbloquee. Habilita rutas de aprendizaje.
   */
  requires: z.array(z.string().min(1)).optional(),
  /**
   * Referencias a notas teóricas del deck (`deck.theory[].id`). Un botón abre
   * esas notas en un popup para refrescar el concepto.
   */
  theoryRefs: z.array(z.string().min(1)).optional(),
};

/** Bloque de una nota teórica: encabezado, prosa, fórmula en bloque o gráfica. */
const theoryBlockSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("heading"), text: z.string().min(1) }),
  z.object({ kind: z.literal("text"), content: z.string().min(1) }),
  z.object({ kind: z.literal("math"), content: z.string().min(1) }),
  z.object({ kind: z.literal("figure"), figure: figureSchema }),
]);

/** Una nota teórica referenciable: teoría amplia con secciones, fórmulas y gráficas. */
export const theoryNoteSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** Sub-ruta de categoría relativa al `path` del deck (para navegar la teoría). */
  path: z.array(z.string().min(1)).optional(),
  body: z.array(theoryBlockSchema).min(1),
});

export type TheoryBlock = z.infer<typeof theoryBlockSchema>;
export type TheoryNote = z.infer<typeof theoryNoteSchema>;

const stepSchema = z.object({
  id: z.string().min(1),
  content: z.string().min(1),
});

const optionSchema = z.object({
  id: z.string().min(1),
  content: z.string().min(1),
});

const labelSchema = z.object({
  id: z.string().min(1),
  content: z.string().min(1),
});

const labelingItemSchema = z.object({
  id: z.string().min(1),
  content: z.string().min(1),
  /** Etiqueta correcta para este elemento (referencia a `labels[].id`). */
  labelId: z.string().min(1),
});

/**
 * `puzzle_drag`: rellenar huecos de una plantilla arrastrando fichas.
 * `tokens` es el banco completo (soluciones + distractores), mostrado
 * mezclado. `solution` mapea cada slot a su ficha correcta.
 */
export const puzzleDragSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("puzzle_drag"),
  template: z.string().min(1),
  tokens: z.array(z.string().min(1)).min(2),
  solution: z.record(z.string(), z.string()),
  /**
   * Grupos de slots cuyas soluciones son intercambiables entre sí (p. ej.
   * conmutatividad de la suma: `sin²(x) + cos²(x)` ≡ `cos²(x) + sin²(x)`).
   */
  commutativeGroups: z.array(z.array(z.string().min(1)).min(2)).optional(),
});

/**
 * `sequence_order`: ordenar pasos (demostración, algoritmo, proceso).
 * El orden correcto es el orden del array `steps`; el engine muestra una
 * copia mezclada.
 */
export const sequenceOrderSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("sequence_order"),
  steps: z.array(stepSchema).min(2),
  /**
   * Grupos de pasos cuyo orden relativo es indistinto (varias soluciones
   * válidas). Cada grupo ocupa las mismas posiciones que en el orden canónico,
   * pero sus miembros pueden ir en cualquier orden entre sí.
   */
  interchangeableGroups: z.array(z.array(z.string().min(1)).min(2)).optional(),
});

/**
 * `matching`: emparejar elementos de dos columnas. El emparejamiento correcto
 * es `left`↔`right` dentro de cada `pair`; el engine mezcla la columna derecha.
 */
export const matchingSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("matching"),
  pairs: z
    .array(
      z.object({
        id: z.string().min(1),
        left: z.string().min(1),
        right: z.string().min(1),
      }),
    )
    .min(2),
});

/**
 * `multiple_choice`: seleccionar una o más opciones correctas. No es el foco
 * del motor (la filosofía es recuperación activa), pero es un tipo de primera
 * clase. Con `explanation` post-respuesta. Si hay >1 correcta, la UI permite
 * selección múltiple.
 */
export const multipleChoiceSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("multiple_choice"),
  options: z.array(optionSchema).min(2),
  correctOptionIds: z.array(z.string().min(1)).min(1),
});

/**
 * `labeling`: asignar a cada elemento de una lista una etiqueta de un conjunto
 * compartido (p. ej. etiquetar tokens con su categoría gramatical, clasificar
 * estructuras, justificar pasos). Varios elementos pueden compartir etiqueta.
 */
export const labelingSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("labeling"),
  labels: z.array(labelSchema).min(2),
  items: z.array(labelingItemSchema).min(1),
});

/**
 * `syntax_tree`: análisis sintáctico por constituyentes. La oración se da como
 * `tokens` (palabras) y una estructura de `constituents` (spans sobre rangos de
 * tokens `[from, to]`, anidados por contención = el árbol). El alumno **etiqueta**
 * cada constituyente (SN, SV, Det, N…) del banco `labels`. Se dibuja como corchetes
 * apilados sobre la oración. Se corrige por etiqueta (como `labeling`/`hotspot`).
 */
export const syntaxTreeSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("syntax_tree"),
  /**
   * `label` (por defecto): el alumno etiqueta los constituyentes ya dibujados.
   * `build`: el alumno **define el rango** (desde-hasta) de cada estructura y la
   * etiqueta; `constituents` es el árbol correcto a reconstruir. Se corrige por
   * el conjunto de `(from, to, labelId)`.
   */
  mode: z.enum(["label", "build"]).optional(),
  tokens: z.array(z.string().min(1)).min(1),
  labels: z.array(labelSchema).min(2),
  constituents: z
    .array(
      z.object({
        id: z.string().min(1),
        /** Rango de tokens que abarca (índices inclusivos, base 0). */
        from: z.number().int().min(0),
        to: z.number().int().min(0),
        /** Etiqueta correcta (referencia a `labels[].id`). */
        labelId: z.string().min(1),
        /** Corchete arriba (función del constituyente) o abajo (subrayado). Por defecto "above". */
        side: z.enum(["above", "below"]).optional(),
        /** Color del corchete: nombre Mantine (`grape`, `teal`…) o hex. Si se omite, se asigna uno. */
        color: z.string().min(1).optional(),
      }),
    )
    .min(1),
});

/**
 * `text_input`: escribir la respuesta libremente; se acepta si coincide con
 * alguna de las variantes de `answers` (normalizando espacios y, por defecto,
 * mayúsculas). Para definiciones, vocabulario, respuestas cortas.
 */
export const textInputSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("text_input"),
  answers: z.array(z.string().min(1)).min(1),
  caseSensitive: z.boolean().optional(),
});

/**
 * `numeric`: respuesta numérica con `tolerance` absoluta opcional (por defecto
 * exacta). `unit` opcional se muestra junto al campo.
 */
export const numericSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("numeric"),
  answer: z.number(),
  tolerance: z.number().min(0).optional(),
  unit: z.string().min(1).optional(),
});

/**
 * `hotspot`: etiquetar puntos sobre un diagrama. El fondo es un SVG inline
 * (`svg`); cada `target` es un punto en coordenadas fraccionarias (0..1) que el
 * alumno debe etiquetar con una de las `labels`. Varios puntos pueden compartir
 * etiqueta. Abre dominios visuales (geometría, anatomía, mapas…).
 */
export const hotspotSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("hotspot"),
  /** Fondo SVG inline. Alternativamente, usar el `figure` (gráfica) del ejercicio. */
  svg: z.string().min(1).optional(),
  labels: z.array(labelSchema).min(2),
  targets: z
    .array(
      z.object({
        id: z.string().min(1),
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        labelId: z.string().min(1),
      }),
    )
    .min(1),
});

/**
 * `derivation`: demostración/resolución a dos columnas. Cada fila tiene un
 * `statement` (línea de la prueba o estado de la ecuación, dado) y el alumno
 * elige su `justification` de un banco compartido (`justifications`). Entrena la
 * habilidad central de demostrar/resolver: justificar cada paso. Las razones
 * pueden repetirse entre filas.
 */
export const derivationSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("derivation"),
  /** Lo que se quiere demostrar o alcanzar (se muestra como meta). Opcional. */
  goal: z.string().min(1).optional(),
  justifications: z.array(labelSchema).min(2),
  rows: z
    .array(
      z.object({
        id: z.string().min(1),
        statement: z.string().min(1),
        justificationId: z.string().min(1),
      }),
    )
    .min(1),
});

/**
 * Bloque de un `cloze`: párrafo de texto enriquecido (con huecos `[[id]]` y
 * matemáticas `$...$`/`$$...$$`), fórmula en bloque (LaTeX crudo) o nota/aside.
 */
const clozeBlockSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), content: z.string().min(1) }),
  z.object({ kind: z.literal("math"), content: z.string().min(1) }),
  z.object({ kind: z.literal("note"), content: z.string().min(1) }),
]);

/**
 * `cloze`: pasaje rico (prosa + fórmulas inline y en bloque + notas) con huecos
 * a rellenar arrastrando fichas. Modela una demostración "de libro" interactiva.
 * Los huecos `[[id]]` viven en los bloques de texto; misma mecánica que
 * `puzzle_drag` (`tokens`, `solution`, `commutativeGroups`).
 */
export const clozeSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("cloze"),
  blocks: z.array(clozeBlockSchema).min(1),
  tokens: z.array(z.string().min(1)).min(2),
  solution: z.record(z.string(), z.string()),
  commutativeGroups: z.array(z.array(z.string().min(1)).min(2)).optional(),
});

/**
 * `formula`: reconstruir una fórmula matemática arrastrando fichas a huecos que
 * viven **dentro** de la propia expresión (numerador de una fracción, límite de
 * una integral, un exponente…). `latex` es una única expresión LaTeX cruda (sin
 * delimitadores `$`) con marcadores `[[id]]`; se renderiza como una sola pieza
 * 2D y las casillas se incrustan en su sitio. Sirve tanto para reconstruir
 * *desde cero* (casi todo huecos) como *desde una construcción incompleta*.
 * Misma mecánica y corrección de huecos que `puzzle_drag`/`cloze`.
 */
export const formulaSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("formula"),
  /** Expresión LaTeX cruda (sin `$`) con huecos `[[id]]` dentro de la fórmula. */
  latex: z.string().min(1),
  tokens: z.array(z.string().min(1)).min(2),
  solution: z.record(z.string(), z.string()),
  commutativeGroups: z.array(z.array(z.string().min(1)).min(2)).optional(),
});

/**
 * `math_input`: el alumno **escribe** la fórmula en LaTeX (con vista previa KaTeX
 * en vivo) y se compara con las `answers` aceptadas tras normalizar la escritura
 * (espacios, `\dfrac`/`\frac`, `\left`/`\right`…). Es la reconstrucción desde cero
 * más directa: el alumno produce cada símbolo. `answers[0]` es la forma canónica.
 */
export const mathInputSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("math_input"),
  answers: z.array(z.string().min(1)).min(1),
  /** Texto de ayuda en el campo (por defecto, un ejemplo de LaTeX). */
  placeholder: z.string().min(1).optional(),
  /** Forma esperada de la respuesta (LaTeX con `\square`), p. ej. `x = \square`. */
  expectedForm: z.string().min(1).optional(),
  /**
   * Ids de símbolos (de la paleta de la barra) para la fila compacta del editor,
   * p. ej. `["sqrt", "frac", "pm"]`. Si se omite, se usan los principales. Los ids
   * desconocidos se ignoran (la barra siempre ofrece el resto en "Más símbolos").
   */
  symbols: z.array(z.string().min(1)).optional(),
});

/**
 * `graph_point`: figura interactiva. El alumno **arrastra** puntos sobre el
 * plano (el `figure` del ejercicio es el fondo/sistema de coordenadas) hasta
 * colocarlos donde corresponde. Se corrige por posición con tolerancia (colocar
 * el vértice, el foco, un punto de la recta, construir el punto medio…).
 */
export const graphPointSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("graph_point"),
  points: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1).optional(),
        color: z.string().min(1).optional(),
        /** Posición correcta [x, y] en coordenadas de datos. */
        target: figurePointSchema,
        /** Radio de acierto en unidades de datos (por defecto 0.5). */
        tolerance: z.number().min(0).optional(),
        /** Posición inicial [x, y] (por defecto, el origen). */
        start: figurePointSchema.optional(),
      }),
    )
    .min(1),
});

/** Los tipos "hoja" (no compuestos). Se usan sueltos o como partes de un multi_part. */
const leafExerciseSchema = z.discriminatedUnion("type", [
  puzzleDragSchema,
  sequenceOrderSchema,
  matchingSchema,
  multipleChoiceSchema,
  labelingSchema,
  textInputSchema,
  numericSchema,
  hotspotSchema,
  derivationSchema,
  clozeSchema,
  formulaSchema,
  mathInputSchema,
  syntaxTreeSchema,
  graphPointSchema,
]);

/**
 * `multi_part`: ejercicio compuesto con un contexto común (`prompt`) y varias
 * partes, cada una un ejercicio hoja. Se corrige como una unidad: es correcto
 * si todas las partes lo son. Útil para problemas por apartados o
 * demostraciones guiadas. No se anida (las partes son hoja).
 */
export const multiPartSchema = z.object({
  ...baseExerciseShape,
  type: z.literal("multi_part"),
  parts: z.array(leafExerciseSchema).min(1),
});

/** Unión discriminada de todos los tipos de ejercicio, con integridad referencial. */
export const exerciseSchema = z
  .discriminatedUnion("type", [
    puzzleDragSchema,
    sequenceOrderSchema,
    matchingSchema,
    multipleChoiceSchema,
    labelingSchema,
    textInputSchema,
    numericSchema,
    hotspotSchema,
    derivationSchema,
    clozeSchema,
    formulaSchema,
    mathInputSchema,
    syntaxTreeSchema,
    graphPointSchema,
    multiPartSchema,
  ])
  .superRefine((ex, ctx) => {
    if (ex.type === "multi_part") {
      reportDuplicateIds(ex.parts.map((p) => p.id), "parts", ctx);
      ex.parts.forEach((part, i) => refineLeaf(part, prefixed(ctx, ["parts", i])));
    } else {
      refineLeaf(ex, ctx);
    }
  });

/** Aplica la integridad referencial de un ejercicio hoja, emitiendo issues en `ctx`. */
function refineLeaf(ex: LeafExercise, ctx: IssueSink): void {
  switch (ex.type) {
    case "puzzle_drag":
      refinePuzzleDrag(ex, ctx);
      break;
    case "sequence_order":
      refineSequenceOrder(ex, ctx);
      break;
    case "matching":
      reportDuplicateIds(ex.pairs.map((p) => p.id), "pairs", ctx);
      break;
    case "multiple_choice":
      refineMultipleChoice(ex, ctx);
      break;
    case "labeling":
      refineLabeling(ex, ctx);
      break;
    case "syntax_tree":
      refineSyntaxTree(ex, ctx);
      break;
    case "hotspot":
      refineHotspot(ex, ctx);
      break;
    case "derivation":
      refineDerivation(ex, ctx);
      break;
    case "cloze":
      refineSlots(
        ex.blocks.flatMap((b, i) => (b.kind === "text" ? [{ text: b.content, path: ["blocks", i, "content"] }] : [])),
        ["blocks"],
        ex.tokens,
        ex.solution,
        ex.commutativeGroups,
        ctx,
      );
      break;
    case "formula":
      // `latex` es una expresión cruda sin `$`, así que los huecos van dentro de
      // la matemática por diseño (el chequeo de "slot en $...$" no aplica).
      refineSlots(
        [{ text: ex.latex, path: ["latex"] }],
        ["latex"],
        ex.tokens,
        ex.solution,
        ex.commutativeGroups,
        ctx,
      );
      break;
    case "graph_point":
      reportDuplicateIds(ex.points.map((p) => p.id), "points", ctx);
      if (!ex.figure) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["figure"],
          message: "Un graph_point necesita un `figure` como plano de coordenadas.",
        });
      }
      break;
    case "text_input":
    case "numeric":
    case "math_input":
      // Sin integridad referencial adicional.
      break;
  }
}

/** Un deck: la unidad que se carga y se practica. */
export const deckSchema = z
  .object({
    schema: z.literal("oda-puzzle/0.1"),
    /**
     * Identidad estable del deck (opcional). Si está, se usa como clave de
     * persistencia (progreso SRS): sobrevive a renombrar el archivo y permite
     * reemplazar un deck subido por una versión nueva conservando su clave.
     */
    id: z.string().min(1).optional(),
    title: z.string().min(1),
    /**
     * Ruta de categoría base del deck (materia → unidad → …), p. ej.
     * `["Álgebra abstracta", "Teoría de grupos"]`. Los ejercicios heredan esta
     * ruta y pueden extenderla con su propio `path`.
     */
    path: z.array(z.string().min(1)).optional(),
    meta: z
      .object({
        domain: z.string().min(1).optional(),
        description: z.string().min(1).optional(),
      })
      .optional(),
    /** Notas teóricas referenciables por los ejercicios (`theoryRefs`). */
    theory: z.array(theoryNoteSchema).optional(),
    exercises: z.array(exerciseSchema).min(1),
  })
  .superRefine((deck, ctx) => {
    reportDuplicateIds(deck.exercises.map((e) => e.id), "exercises", ctx);
    reportDuplicateIds((deck.theory ?? []).map((t) => t.id), "theory", ctx);

    // Las referencias teóricas deben apuntar a notas existentes.
    const theoryIds = new Set((deck.theory ?? []).map((t) => t.id));
    for (const [exIndex, exercise] of deck.exercises.entries()) {
      for (const [refIndex, ref] of (exercise.theoryRefs ?? []).entries()) {
        if (!theoryIds.has(ref)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["exercises", exIndex, "theoryRefs", refIndex],
            message: `La nota teórica "${ref}" no existe en el deck.`,
          });
        }
      }
    }

    // Los prerrequisitos deben referenciar ejercicios existentes del mismo deck.
    const exerciseIds = new Set(deck.exercises.map((e) => e.id));
    for (const [exIndex, exercise] of deck.exercises.entries()) {
      for (const [reqIndex, reqId] of (exercise.requires ?? []).entries()) {
        if (reqId === exercise.id) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["exercises", exIndex, "requires", reqIndex],
            message: `Un ejercicio no puede ser prerrequisito de sí mismo ("${reqId}").`,
          });
        } else if (!exerciseIds.has(reqId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["exercises", exIndex, "requires", reqIndex],
            message: `El prerrequisito "${reqId}" no existe en el deck.`,
          });
        }
      }
    }
  });

// --- Tipos inferidos (única fuente de verdad = los schemas de arriba) ---

export type Difficulty = z.infer<typeof difficultySchema>;
export type PuzzleDragExercise = z.infer<typeof puzzleDragSchema>;
export type SequenceOrderExercise = z.infer<typeof sequenceOrderSchema>;
export type MatchingExercise = z.infer<typeof matchingSchema>;
export type MultipleChoiceExercise = z.infer<typeof multipleChoiceSchema>;
export type LabelingExercise = z.infer<typeof labelingSchema>;
export type TextInputExercise = z.infer<typeof textInputSchema>;
export type NumericExercise = z.infer<typeof numericSchema>;
export type HotspotExercise = z.infer<typeof hotspotSchema>;
export type DerivationExercise = z.infer<typeof derivationSchema>;
export type ClozeExercise = z.infer<typeof clozeSchema>;
export type ClozeBlock = ClozeExercise["blocks"][number];
export type FormulaExercise = z.infer<typeof formulaSchema>;
export type MathInputExercise = z.infer<typeof mathInputSchema>;
export type SyntaxTreeExercise = z.infer<typeof syntaxTreeSchema>;
export type GraphPointExercise = z.infer<typeof graphPointSchema>;
export type MultiPartExercise = z.infer<typeof multiPartSchema>;
/** Ejercicio hoja: cualquier tipo salvo `multi_part`. */
export type LeafExercise = z.infer<typeof leafExerciseSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type ExerciseType = Exercise["type"];
export type Deck = z.infer<typeof deckSchema>;

// --- Refinamientos por tipo ---

/**
 * Sumidero de issues de validación. Igual que `z.RefinementCtx` en lo que usamos
 * (`addIssue`), pero permite prefijar rutas para validar partes anidadas.
 */
type IssueSink = { addIssue: (issue: z.IssueData) => void };

/** Envuelve un sumidero para anteponer `base` a la ruta de cada issue. */
function prefixed(ctx: IssueSink, base: (string | number)[]): IssueSink {
  return {
    addIssue: (issue) => ctx.addIssue({ ...issue, path: [...base, ...(issue.path ?? [])] }),
  };
}

function refinePuzzleDrag(ex: PuzzleDragExercise, ctx: IssueSink): void {
  refineSlots(
    [{ text: ex.template, path: ["template"] }],
    ["template"],
    ex.tokens,
    ex.solution,
    ex.commutativeGroups,
    ctx,
  );
}

/**
 * Integridad de "rellenar huecos" compartida por `puzzle_drag` (una plantilla) y
 * `cloze` (varios bloques de texto): todos los slots tienen solución, las
 * soluciones están en el banco, no hay slots duplicados ni dentro de `$...$`, y
 * los grupos conmutativos referencian slots reales. `structurePath` ubica los
 * errores generales; cada plantilla trae su `path` para el de "slot en math".
 */
function refineSlots(
  templates: readonly { readonly text: string; readonly path: (string | number)[] }[],
  structurePath: (string | number)[],
  tokens: readonly string[],
  solution: Readonly<Record<string, string>>,
  commutativeGroups: readonly (readonly string[])[] | undefined,
  ctx: IssueSink,
): void {
  const slotIds: string[] = [];
  for (const template of templates) {
    slotIds.push(...extractSlotIds(template.text));
    if (hasSlotInsideMath(template.text)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: template.path,
        message:
          "Un slot [[...]] no puede ir dentro de una región matemática $...$. " +
          "Cierra el $ antes del slot y ábrelo después.",
      });
    }
  }

  if (slotIds.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: structurePath,
      message: "No hay ningún slot [[...]] para rellenar.",
    });
  }

  for (const id of findDuplicates(slotIds)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: structurePath,
      message: `El slot "${id}" aparece más de una vez.`,
    });
  }

  const slotSet = new Set(slotIds);

  for (const slotId of slotSet) {
    if (!(slotId in solution)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["solution"],
        message: `Falta la solución para el slot "${slotId}".`,
      });
    }
  }
  for (const key of Object.keys(solution)) {
    if (!slotSet.has(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["solution", key],
        message: `"${key}" no corresponde a ningún slot.`,
      });
    }
  }

  const tokenSet = new Set(tokens);
  for (const [slotId, value] of Object.entries(solution)) {
    if (!tokenSet.has(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["solution", slotId],
        message: `La solución "${value}" no está entre los tokens del banco.`,
      });
    }
  }

  for (const [groupIndex, group] of (commutativeGroups ?? []).entries()) {
    for (const [slotIndex, slotId] of group.entries()) {
      if (!slotSet.has(slotId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["commutativeGroups", groupIndex, slotIndex],
          message: `El slot "${slotId}" del grupo conmutativo no existe.`,
        });
      }
    }
  }
}

function refineSequenceOrder(ex: SequenceOrderExercise, ctx: IssueSink): void {
  reportDuplicateIds(ex.steps.map((s) => s.id), "steps", ctx);

  const stepIds = new Set(ex.steps.map((s) => s.id));
  for (const [groupIndex, group] of (ex.interchangeableGroups ?? []).entries()) {
    for (const [stepIndex, id] of group.entries()) {
      if (!stepIds.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["interchangeableGroups", groupIndex, stepIndex],
          message: `El paso "${id}" del grupo intercambiable no existe.`,
        });
      }
    }
  }
}

function refineLabeling(ex: LabelingExercise, ctx: IssueSink): void {
  reportDuplicateIds(ex.labels.map((l) => l.id), "labels", ctx);
  reportDuplicateIds(ex.items.map((i) => i.id), "items", ctx);

  const labelIds = new Set(ex.labels.map((l) => l.id));
  for (const [index, item] of ex.items.entries()) {
    if (!labelIds.has(item.labelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["items", index, "labelId"],
        message: `La etiqueta correcta "${item.labelId}" no existe en labels.`,
      });
    }
  }
}

function refineSyntaxTree(ex: SyntaxTreeExercise, ctx: IssueSink): void {
  reportDuplicateIds(ex.constituents.map((c) => c.id), "constituents", ctx);
  reportDuplicateIds(ex.labels.map((l) => l.id), "labels", ctx);
  const labelIds = new Set(ex.labels.map((l) => l.id));
  const n = ex.tokens.length;

  ex.constituents.forEach((c, index) => {
    if (c.from > c.to || c.to >= n) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["constituents", index],
        message: `El rango [${c.from}, ${c.to}] es inválido para ${n} tokens.`,
      });
    }
    if (!labelIds.has(c.labelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["constituents", index, "labelId"],
        message: `La etiqueta "${c.labelId}" no existe en labels.`,
      });
    }
  });

  // Los spans deben anidarse: dos cualesquiera son disjuntos o uno contiene al otro
  // (sin solapes parciales), para formar un árbol válido de constituyentes.
  for (let i = 0; i < ex.constituents.length; i++) {
    for (let j = i + 1; j < ex.constituents.length; j++) {
      const a = ex.constituents[i]!;
      const b = ex.constituents[j]!;
      const disjoint = a.to < b.from || b.to < a.from;
      const aInB = b.from <= a.from && a.to <= b.to;
      const bInA = a.from <= b.from && b.to <= a.to;
      if (!disjoint && !aInB && !bInA) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["constituents", j],
          message: `Los constituyentes "${a.id}" y "${b.id}" se solapan parcialmente (no forman un árbol).`,
        });
      }
    }
  }
}

function refineHotspot(ex: HotspotExercise, ctx: IssueSink): void {
  if (!ex.svg && !ex.figure) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["svg"],
      message: "Un hotspot necesita un fondo: `svg` o `figure`.",
    });
  }
  reportDuplicateIds(ex.labels.map((l) => l.id), "labels", ctx);
  reportDuplicateIds(ex.targets.map((t) => t.id), "targets", ctx);

  const labelIds = new Set(ex.labels.map((l) => l.id));
  for (const [index, target] of ex.targets.entries()) {
    if (!labelIds.has(target.labelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targets", index, "labelId"],
        message: `La etiqueta correcta "${target.labelId}" no existe en labels.`,
      });
    }
  }
}

function refineDerivation(ex: DerivationExercise, ctx: IssueSink): void {
  reportDuplicateIds(ex.justifications.map((j) => j.id), "justifications", ctx);
  reportDuplicateIds(ex.rows.map((r) => r.id), "rows", ctx);

  const justificationIds = new Set(ex.justifications.map((j) => j.id));
  for (const [index, row] of ex.rows.entries()) {
    if (!justificationIds.has(row.justificationId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rows", index, "justificationId"],
        message: `La justificación "${row.justificationId}" no existe en justifications.`,
      });
    }
  }
}

function refineMultipleChoice(ex: MultipleChoiceExercise, ctx: IssueSink): void {
  reportDuplicateIds(ex.options.map((o) => o.id), "options", ctx);

  const optionIds = new Set(ex.options.map((o) => o.id));
  for (const [index, id] of ex.correctOptionIds.entries()) {
    if (!optionIds.has(id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctOptionIds", index],
        message: `La opción correcta "${id}" no existe en options.`,
      });
    }
  }
}

// --- Helpers de validación internos ---

function findDuplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicated.add(value);
    else seen.add(value);
  }
  return [...duplicated];
}

function reportDuplicateIds(
  ids: readonly string[],
  path: string,
  ctx: IssueSink,
): void {
  for (const id of findDuplicates(ids)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [path],
      message: `El id "${id}" está duplicado.`,
    });
  }
}
