# Backlog — Oda Puzzle Engine

Estado: **funcional y creciendo**. Core (validación, corrección, SRS Leitner,
progreso por categoría) + 15 tipos de ejercicio (`puzzle_drag`, `sequence_order`,
`matching`, `multiple_choice`, `labeling`, `text_input`, `numeric`, `hotspot`,
`derivation`, `cloze`, `formula`, `math_input`, `syntax_tree`, `graph_point`,
`multi_part`) + graficado declarativo (datos y fórmula) + teoría referenciable +
navegador de categorías con drill-in + 4 modos de práctica + 11 decks. 180 tests
verdes, typecheck estricto y build limpios.

Las secciones "Diferido" recogen dirección futura evaluada en
`oda-puzzle-engine-ideas.md`, no trabajo inmediato.

---

## Mejoras UX/UI (en curso — 6 frentes pedidos)

- [x] **Bug espaciado LaTeX en botones:** `MathText` envuelto en un `<span>`
  (evita que los segmentos sean flex items con espacios recortados).
- [x] **Micro-feedback:** shake al fallar / pop al acertar (`ExercisePlayer`).
- [x] **Interacción — DragOverlay:** ficha flotante que sigue el puntero al
  arrastrar (puzzle_drag + cloze), vía `slotFilling`. + Enter para comprobar/avanzar.
- [x] **Click para rellenar el siguiente hueco** (puzzle_drag + cloze): tocar
  una ficha del banco la coloca en el primer hueco vacío (activación por
  distancia para separar toque de arrastre). + hint.
- [x] **Teclado 1–9 en opción múltiple** (desactivado dentro de multi_part vía
  `keyboard` en `LeafRenderer`) + números guía en las opciones.
- [x] **Orden barajado de las opciones** (una vez por intento, `shuffle` en `useMemo`):
  `multiple_choice`, `labeling`, `derivation` (banco de razones) y `hotspot` (paleta),
  para que no aparezcan siempre en la misma posición. El atajo 1–9 respeta el orden mostrado.
- [x] **Matching con líneas de conexión** (overlay SVG que une cada pareja;
  verde/rojo al comprobar; se recalcula con ResizeObserver).
- [x] **Confeti** (canvas-confetti) al completar perfecto + **sonidos**
  sintetizados (Web Audio, sin assets) con interruptor 🔊 en la cabecera.
- [x] **Tema/acento configurable** (`ThemeRoot` + `useAccent`; selector 🎨 de
  color de acento persistido) + alternador claro/oscuro.
- [x] **Retención por ítem (curva del olvido)**: `estimatedRetention(stats, now)`
  + detalle expandible por ejercicio (recuerdo %, caja, aciertos, próximo repaso).
- [x] **Historial temporal de retención**: se guarda el historial de repasos
  (`ReviewEvent[]` en `ExerciseStats`, acotado); `retentionHistory` muestrea la
  curva (diente de sierra olvido/refuerzo); `RetentionChart` (SVG, 1 serie,
  línea+área, referencia 50%, marcadores verde/rojo con tooltip) en el detalle.
- [ ] **Interacción (resto):** limpiar/deshacer respuesta.
- [x] **Modos de juego:** Normal / Contrarreloj / Vidas / Examen (selector en la
  home, aparte del orden). `Practice` con racha visible (🔥), puntos (con bonus de
  racha), vidas (♥), temporizador, examen (sin feedback → resultados al final con
  lista ✓/✗), y celebración/resumen. `ExercisePlayer` con `revealFeedback`.
  Pendiente opcional: confeti, sonidos.
- [x] **Estética/transiciones:** transición de entrada (fade + slide-up) por
  ejercicio, alternador claro/oscuro en la cabecera, `prefers-reduced-motion`.
  Pendiente opcional: transición home↔práctica, tema/acento configurable.
- [x] **Funciones de estudio:** **pistas** (campo `hint` revelable antes de
  responder, en `ExercisePlayer`) y **reintentar al fallar** (interruptor en la
  home; `Practice` reinserta el fallado al final de la cola, salvo en examen).
