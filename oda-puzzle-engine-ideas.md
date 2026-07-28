# Oda Puzzle Engine — Mapa de decisiones de diseño

> Estado del proyecto: **cero absoluto**. No existe formato, engine ni editor.
> El `demo.html` fue un experimento desechable. Este documento no es una
> especificación cerrada — es un mapa de las decisiones que hay que tomar,
> con las alternativas que existen para cada una, sus pros/contras, y una
> recomendación de por dónde empezar.

---

## 0. Principio fundacional

**El producto no es el editor ni el engine. Es el formato.**

El formato (hoy JSON, quizás otra cosa más adelante) es la pieza que debe
sobrevivir a cualquier reescritura de UI o de stack. Engine y editor son
consumidores del formato, no su dueño. Esto tiene una consecuencia concreta
y verificable: **todo lo que se puede construir con el editor debe poder
escribirse a mano en el formato, y viceversa, sin pérdida de información.**

Esta idea condiciona todas las decisiones de abajo, así que queda fijada
como axioma y no se vuelve a discutir en cada sección.

---

## 1. Alcance y ambición del formato

| Opción | Descripción | Pros | Contras |
|---|---|---|---|
| **A. Ejercicios aislados** (lo que hay en el prospecto original) | El JSON describe `exercises[]`, cada uno con `type`, `prompt`, payload específico. | Simple de implementar. Se puede tener un ejercicio funcionando en una tarde. | No escala bien a "cursos". Difícil relacionar ejercicios entre sí. |
| **B. Objetos de Conocimiento** | Cada concepto (`producto interno`, `grupo cíclico`) tiene múltiples *representaciones* (definición, ejemplo, contraejemplo, ejercicio drag, matching, flashcard...) que apuntan al mismo objeto. | Modela lo que realmente importa: el concepto, no la pregunta. Permite reutilizar un concepto en distintos tipos de práctica sin duplicar contenido. | Mucho más trabajo de diseño de schema y de UI antes de tener algo usable. Requiere resolver "representaciones" antes de resolver "ejercicios". |
| **C. Primitivas de interacción componibles** | En vez de `type: puzzle_drag`, se define un ejercicio combinando primitivas (`slot`, `sortable`, `connectable`, `editable`, `selectable`). | Máxima flexibilidad a largo plazo; nuevos tipos de ejercicio sin tocar el engine. | Es el nivel de abstracción más caro de diseñar bien. Alto riesgo de over-engineering si todavía no sabés qué combinaciones necesitás en la práctica. |

**Recomendación:** empezar por **A**. B y C son evoluciones naturales *si*
el formato A se queda corto en la práctica — pero eso solo se descubre
escribiendo ejercicios reales, no diseñando en abstracto. Vale la pena
dejar anotado en el schema desde el día uno un campo `concept_id` opcional
(string libre) para que, si más adelante se migra a B, los ejercicios
existentes ya tengan el "gancho" para agruparse por concepto sin romper
nada.

---

## 2. Cómo se describe la estructura de una expresión/paso

| Opción | Ejemplo | Pros | Contras |
|---|---|---|---|
| **A. Template string** | `"expression_template": "[SLOT_1] + [SLOT_2] = 1"` | Trivial de escribir a mano y de generar con un LLM. Cero parser necesario. | Mezcla contenido con forma de render. Difícil renderizar lo mismo como SVG/PDF sin reglas ad-hoc. |
| **B. Árbol/lista de nodos** | `"expression": [{"slot":"left"}, "+", {"slot":"right"}, "=", "1"]` | Separa estructura lógica de presentación. Permite renderizar en HTML, KaTeX, SVG, PDF sin cambiar el contenido. | Requiere un renderer para el árbol antes de mostrar el primer ejercicio. Más difícil de escribir/generar a mano. |

**Recomendación:** **A para v1**, explícitamente como deuda técnica
aceptada. B es la dirección correcta a largo plazo, pero construir un
renderer de árboles antes de tener un solo ejercicio funcionando invierte
las prioridades. Migrar de A a B más adelante es un problema de
transformación de datos, no una reescritura del engine — es una razón más
para no bloquearse en esto ahora.

