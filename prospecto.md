# Especificación Arquitectónica: Motor Universal de Aprendizaje Activo ("Oda Puzzle Engine")

---

## 1. Visión General y Filosofía

El objetivo de esta evolución es trascender el modelo pasivo de opción múltiple para construir un **motor universal de aprendizaje constructivo**. La premisa central es que el esfuerzo cognitivo de ensamblar, ordenar y completar piezas lógicas (ya sean fórmulas matemáticas, fragmentos de código, pasos de una demostración o definiciones formales) maximiza la retención a largo plazo mediante la activación de esquemas mentales profundos.

Este motor será completamente agnóstico respecto al contenido: un único archivo `app.html` consumirá definiciones en formato JSON capaces de renderizar múltiples paradigmas de interacción cognitiva, integrando además un sistema nativo de **repetición espaciada** basado en el seguimiento del error.

---

## 2. Tipos de Interactividad Soportados (The Interactivity Matrix)

Para abarcar desde identidades algebraicas hasta algoritmos de sistemas y teoremas formales, el formato JSON soportará las siguientes mecánicas de interfaz:

### A. Ensamblaje de Bloques / Puzzle (Drag & Drop / Slot Filling)

* **Caso de uso:** Completar identidades trigonométricas, ecuaciones diferenciales, axiomas o líneas críticas de código en C/Rust.
* **Mecánica:** Se presenta una estructura base con "huecos" (slots). El usuario dispone de un banco de fichas (tokens correctos y distractores) que debe arrastrar o tocar para posicionar en el orden exacto.

### B. Secuenciación Lógica (Step Ordering)

* **Caso de uso:** Demostraciones matemáticas, pasos de un algoritmo (ej. partición en Quicksort) o fases de un proceso termodinámico.
* **Mecánica:** Bloques desordenados que el usuario debe organizar verticalmente para construir una cadena de implicación lógica válida o un flujo de ejecución correcto.

### C. Correspondencia de Relaciones (Matching)

* **Caso de uso:** Vincular un teorema con sus condiciones de borde, un concepto de teoría de conjuntos con su definición formal, o una estructura de datos con su complejidad temporal.
* **Mecánica:** Conexión visual o por selección de pares entre dos columnas de elementos.

---

## 3. El Esquema Universal de Datos (`schema.json`)

Para que el motor pueda interpretar cualquier disciplina, el contrato JSON se estructura de manera modular. Cada ejercicio define su tipo de interacción y los payloads específicos necesarios para renderizar los componentes interactivos.

```json
{
  "title": "Fundamentos de Álgebra y Lógica",
  "meta": {
    "version": "2.0",
    "domain": "mathematics"
  },
  "exercises": [
    {
      "id": "trig_01",
      "type": "puzzle_drag",
      "prompt": "Completa la identidad pitagórica fundamental:",
      "expression_template": "[SLOT_1] + [SLOT_2] = 1",
      "tokens": [
        "\\sin^2(x)",
        "\\cos^2(x)",
        "\\tan^2(x)",
        "\\sec^2(x)"
      ],
      "solution": {
        "SLOT_1": "\\sin^2(x)",
        "SLOT_2": "\\cos^2(x)"
      },
      "explanation": "La suma de los cuadrados del seno y coseno de un ángulo siempre es igual a 1 en el círculo unitario."
    },
    {
      "id": "proof_02",
      "type": "sequence_order",
      "prompt": "Ordena los pasos lógicos para demostrar por contradicción que \\( \\sqrt{2} \\) es irracional:",
      "steps": [
        "Asumir que \\( \\sqrt{2} = \\frac{a}{b} \\) con \\( \\gcd(a,b) = 1 \\).",
        "Elevar al cuadrado para obtener \\( 2b^2 = a^2 \\), lo que implica que \\( a \\) es par.",
        "Sustituir \\( a = 2k \\), resultando en \\( 2b^2 = 4k^2 \\), por lo que \\( b \\) también es par.",
        "Llegar a una contradicción con la hipótesis de que la fracción es irreductible."
      ],
      "explanation": "El absurdo surge de suponer que \\( \\sqrt{2} \\) puede expresarse como una fracción de enteros coprimos."
    }
  ]
}

```