- [x] **Listar/previsualizar ejercicios de una categoría** (al entrar en ella,
  `CategoryBrowser` muestra sus ejercicios) y **practicar uno puntual** (sesión
  de un solo ítem). `exercisesAt` en library.
- [x] **"Estado de salud" por ítem** (`memoryHealth(stats, now)`):
  nuevo/aprendiendo/repasar/dominado + fuerza 0..1, mostrado por ejercicio.
- [x] **Indicador visual de consolidación (plantita)** (`PlantIndicator`, `plantFor`):
  brote 🌱 → hojas 🌿 → maceta 🪴 → árbol 🌳 → flor 🌸 según la fuerza; se marchita 🥀
  cuando toca repasar (se está olvidando). En cada fila de ejercicio del navegador,
  con tooltip de recuerdo %. La curva del olvido (`RetentionChart`) sigue en el detalle
  expandible; la plantita la hace visible de un vistazo.
- [x] **Longitud de sesión configurable** (10/20/40/Todos, persistida) + **repaso global
  con cobertura** (`buildReviewQueue`: vencidos primero, luego los menos vistos → sesión
  a sesión se **barren todos**). `capSession` acota la práctica por categoría.
- [x] **Alcance del repaso global** (`ReviewScopeModal`, árbol completo con casillas):
  elegir qué categorías entran en la repetición espaciada. Modelo por exclusión
  (`inReviewScope`), persistido; botón "⚙ Alcance del repaso" en la home.

## Ruta priorizada (orientada a funcionalidad)

Criterio: **funcionalidad nueva por unidad de esfuerzo**, respetando
dependencias. Esta es la ordenación vigente (supersede al orden suelto de abajo).

**Exportación de contenido** ✅ HECHO (complementa la carga):
- [x] Exportar todo / una materia / una categoría, eligiendo split: un solo
  archivo (un deck reimportable), un archivo por subcategoría (ZIP) o uno por
  ejercicio (ZIP). `buildExportDeck` (ids únicos, `requires` remapeado, rutas
  relativas, round-trip válido) + `groupByChildCategory` + `download.ts`
  (jszip) + `ExportModal`. Botón "Exportar" en la home.

**Hito 1 — Abrir la plataforma** ✅ HECHO:
1. [x] Cargar/pegar decks JSON del usuario + `id` de deck (clave estable) +
   persistir en `localStorage` y gestionar (listar/borrar) los subidos. Errores
   de validación legibles. `src/library/deckStore.ts` + `AddDeckModal`. Entran
   al árbol de categorías con seguimiento propio.
2. [x] `FORMAT.md` (referencia del formato) + prompt para IA copiable en el modal
   (`src/ui/authoringHelp.ts`).

**Hito 2 — Estudio tangible + cobertura barata** ✅ HECHO:
3. [x] Panel de progreso (`StatsPanel`): tiles Total/Dominados/Por repasar +
   distribución por caja de Leitner + "Repasar lo pendiente". (El progreso por
   materia ya lo da `CategoryBrowser`.) Pendiente opcional: racha/próximas fechas.
4. [x] Tipos hoja `text_input` (texto con variantes, `caseSensitive`) y `numeric`
   (con `tolerance` y `unit`). Schema + graders + renderers + tests + ejemplos.

**Hito 3 — Gran capacidad nueva (dominios visuales):**
5. [x] Tipo `hotspot`: etiquetar puntos sobre un diagrama SVG inline (renderizado
   aislado vía `<img data:>`), reutiliza la mecánica de `labeling`. Schema +
   `gradeHotspot` + renderer + tests. Materia **Geometría** de ejemplo.
   Pendiente futuro: construcción de figuras / árboles sintácticos.
   [⭐⭐⭐⭐⭐ · L]
   - Contenido ampliado: 6 decks integrados (Trigonometría, Algoritmos, Teoría
     de grupos, **Geometría**, **Lengua**, **Álgebra**) que cubren los 10 tipos.

**Demostraciones / resolución** ✅ (resuelve feedback de que estaban flojas):
- [x] Tipo `derivation`: demostración/resolución a dos columnas (enunciado ∣
   justificación elegida de un banco; razones repetibles). Cubre demostrar y
   resolver ecuaciones paso a paso.