---

## 3. Tipos de interactividad para v1

Del prospecto original, los tres tipos ya definidos son un buen punto de
partida y cubren un rango amplio de disciplinas:

- **Puzzle / slot filling** (drag & drop de fichas a huecos)
- **Sequence ordering** (ordenar pasos de una demostración o algoritmo)
- **Matching** (correspondencia entre dos columnas)

No hace falta agregar más tipos para arrancar. Cualquier primitiva nueva
(`editable`, `selectable`, etc.) se evalúa cuando aparezca un ejercicio
real que las tres actuales no puedan representar — no antes.

---

## 4. Dependencias entre ejercicios/conceptos

| Opción | Descripción | Pros | Contras |
|---|---|---|---|
| **A. Sin dependencias (v1)** | Cada ejercicio es independiente. | Cero complejidad adicional. | No se pueden armar "cursos" con prerrequisitos. |
| **B. Campo `requires` / `unlocks`** | Cada ejercicio declara qué otros ejercicios/conceptos necesita antes. | Habilita cursos estructurados y rutas de aprendizaje. | Necesita un motor de resolución de grafo de dependencias, aunque sea simple. |

**Recomendación:** dejarlo para después de tener contenido real con el que
armar al menos un "curso" de 15-20 ejercicios. Ahí se ve si las
dependencias son necesarias o si el orden simple de una lista alcanza.

---

## 5. Sistema de repetición espaciada

| Opción | Descripción | Pros | Contras |
|---|---|---|---|
| **A. Leitner modificado** (`box_level`, `failures`, `success_streak`) | Sistema de cajas simple, del prospecto original. | Fácil de implementar y entender. Suficiente para la mayoría de los casos de uso. | Menos preciso que algoritmos modernos para predecir el momento óptimo de repaso. |
| **B. FSRS** (`stability`, `difficulty`, `retrievability`) | Estado del arte actual en repetición espaciada (lo usa Anki desde hace un tiempo). | Mucho mejor calendario de repaso a largo plazo. | Requiere entender y calibrar un algoritmo más complejo. Sin datos de uso reales, calibrarlo bien es difícil. |

**Recomendación:** **A para v1.** FSRS es una optimización que solo importa
cuando hay volumen de uso real y datos de repaso que calibrar. Implementarlo
antes de tener usuarios es resolver un problema que todavía no existe.

Un campo `difficulty` (1-5) manual, puesto por el autor del ejercicio, sí
vale la pena agregarlo desde ya — es barato y mejora la priorización del
modo "Refuerzo Activo" sin necesitar todo el aparato de FSRS.

---

## 6. Editor de contenido

Esta es el área con más variantes posibles, ordenadas de menor a mayor
ambición:

| Opción | Descripción | Pros | Contras |
|---|---|---|---|
| **A. Editar el JSON a mano** | No hay editor; se escribe el formato directamente (o se genera con un LLM). | Cero trabajo de UI. Es lo único necesario para validar el formato. | Nadie sin conocimientos técnicos puede crear contenido. |
| **B. Formulario estructurado** | UI tipo formulario (radio buttons para el tipo, campos de texto para pasos, botón "+ Agregar paso") que genera el JSON. | Accesible para cualquier autor. Relativamente barato de construir con React. | Sigue siendo, en esencia, "un editor de JSON con otra cara". |
| **C. Selección directa sobre contenido renderizado** | El autor escribe una expresión (ej. `sin²(x)+cos²(x)=1`) ya renderizada con KaTeX, selecciona una parte y elige "Convertir en hueco"; el editor genera el `slot` automáticamente. | Experiencia de autoría mucho más natural, cercana a "lo que ves es lo que obtenés". Funciona igual para expresiones, demostraciones línea por línea, o código. | Más compleja de implementar: requiere integrar KaTeX/Mathjax con selección de texto y mapeo a estructura de datos. |
| **D. Editor de nodos/pipeline** (tipo Node-RED / Blueprint) | El autor conecta bloques ("Concepto" → "Representación LaTeX" → "Puzzle" / "Flashcard" → "Spaced repetition"). | Máxima expresividad; encaja naturalmente con la idea de "Objetos de Conocimiento" (sección 1, opción B). | Es, en la práctica, construir un IDE. Fuera de alcance para una primera versión por un margen amplio. |