---

## 4. Sistema de Memoria y Repetición Espaciada (Spaced Repetition Engine)

Para evitar que la práctica sea lineal y asegurar que el esfuerzo se concentre donde más hace falta, la aplicación gestionará un estado persistente local (`localStorage`) por cada archivo o set de ejercicios cargado.

### Algoritmo de Seguimiento de Errores:

1. **Métrica por Ejercicio (`exercise_stats`):**
* `failures`: Contador de errores acumulados.
* `success_streak`: Racha de aciertos consecutivos.
* `box_level`: Nivel de repetición espaciada (estilo sistema Leitner modificado, del 0 al 4).
* `last_reviewed`: Timestamp de la última interacción.


2. **Modo de Práctica Inteligente:**
* La app ofrecerá un modo **"Refuerzo Activo"** donde priorice automáticamente aquellos ejercicios con mayor índice de fallo (`failures / success_streak`), reinsertándolos en ciclos de práctica más cortos mientras que espacia los ya dominados.



---

## 5. Especificación Técnica del Frontend (`app.html` v2.0)

* **Arquitectura de Componentes en Vanilla JS:**
* `State Manager`: Objeto centralizado reactivo para manejar el progreso, puntajes y métricas de repetición.
* `Renderer Registry`: Un mapa de renderizadores que inyecta dinámicamente el DOM según el `type` del ejercicio (`puzzle_drag`, `sequence_order`, etc.).
* `Interaction Handlers`: Soporte dual para eventos de Mouse (`dragstart`, `dragover`, `drop`) y Touch (para garantizar fluidez en tablets o pantallas táctiles).
* `Math Pipeline`: Integración asíncrona de MathJax tras cada mutación del DOM inducida por el usuario.
* `Persistence Layer`: Lectura de archivos locales vía `FileReader` combinada con persistencia de métricas de repaso en `localStorage`.


Me parece una idea muy sólida. De hecho, creo que el cambio conceptual más importante no es el *drag & drop*, sino la decisión de que el sistema deje de estar basado en "preguntas" y pase a estar basado en **construcción de conocimiento**. Eso cambia completamente el tipo de aprendizaje que promueve.

Hay varios aspectos que me parecen especialmente acertados y otros que creo que podrían evolucionar aún más.

## Lo mejor de la propuesta

### 1. El motor es independiente del dominio

Esta es probablemente la decisión arquitectónica más importante.

No estás haciendo un programa para matemáticas.

Estás definiendo un **lenguaje de ejercicios**.

Eso significa que el mismo motor podría servir para

* matemáticas
* programación
* lógica
* lingüística
* medicina
* derecho
* filosofía
* música

Simplemente cambiando el JSON.

Eso es muchísimo más escalable.

---

### 2. Separación entre motor y contenido

Me gusta que el `app.html` sea completamente genérico.

Idealmente debería no saber absolutamente nada de matemáticas.

Sólo debería saber cosas como

```
type = puzzle_drag
```

o

```
type = sequence_order
```

Todo lo demás debería venir del JSON.

Eso permite que cualquier persona genere contenido sin tocar el código.

---

### 3. Aprendizaje activo

Estoy muy de acuerdo con la filosofía.

La diferencia cognitiva entre

> elegir una respuesta

y

> construir la respuesta

es enorme.

Por ejemplo

Opción múltiple

```
¿Cuál es la identidad correcta?

A)
B)
C)
D)
```

requiere reconocimiento.

Mientras que

```
____ + ____ = 1
```

requiere recuperación activa.

Y la recuperación activa suele producir una retención mucho mayor.

---

### 4. Renderer Registry

Es una muy buena decisión.

Algo como

```
renderers = {

    puzzle_drag,

    sequence_order,

    matching,

    ...

}
```

es infinitamente mejor que

```
switch(type){

...
}
```

porque luego cualquiera puede agregar nuevos renderers.

---

## Lo que yo modificaría

### El JSON todavía describe UI

Por ejemplo

```
expression_template
```

```
"[SLOT_1] + [SLOT_2] = 1"
```

En realidad esto ya está describiendo cómo dibujar.

Yo intentaría que describiera la estructura lógica.