- [x] Tipo `cloze`: demostración "de libro" en prosa (bloques texto/fórmula-en-
   bloque/nota) con huecos arrastrables. Matemáticas en bloque `$$...$$`
   universales (en cualquier cadena). Mecánica de huecos compartida con
   `puzzle_drag` (`slotFilling`, `gradeSlots`). Contenido: $\sqrt2$ irracional.
   Futuro: que el alumno también produzca enunciados/pasos, no solo rellene.

**Gráficas (`figure`) ✅ HECHO:**
- [x] Capacidad de graficado declarativa (datos): `figure` en cualquier ejercicio
   (`FigureView` SVG, escala uniforme; series/lines/markers/labels); `hotspot` con
   `figure` de fondo. **Unidad de Cónicas** (`content/conicas.json`, 9 ejercicios,
   puntos generados por script) que la estrena.
- [x] **Graficar por fórmula** (`y=f(x)`): evaluador seguro `compileExpr`
   (`src/core/plot/expr.ts`, descenso recursivo, sin `eval`; funciones y
   constantes); series con `fn`/`domain`/`samples`; `FigureView` muestrea y
   rompe la línea en asíntotas/fuera de rango. Validado en el schema.
- [x] **Unidades grandes:** Análisis matemático (`analisis.json`, gráficas por
   fórmula) y Álgebra lineal (`algebra_lineal.json`, vectores/matrices/sistemas).
- [x] **Apartado teórico referenciable:** `deck.theory` (notas con bloques
   heading/text/math/figure); `theoryRefs` en ejercicios; botón "📖 Teoría" →
   `TheoryModal` (popup grande). Validación de referencias en el schema.
- [x] **Cónicas exhaustiva:** 48 ejercicios en 9 subcategorías (Introducción,
   Circunferencia, Elipse, Parábola, Hipérbola, Excentricidad, Clasificación,
   Trasladadas, Problemas), progresión con `requires`, `theoryRefs` y `hint`;
   usa 11 tipos (incl. hotspot sobre gráfica, derivation, cloze, labeling,
   sequence, multi_part y **6 `graph_point`**: colocar foco/focos/co-vértices/
   vértices/centro/punto sobre curva) + figuras. 9 notas de teoría (categorizadas).
   Script `gen_conicas.mjs`. Teoría navegable por categoría (botón "📖 Teoría").
- [x] **Trigonometría amplia y profunda:** reconstruida de 10 a **46 ejercicios**
   en 9 subcategorías (Ángulos y radianes, Círculo unitario, Triángulo rectángulo,
   Valores notables, Gráficas, Identidades, Suma y ángulo doble, Ecuaciones,
   Aplicaciones), progresión con `requires`/`hint`; usa los 12 tipos, incluidas
   **gráficas por fórmula** (seno/coseno/tangente con asíntotas), un **hotspot**
   sobre el triángulo y **5 `graph_point`** (punto del círculo unitario a un
   ángulo, máximo del seno, cero del coseno). 9 notas de teoría. Script `gen_trig.mjs`.

