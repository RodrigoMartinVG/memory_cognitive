# Diseño — Organización jerárquica y ejercicios complejos

> Nota de diseño (no implementación cerrada). Continúa la línea de
> `oda-puzzle-engine-ideas.md`. Recoge dos evoluciones grandes pedidas: (A)
> organizar ejercicios en categorías/subcategorías con progreso y repaso por
> categoría, y (B) tipos de ejercicio más complejos (demostraciones, geometría
> visual, análisis sintáctico).

---

## A. Organización jerárquica + progreso por categoría

Separar dos conceptos distintos:

### A.1 Taxonomía (el árbol materia → unidad → subcategoría)

¿Dónde vive el árbol?

| Opción | Descripción | Pros | Contras |
|---|---|---|---|
| **Formato** | Cada deck/ejercicio declara `path: [..]` o `tags`. El árbol se deriva del contenido. | Autodescriptivo, portable, una IA lo genera. | Reorganizar = editar contenido. |
| **Biblioteca (app)** | Carpetas gestionadas por el usuario en `localStorage`; los decks se colocan dentro. | Reorganización libre sin tocar contenido. | La organización no viaja con el archivo. |

**Recomendación:** por capas. Añadir `path`/`tags` *opcional* a nivel de deck
(y quizá de ejercicio) como colocación por defecto y autodescripción; encima,
una biblioteca en la app que pueda reorganizar. Empezar por lo del formato
(barato). La UI de carpetas arrastrables es posterior.

**Modelo mental (para presentación):** las categorías amplias suelen ser
*materias* de una carrera; las subcategorías, *unidades* o *temas*. El árbol es
genérico en profundidad, así que soporta carrera → materia → unidad → tema sin
límite. Idea futura: que un deck declare **nombres de nivel** (p. ej. `["Materia",
"Unidad", "Tema"]`) para rotular la jerarquía en la UI, o hacer más prominente
el nivel superior. **Hecho:** navegador con drill-in (entrar en una categoría) +
colapsar/expandir en línea (`CategoryBrowser`).

### A.2 Progreso y "nivel" por categoría — **lo más barato y de más valor**

Ya existe estado por ejercicio (cajas Leitner, `due`, fallos). El progreso por
categoría es una **función pura de agregación** sobre esas estadísticas,
agrupando por rama del árbol:

- *repaso pendiente* = nº de ejercicios `due` en el subárbol.
- *dominio/progreso* = fracción en caja alta, o promedio de caja / (futuro)
  retrievability media.
- *distribución* = recuento por caja.

Construir esto **primero**: no depende de resolver la taxonomía completa y
convierte el SRS de "una lista" en "un sistema que sabe dónde estás". Vive en
`src/core/srs/` como funciones puras (agregación), sin tocar la UI.

---

## B. Tipos de ejercicio más complejos

Los ejemplos pedidos, mapeados a qué capacidad requieren:

| Dominio | Necesita | ¿Ya se puede? |
|---|---|---|
| Definiciones (álgebra) | huecos en definición; término↔definición | Sí (`puzzle_drag`, `matching`) |
| Teoremas + demostraciones | ordenar pasos; justificar cada paso; rellenar líneas | Parcial (`sequence_order`); falta demostración estructurada y multi-parte |
| Geometría visual | etiquetar/arrastrar sobre una figura | No (renderer visual nuevo) |
| Análisis sintáctico | etiquetar tokens; construir árbol | No (tipo `labeling`; luego `tree`) |

Capacidades nuevas reutilizables que emergen:

1. **`labeling`** — asignar a cada elemento de una lista una categoría de un
   conjunto. Muy reutilizable (POS tagging, clasificar, justificar pasos,
   química). Tipo nuevo pero simple; alto rendimiento. **Primer candidato.**
2. **Ejercicio compuesto / multi-parte** — contenedor con contexto común y
   varios sub-ejercicios encadenados. Lo que pide una demostración larga o un
   problema por apartados.
3. **Renderers visuales/estructurales** (diagrama con zonas; construcción de
   árbol) — para geometría y árboles sintácticos. Caro; posponer hasta que 1 y
   2 estén probados. **Hecho:** `hotspot` (etiquetar sobre SVG). Pendientes:
   - **Figuras geométricas (construcción):** más allá de etiquetar un SVG dado,
     construir/manipular la figura (mover vértices, trazar, medir). Opciones:
     integrar una lib (GeoGebra/JSXGraph) o un mini-motor SVG propio con puntos
     arrastrables y restricciones. Grande.
   - **Árboles sintácticos:** análisis de constituyentes con corchetes/llaves
     horizontales sobre la oración (o árbol de nodos). El alumno agrupa palabras
     en constituyentes y los etiqueta (NP, VP…). Requiere un renderer de
     bracketing/árbol y un grader de estructura de árbol. Relacionado con el
     "árbol de nodos" (ideas §2-B) y con `labeling`.

**Demostraciones "de libro" — HECHO:** tipo `cloze` (prosa + matemáticas
inline/bloque `$$` + notas + huecos), además de `derivation` (dos columnas).
Cubre la forma en que las pruebas aparecen en los libros. Futuro: que el alumno
también produzca enunciados/pasos, no solo rellene huecos o elija justificación.

### Conexión con la deuda técnica ya identificada

- Demostraciones largas es donde el `template` como *string* se queda corto y
  empieza a pagar el **árbol de nodos** (ideas §2-B).
- Todo esto es la señal de que **Objetos de Conocimiento** (§1-B) y
  **primitivas componibles** (§1-C) empiezan a hacer falta.

---

## Cómo decidir cuándo diseñar por adelantado

El consejo "escribe contenido real y deja que rompa el formato" es una
**heurística contra el sobre-diseño especulativo, no una ley**. Se rompe cuando
se justifica. Criterio práctico:

- **Diseñar por adelantado** cuando la forma de la necesidad ya está clara y el
  coste de retrofitear después es alto. Ejemplos aquí: la agregación de progreso
  por categoría (forma clara, base de todo), el campo `path`/`tags` (cambio
  fundacional y barato), y —si al planificar la tanda de grupos se ve
  inevitable— el árbol de nodos para demostraciones.
- **Dejar que el contenido lo dicte** cuando hay varias formas plausibles y no
  está claro cuál se usará de verdad (p. ej. el nivel exacto de "primitivas
  componibles", o el diseño del ejercicio multi-parte). Ahí un piloto de
  contenido real ahorra diseñar de más.

En resumen: usar la heurística como guardarraíl, no como freno; el formato es
`0.x` y se puede refactorizar sin miedo.

---

## Secuencia recomendada (revisable)

1. **Agregación de progreso por categoría** (core puro, barato, alto valor).
2. **`path`/`tags` opcional en el schema** + derivar el árbol + vista de
   progreso por rama. (Habilita también colocar decks subidos en una categoría.)
3. **Tipo `labeling`** (schema + grader puro + renderer) — desbloquea análisis
   sintáctico y clasificación, y enriquece demostraciones.
4. **Piloto de contenido real** en un dominio complejo (teoría de grupos) para
   afinar qué hace falta antes de invertir en multi-parte / árbol de nodos /
   renderers visuales — sin tratarlo como requisito rígido: si el diseño ya es
   evidente, adelantarlo.
5. Ejercicio compuesto, árbol de nodos, renderers de geometría, según lo anterior.