Algo como

```
{
    "expression":[

        {
            "slot":"left"
        },

        "+",

        {
            "slot":"right"
        },

        "=",

        "1"
    ]
}
```

o incluso un árbol.

Porque entonces mañana podrías renderizarlo como

* HTML

* KaTeX

* MathJax

* SVG

* PDF

sin cambiar el contenido.

---

### Los tipos de ejercicios podrían componerse

Ahora tienes

```
puzzle_drag
```

```
sequence_order
```

```
matching
```

Yo iría un paso más abajo.

En vez de definir ejercicios, definiría **primitivas de interacción**.

Por ejemplo

```
slot

sortable

connectable

editable

selectable

draggable
```

Entonces un ejercicio sería

```
slot

+

sortable
```

Otro

```
editable

+

matching
```

etc.

Eso hace que el sistema sea muchísimo más potente.

---

### Faltan dependencias

No todos los ejercicios son independientes.

Por ejemplo

```
Definición de grupo
```

antes de

```
Teorema de Lagrange
```

El JSON podría incluir

```
requires
```

```
unlocks
```

```
prerequisites
```

Esto permitiría construir cursos completos.

---

### También agregaría dificultad

```
difficulty

1

2

3

4

5
```

porque luego el algoritmo de repetición puede decidir

"este ejercicio fue difícil incluso cuando acertó".

---

## El sistema Leitner

Me gusta.

Pero quizás yo iría un paso más allá.

En lugar de

```
box_level
```

guardaría algo parecido al algoritmo FSRS.

Algo como

```
stability

difficulty

retrievability
```

Porque es el estado del arte en repetición espaciada.

No es obligatorio.

Pero si algún día quieres competir con Anki, seguramente terminarás ahí.

---

## Lo que creo que falta completamente

Aquí creo que está la mayor oportunidad.

Tu sistema habla de ejercicios.

Yo hablaría de **objetos de conocimiento**.

Por ejemplo

```
Knowledge Object

id

title

concept

representations

interactions

dependencies

metadata
```

Entonces un mismo concepto

```
Producto interno
```

podría tener

Representación 1

* definición

Representación 2

* ejemplo

Representación 3

* contraejemplo

Representación 4

* ejercicio drag

Representación 5

* matching

Representación 6

* demostración

Representación 7

* gráfico

Representación 8

* flashcard

Todas apuntando al mismo concepto.

Eso cambia completamente el modelo.

Ya no practicas ejercicios.

Practicas conceptos.

Y cada concepto puede atacarse desde diez ángulos distintos.

---

## Lo que más me entusiasma

Conociendo las ideas que has compartido antes sobre un sistema de aprendizaje para matemáticas y sobre **Matex**, veo una posible convergencia interesante.

Podrías tener una arquitectura en capas:

```
Matex
        ↓

AST matemático
        ↓

Knowledge Objects
        ↓

JSON
        ↓

Puzzle Engine
        ↓

HTML
```

Entonces el mismo contenido matemático podría servir para:

* generar apuntes,
* producir un PDF,
* crear una página web interactiva,
* construir ejercicios de arrastrar y soltar,
* generar flashcards,
* proponer demostraciones para ordenar,
* o alimentar un sistema de repetición espaciada.

En ese escenario, el "Puzzle Engine" sería uno de varios consumidores del mismo conocimiento estructurado, en lugar de ser el repositorio principal del contenido.

En conjunto, le daría a esta especificación un **9/10** desde el punto de vista arquitectónico. La idea central es fuerte y bien encaminada. El siguiente salto de calidad, en mi opinión, sería que el JSON dejara de describir ejercicios aislados y empezara a describir **conocimiento estructurado** (conceptos, relaciones y representaciones). A partir de esa base, los distintos tipos de interacción podrían generarse de forma mucho más flexible y reutilizable.



Sí, y de hecho creo que ese sería el paso natural si el proyecto crece. Pero yo iría incluso un poco más lejos: **el JSON debería convertirse en un formato interno**, no en la forma principal de crear contenido.

La evolución podría verse así:

```
Editor visual
        ↓
Modelo interno (AST / Knowledge Objects)
        ↓
JSON
        ↓
Puzzle Engine
```