**Nuevas capacidades pedidas (ver diseño §B.3):**
- [x] **`math_input` — escribir una fórmula DESDE CERO (Fase 1: LaTeX + preview KaTeX):**
   el alumno escribe la fórmula en LaTeX en un textarea y la ve renderizada en vivo
   (KaTeX, try/catch con estado de error). Corrección: normalización de escritura
   (`latexNormalize.ts`: espacios, `\dfrac`/`\frac`, `\left`/`\right`, llaves de
   super/subíndice) + coincidencia con `answers` aceptadas. **Sin MathLive todavía**
   (Fase 2). Grader `gradeMathInput` + tests del normalizador (7) y del grader.
   5 ejemplos en `formulas.json` ("Escribir fórmula": Pitágoras, cuadrática, Euler,
   derivada de xⁿ, gaussiana). Se descartó el constructor por bloques (`formula_build`,
   eliminado por UX pobre). Ver [[active-reconstruction-over-recall]].
   - [x] **Modo ASCII (además de LaTeX):** toggle LaTeX/ASCII en el campo (persistido);
     ASCII (`sqrt(x)`, `a/b`) → LaTeX con `asciimath2tex` (motor de Numbas) para preview
     y corrección; el normalizador unifica `\cdot`/`\times` con la yuxtaposición. Campo
     `expectedForm` (LaTeX con `\square`) para orientar la forma esperada.
   - [x] **Barra de símbolos (común a los 3 modos):** `MathToolbar` con botones-icono
     (KaTeX) de estructuras/operadores/griegas/conjuntos, tabla declarativa `mathSymbols.ts`
     (cada símbolo con su forma LaTeX/ASCII y marcador de cursor `$0`). Inserción despachada
     por modo: en textarea (LaTeX/ASCII) inserta en el cursor y lo reposiciona; en Visual
     usa el handle `insert()` de `MathField` (`$0`→`#?` placeholder de MathLive).
     - [x] **Compacta + panel:** fila con los símbolos `primary` + botón "Más" que abre un
       Popover **por categorías** con todos. Campo opcional `symbols` en `math_input` (ids)
       para fijar la fila compacta por ejercicio (ids desconocidos se ignoran).
   - [~] **Equivalencia numérica opcional (mathjs):** descartada por ahora (demasiado
     compleja y engañosa en identidades constantes tipo Euler, que sobre-aceptan). Las
     variaciones se cubren con variantes en `answers`.
- [x] **Fase 2 — MathLive como modo visual (controlado):** tercer modo "Visual" en el
   toggle (LaTeX/ASCII/Visual). `MathField` (React, imperativo) envuelve `<math-field>`
   con la receta de `../matex`: `mathlive/static.css`, `mathVirtualKeyboardPolicy='manual'`
   (el teclado virtual no aparece solo), `menuItems=[]`, `smartMode=false`, `popoverPolicy='off'`,
   `soundsDirectory=null`, chrome oculto vía `::part()`, y `renderableLatex` (quitar
   `\placeholder{}`) para preview/corrección. **Carga diferida** (React.lazy): MathLive
   queda en un chunk aparte (~226 KB gzip) y solo se carga al elegir el modo visual — el
   bundle principal no crece. `latex` es fuente compartida por LaTeX/Visual. Ver
   [[matex-mathlive-katex-reference]].
- [x] **`formula` — reconstrucción activa de fórmulas (huecos DENTRO de KaTeX):** el
   caso de uso central de memorización. Nuevo tipo: `latex` (expresión cruda con
   `[[id]]` dentro de la matemática) renderizada de una pieza con `\htmlId`; las
   casillas se **portalan** en su sitio (el contexto de dnd-kit atraviesa el portal).
   Reutiliza `gradeSlots`/`useSlotFilling` (cero cambios en la corrección). Sirve
   para reconstruir desde cero o desde una construcción incompleta. Deck nuevo
   `content/formulas.json` (24 ejercicios): fórmulas + definiciones difíciles +
   enunciados de teoremas + demostraciones en análisis, álgebra lineal, probabilidad
   y topología. Se **descartó** un tipo `recall` (flashcard) porque la autoevaluación
   permite el autoengaño; ver [[active-reconstruction-over-recall]].
- [x] **`graph_point` — figuras geométricas interactivas (primer paso):** arrastrar
   puntos sobre el plano (`figure` de fondo) hasta su sitio; se corrige por posición
   con tolerancia. `figureGeometry.ts` (transform compartido) + `graphPointSchema` +
   `gradeGraphPoint` + renderer `GraphPoint` (pointer capture nativo). 3 ejemplos en
   Cónicas (foco de la parábola, focos de la elipse, punto sobre la circunferencia).
   Tests de schema y grader. Futuro: construcción libre (trazar/medir/mover vértices).