**Recomendación:** **A** para las primeras semanas (mientras se valida el
formato con contenido real, probablemente generado con ayuda de un LLM),
después **B** en cuanto el schema se sienta razonablemente estable. **C**
es una evolución de alto valor y vale la pena tenerla en el radar como
"v2 del editor", pero **D** debería tratarse como una idea de fondo de
cajón: interesante, coherente con la visión de largo plazo, pero no algo
a diseñar todavía.

---

## 7. Multiplicidad de implementaciones y estandarización

El prospecto original planteaba el formato como estándar público desde el
arranque, con versión declarada (`oda-puzzle/2.0`), múltiples
implementaciones (editor VS Code, plugin Obsidian, plugin Jupyter,
compilador desde Matex, etc.) y documentación completa para desarrolladores
externos e IA.

**Evaluación:** esto es correcto como *visión de largo plazo* pero
prematuro como *plan de trabajo*, dado que el proyecto está en cero. Ningún
estándar exitoso (HTML, Markdown, LaTeX) nació versionado y documentado
para terceros antes de tener una implementación de referencia probada por
alguien. El riesgo concreto de adelantar esto es diseñar un schema
"para todos los casos futuros" que en la práctica nadie usa porque no hay
contenido real todavía.

**Recomendación:**
- No declarar versión pública (`1.0`, `2.0`) todavía. Dejar el schema
  evolucionar libremente como `0.x` interno.
- Escribir contenido real (15-20 ejercicios, en más de un dominio: por
  ejemplo trigonometría + un algoritmo de programación) antes de congelar
  nada.
- Recién ahí documentar y declarar una v1.0 estable — y ahí sí tiene
  sentido invertir en documentación "para modelos de IA" como autores,
  que es una de las ideas más fuertes de todo el proyecto y merece
  hacerse bien cuando llegue el momento.

---

## 8. Stack técnico

Definido: **Vite + TypeScript**, posiblemente **React**.

Notas sobre esta decisión (no hay alternativas reales a evaluar acá, es
razonable y estándar):

- Vite + TS da un ciclo de desarrollo rápido y tipado del schema del
  formato (se puede definir el schema como tipos TS y derivar validación
  con `zod` o similar, lo cual ayuda mucho a mantener el formato honesto
  mientras evoluciona).
- React tiene sentido en cuanto el editor (sección 6, opciones B/C) entre
  en juego, por el manejo de estado de formularios e interacción. Para el
  *engine* de ejecución de ejercicios (el que corre `puzzle_drag`,
  `sequence_order`, etc.), vale la pena evaluar si conviene que sea
  independiente de React — mantenerlo en JS/TS "vainilla" o con un
  framework más liviano ayuda a la meta de la sección 0 (que el formato y
  su ejecución no dependan de una herramienta específica).

---

## 9. Orden de trabajo recomendado

1. Definir el schema v0 (sección 1-A, 2-A, 3) como tipos TypeScript.
2. Escribir a mano (o generar con un LLM) 15-20 ejercicios reales en al
   menos dos dominios distintos.
3. Construir el engine mínimo en Vite/TS que ejecute esos tres tipos de
   ejercicio, sin editor todavía.
4. Agregar Leitner simple (sección 5-A) + `difficulty` manual.
5. Recién ahí: evaluar si hace falta el formulario de autoría (sección
   6-B), si el schema necesita moverse hacia Objetos de Conocimiento
   (sección 1-B), y si conviene declarar una v1.0 pública del formato.

Todo lo demás (FSRS, primitivas componibles, editor de nodos, integración
con Matex, múltiples implementaciones externas) queda documentado en este
archivo como dirección futura, no como trabajo pendiente inmediato.