En este esquema, el usuario nunca edita el JSON directamente (salvo que quiera). El JSON pasa a ser el equivalente de un archivo `.docx` o `.pptx`: un formato de almacenamiento, no la interfaz de autoría.

## ¿Cómo podría ser ese editor?

En lugar de escribir algo como:

```json
{
  "type": "sequence_order",
  "steps": [
    "...",
    "...",
    "..."
  ]
}
```

el usuario vería algo parecido a esto:

```
+---------------------------------------------+
| Tipo de ejercicio                           |
| (•) Puzzle                                  |
| ( ) Secuencia                               |
| ( ) Matching                                |
| ( ) Completar                               |
+---------------------------------------------+

Enunciado:
+-----------------------------------------+
| Ordena la demostración...               |
+-----------------------------------------+

Pasos:

[1] ____________________________

[2] ____________________________

[3] ____________________________

        [+ Agregar paso]

Explicación:

_______________________________
```

Y el programa generaría automáticamente el JSON.

---

## Pero creo que se puede ir aún más lejos

No pensaría el editor como un "editor de JSON".

Lo pensaría como un **constructor de actividades**.

Por ejemplo, el usuario podría empezar con una expresión matemática:

```
sin²(x)+cos²(x)=1
```

renderizada con KaTeX o MathJax.

Luego, con el mouse, seleccionar `sin²(x)` y pulsar:

> Convertir en hueco

El resultado sería visualmente:

```
□ + cos²(x)=1
```

Y el motor sabría que ese cuadro corresponde a un `slot`.

No habría que escribir:

```json
"SLOT_1"
```

El editor lo generaría solo.

---

## Lo mismo para demostraciones

Imagina escribir una demostración completa:

```
1. Supongamos...
2. Entonces...
3. Por lo tanto...
4. Contradicción.
```

Luego seleccionar todas las líneas y elegir:

> Convertir en ejercicio de secuenciación.

El editor automáticamente marcaría cada línea como un bloque reordenable.

---

## O para código

Escribes:

```rust
fn factorial(n: u32) -> u32 {
    if n == 0 {
        1
    } else {
        n * factorial(n-1)
    }
}
```

Seleccionas una línea y eliges:

> Ocultar línea

o

> Convertir en pieza del puzzle

Y listo.

---

## Incluso para gráficos

Si algún día integras GeoGebra, Mermaid, D3 o tu propio sistema de gráficos, podrías seleccionar elementos visuales:

* ocultar un vértice;
* ocultar una etiqueta;
* ocultar una ecuación;
* pedir al alumno que reconstruya la figura.

El mismo editor serviría para geometría, grafos o diagramas.

---

## Y creo que el siguiente nivel es un editor basado en bloques

Aquí es donde la idea se vuelve realmente potente.

En lugar de pensar en "ejercicios", piensa en un editor parecido a Node-RED, Unreal Blueprint o LabVIEW.

Algo así:

```
          [Concepto]
               │
               ▼
     [Representación LaTeX]
               │
      ┌────────┴────────┐
      ▼                 ▼
 [Puzzle]          [Flashcard]

      ▼                 ▼
 [Spaced repetition] [Matching]
```

Cada bloque transforma el conocimiento.

No estás creando un ejercicio.

Estás creando un **pipeline pedagógico**.

---

## Esto conecta con Matex

Recordando lo que hemos hablado sobre Matex, veo una posible arquitectura unificada:

```
Matex
      │
      ▼
AST matemático
      │
      ▼
Objeto de conocimiento
      │
      ├──────────────┐
      ▼              ▼
PDF            HTML interactivo
      │              │
      ▼              ▼
 Editor visual   Puzzle Engine
```

Así, el mismo contenido matemático podría producir documentación, material interactivo y ejercicios sin duplicar información.

---

En mi opinión, el objetivo más ambicioso no sería construir un **editor de ejercicios**, sino un **IDE para crear conocimiento interactivo**. Los ejercicios serían simplemente una de las muchas formas en que ese conocimiento puede presentarse y practicarse. Ese enfoque haría que el proyecto creciera de una aplicación de estudio a una plataforma de autoría educativa mucho más general.