- [x] **`syntax_tree` — análisis sintáctico (v1: etiquetar constituyentes):** la oración
   (`tokens`) con corchetes apilados encima (los `constituents`, sobre rangos `[from,to]`,
   anidados por contención = el árbol); el alumno **etiqueta** cada corchete (SN, SV, Det…)
   del banco, patrón de `hotspot`/`labeling`. Renderer con **CSS grid** (columnas = tokens,
   fila = profundidad de anidamiento; sin medir píxeles); desempate de rango igual por orden
   (SV→V). Schema + `refineSyntaxTree` (rangos válidos, etiquetas, anidamiento sin solapes) +
   `gradeSyntaxTree`. Deck `content/sintaxis.json` (5 ejercicios, Lengua). Tests grade+schema.
   - [x] **v2 — modo `build` (definir rangos):** `mode:"build"` — el alumno **define
     desde-hasta** cada estructura (toca 1.ª y última palabra) y la etiqueta; se corrige
     por el conjunto de `(from,to,labelId)` (`gradeSyntaxTreeBuild`). Palabras clicables,
     selección resaltada, quitar constituyentes, contador «marcadas N/total», ✓/✗ al
     comprobar. Ejemplo en el deck (subcategoría «Construir»).
   - [x] **Visual al estilo escolar:** corchetes de colores con **función arriba** (`side:"above"`)
     y **subrayados abajo** (`side:"below"`), `color` por constituyente. Deck reescrito (6
     oraciones graduales, incl. copulativa/atributo, CD, CC lugar, sujeto tácito y una
     compuesta completa) + 4 notas de teoría (sujeto/predicado, sintagmas, funciones, cómo analizar).

**Hito 4 — Estructurar y escalar:**
6. [x] Rutas de aprendizaje / prerrequisitos. Campo `requires` (ids del mismo
   deck) + `timesCorrect` monótono en el SRS + `isUnlocked` + `locked` agregado
   por rama + badge 🔒 en el navegador. **Política:** los candados solo condicionan
   el **repaso automático global** (`buildReviewQueue` excluye bloqueados); la
   práctica **explícita** (una categoría con `orderSession`, o un ítem concreto)
   **incluye todo** — así elegir practicar algo nunca lleva a una pantalla vacía.
   Ejemplo en Álgebra. Validación de referencias y auto-referencia. Futuro:
   detección de ciclos; prerrequisitos entre categorías/conceptos.
7. Editor de autoría (formulario → selección directa). [⭐⭐⭐⭐ · L] — PENDIENTE
   (la segunda mitad de H4; la más grande).

**Hito 5 — Pulido/optimización (oportunista, no es funcionalidad nueva):**
8. Nombres de nivel en la jerarquía; import/export de progreso; code-splitting
   de KaTeX; FSRS; documentación pública del formato (v1.0).

---

## Ahora (siguiente iteración)

- [ ] **Cargar un deck desde archivo JSON** (`FileReader`) → practicar como una
      tanda propia con seguimiento independiente. La persistencia ya está
      indexada por `deckKey`; solo falta el selector de archivo y una **clave
      estable** para el deck subido (ver ítem del schema `id` de deck abajo).
      Mostrar los errores de validación de `parseDeckJson` de forma legible si
      el archivo es inválido.
- [ ] **`id` opcional a nivel de deck en el schema.** Identidad estable para el
      seguimiento (sobrevive a renombrar el archivo). Si está, es la clave de
      persistencia; si no, se deriva un hash del contenido. Habilita el ítem
      anterior de forma limpia.
- [x] **Sistema de diseño.** Adoptado **Mantine** (v9) para toda la UI en vez de
      CSS a mano; tono "hueso" con superficie blanco-roto cálido en el tema.
- [ ] **Smoke tests de renderers (jsdom + React Testing Library).** Cubrir la
      interacción viva (arrastrar/soltar, seleccionar) que hoy no está testeada
      —la lógica de corrección y SRS sí lo está—.

## Próximo

> Los dos ejes de organización y ejercicios complejos están detallados en
> `design-organization-and-exercise-types.md`.

- [x] **Agregación de progreso por categoría** (core puro). `buildProgressTree`
      en `src/core/srs/progress.ts`: agrupa por rama y calcula pendientes,
      dominados, distribución de cajas y progreso 0..1. → diseño §A.2
- [x] **`path` opcional en el schema** (deck + ejercicio) + `effectivePath` +
      capa de biblioteca (`src/library/`) + árbol de categorías con progreso y
      práctica por rama (mezcla decks). Falta `tags` (cross-cutting). → §A.1
- [x] **Tipo de ejercicio `labeling`** (etiquetar cada elemento con una
      categoría de un conjunto). Schema + `gradeLabeling` + renderer, con tests.
      Usado en el piloto de grupos (clasificar estructuras/subgrupos). → §B.1
- [ ] **Vista de progreso por deck.** Mostrar cajas de Leitner, cuántos tocan
      hoy (`due`), racha y aciertos. Hoy el estado existe pero no se ve.
- [ ] **Reinserción de fallos dentro de la sesión.** Volver a mostrar al final
      de la tanda los ejercicios fallados (ciclos cortos), como plantea el
      prospecto para el modo "Refuerzo Activo".
- [ ] **Code-splitting de KaTeX.** El bundle supera 500 kB por KaTeX; cargarlo
      de forma diferida reduce el arranque.
- [ ] **Gestión de decks subidos.** Listar/borrar decks importados y su
      progreso; exportar/importar el progreso (`localStorage`) como respaldo.

## Más adelante

- [ ] **Biblioteca de carpetas gestionada por el usuario.** UI para crear/mover
      categorías y colocar decks, por encima de la taxonomía del formato. →
      diseño §A.1
- [x] **Ejercicio compuesto / multi-parte.** Tipo `multi_part`: contexto común
      + partes (ejercicios hoja), correcto si todas lo son. Requirió refactor de
      los renderers a contrato "controlado por callback" (`onChange`); el
      "Comprobar" y la corrección (`gradeExercise`) viven en `ExercisePlayer`.
      Ejemplo real en grupos ($\mathbb{Z}_4$). → §B.2
- [x] **Piloto de contenido complejo (teoría de grupos).** `content/teoria_grupos.json`:
      9 ejercicios (definiciones, subgrupos, teoremas, demostraciones,
      homomorfismos) usando los 5 tipos. **Hallazgo:** los tipos actuales +
      `labeling` cubren bien una intro; el primer hueco real aparecería con
      **demostraciones con justificación por paso** (enunciado∣razón) → confirma
      multi-parte / dos columnas como próxima evolución, pero NO fue forzada aún.
- [ ] **Renderers visuales/estructurales.** Geometría (diagrama con zonas,
      etiquetar/arrastrar sobre figura) y árboles sintácticos (construcción de
      árbol). Caro; tras validar `labeling` y multi-parte. → diseño §B.3
- [ ] **Drag & drop en Matching.** Hoy es por selección (táctil y accesible);
      el arrastre con líneas de conexión es una mejora visual opcional.
- [ ] **Documentar el formato `0.x`.** Referencia del schema, semántica de cada
      campo, ejemplos mínimos y avanzados, y guía específica para que un LLM
      genere decks válidos. Hacerlo bien cuando el schema se sienta estable
      (ideas §7). Es uno de los activos más fuertes del proyecto.
- [ ] **Formulario de autoría (editor B).** UI que genera el JSON sin escribirlo
      a mano. Solo cuando el schema esté estable (ideas §6-B).

## Diferido (dirección futura, evaluada en ideas.md — no ahora)

- Migrar `template` de string a árbol de nodos (render HTML/KaTeX/SVG/PDF) —
  ideas §2-B. Es transformación de datos, no reescritura del engine.
- Modelo de "Objetos de Conocimiento" (conceptos con múltiples
  representaciones) — ideas §1-B. El gancho `conceptId` ya existe.
- FSRS en lugar de Leitner — ideas §5-B. Solo con datos de uso reales que
  calibrar.
- Dependencias entre ejercicios (`requires`/`unlocks`) — ideas §4-B.
- Primitivas de interacción componibles (`slot`, `sortable`, `connectable`…) —
  ideas §1-C.
- Editor de nodos/pipeline tipo Node-RED — ideas §6-D.
- Declarar versión pública `1.0` del formato y múltiples implementaciones
  externas (VS Code, Obsidian, Jupyter, compilador desde Matex) — ideas §7.

---

## Deuda técnica aceptada (consciente, documentada)

- `template` como string con `[[slot]]` en vez de árbol de nodos.
- Convención de math inline `$...$` como capa de presentación (no altera el
  schema; toda cadena es "texto enriquecido").
- Leitner simple en vez de FSRS.
- Sin dependencias entre ejercicios.
- Schema `0.x` interno, sin versión pública ni garantía de compatibilidad.
