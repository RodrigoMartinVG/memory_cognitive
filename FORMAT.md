# Formato Oda Puzzle — referencia (v0.1, interno)

> Formato **declarativo** para actividades de aprendizaje activo. Un *deck* es
> un archivo JSON con ejercicios. El formato es el producto: engine y editor son
> consumidores. Versión `0.1` interna (aún sin garantía de compatibilidad).
>
> En la app: **+ Añadir material** permite cargar un `.json` o pegar el JSON, y
> trae un *prompt para IA* listo para copiar.

## Estructura del deck

```json
{
  "schema": "oda-puzzle/0.1",
  "id": "algebra-lineal-1",          // opcional; identidad estable (clave de progreso)
  "title": "Álgebra lineal — Unidad 1",
  "path": ["Matemáticas", "Álgebra lineal"],  // categoría base (opcional)
  "meta": { "domain": "mathematics", "description": "..." },  // opcional
  "exercises": [ /* ... */ ]
}
```

Cada ejercicio comparte estos campos:

| Campo | Obligatorio | Descripción |
|---|---|---|
| `id` | sí | Único dentro del deck. |
| `type` | sí | Uno de los 6 tipos de abajo. |
| `prompt` | sí | Consigna (o contexto común en `multi_part`). |
| `path` | no | Sub-categoría **relativa** al `path` del deck. |
| `difficulty` | no | 1–5 (mejora la priorización de "Refuerzo activo"). |
| `explanation` | no | Se muestra tras responder. |
| `hint` | no | Pista opcional, revelable por el alumno antes de responder. |
| `conceptId` | no | Gancho para agrupar por concepto (futuro). |
| `requires` | no | Ids de ejercicios del mismo deck que hay que acertar antes (rutas de aprendizaje). |
| `figure` | no | Gráfica (plot) que acompaña al ejercicio (ver abajo). |
| `theoryRefs` | no | Ids de notas teóricas del deck (`deck.theory[].id`) que se abren en un popup. |

### `theory` (a nivel de deck) — apartado teórico referenciable

El deck puede incluir notas teóricas amplias que los ejercicios referencian con
`theoryRefs`; un botón "📖 Teoría" las abre en un popup grande.

```json
"theory": [
  {
    "id": "t_elipse",
    "title": "La elipse",
    "body": [
      { "kind": "heading", "text": "Definición" },
      { "kind": "text", "content": "Suma de distancias a los focos constante ($2a$)." },
      { "kind": "math", "content": "\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1" },
      { "kind": "figure", "figure": { "kind": "plot", "xRange": [-5,5], "yRange": [-4,4], "series": [ ... ] } }
    ]
  }
]
```

Bloques de `body`: `heading` (título), `text` (prosa con `$...$`/`$$...$$`),
`math` (fórmula en bloque) y `figure` (gráfica). Una nota puede llevar `path`
(sub-categoría relativa) para navegarla: en la app, un botón "📖 Teoría" en cada
categoría abre las notas de esa rama (las generales de la materia y las de la
subcategoría en la que se está).

### `figure` — gráfica declarativa (datos, no fórmulas)

Se puede adjuntar a **cualquier** ejercicio para reforzarlo con una gráfica
(funciones, cónicas, análisis). Se describe con datos en coordenadas del plano:

```json
{
  "kind": "plot",
  "xRange": [-5, 5], "yRange": [-5, 5],
  "series": [ { "points": [[-2,0],[0,1],[2,0]], "color": "blue", "dashed": false, "closed": false } ],
  "lines":  [ { "from": [-5,0], "to": [5,0], "dashed": true } ],
  "markers":[ { "x": 0, "y": 1, "label": "F", "open": false } ],
  "labels": [ { "x": 1, "y": 2, "text": "P" } ],
  "grid": true
}
```

`series` (polilíneas; `closed` para elipses/círculos), `lines` (segmentos:
asíntotas, ejes, directriz), `markers` (focos, vértices, extremos; `open`=hueco),
`labels` (texto). Escala uniforme (los círculos se ven redondos). Un `hotspot`
puede usar el `figure` como fondo (con `targets` en coordenadas fraccionarias
0–1 sobre la gráfica).

Una serie puede darse por **fórmula** en vez de puntos: `{ "fn": "x^2/4" }` (se
muestrea automáticamente sobre `xRange`, o sobre `domain` si se indica; `samples`
controla el nº de muestras). La fórmula usa `x`, operadores `+ - * / ^`,
paréntesis, funciones (`sin cos tan asin acos atan sinh cosh tanh sqrt cbrt exp
ln log abs sign floor ceil round`) y constantes (`pi e tau`). La multiplicación
debe ser explícita (`2*x`, no `2x`). Se evalúa de forma segura (sin `eval`).

## Convención de texto y matemáticas

Cualquier cadena es *texto enriquecido*: el LaTeX inline va entre `$...$`, el
LaTeX en bloque (centrado, en su línea) entre `$$...$$`, y `**negrita**` para
resaltar.

```
"La identidad pitagórica es $\\sin^2(x) + \\cos^2(x) = 1$."
"Elevando al cuadrado: $$a^2 = 2b^2$$"
```

En `puzzle_drag`, los huecos `[[id]]` **no** pueden ir dentro de `$...$` (romperían
el emparejamiento y KaTeX no renderizaría). Cierra el `$` antes del hueco y ábrelo
después: `"[[a]] $+$ [[b]] $= 1$"`.

## Tipos de ejercicio

### 1. `puzzle_drag` — rellenar huecos
```json
{
  "type": "puzzle_drag",
  "template": "[[a]] $+$ [[b]] $= 1$",
  "tokens": ["$\\sin^2(x)$", "$\\cos^2(x)$", "$\\tan^2(x)$"],
  "solution": { "a": "$\\sin^2(x)$", "b": "$\\cos^2(x)$" },
  "commutativeGroups": [["a", "b"]]
}
```
`tokens` es el banco (soluciones + distractores). `commutativeGroups` (opcional):
slots cuyas soluciones son intercambiables.

### 2. `sequence_order` — ordenar pasos
```json
{
  "type": "sequence_order",
  "steps": [ { "id": "s1", "content": "..." }, { "id": "s2", "content": "..." } ],
  "interchangeableGroups": [["s2", "s3"]]
}
```
El orden correcto es el del array. `interchangeableGroups` (opcional): pasos cuyo
orden relativo es libre (varias soluciones válidas).

### 3. `matching` — emparejar
```json
{
  "type": "matching",
  "pairs": [ { "id": "p1", "left": "...", "right": "..." }, { "id": "p2", "left": "...", "right": "..." } ]
}
```

### 4. `multiple_choice` — opción múltiple
```json
{
  "type": "multiple_choice",
  "options": [ { "id": "a", "content": "..." }, { "id": "b", "content": "..." } ],
  "correctOptionIds": ["a"]
}
```
Varias correctas ⇒ selección múltiple (exige el conjunto exacto).

### 5. `labeling` — etiquetar
```json
{
  "type": "labeling",
  "labels": [ { "id": "n", "content": "Sustantivo" }, { "id": "v", "content": "Verbo" } ],
  "items": [ { "id": "w1", "content": "gato", "labelId": "n" }, { "id": "w2", "content": "corre", "labelId": "v" } ]
}
```
Cada elemento recibe una etiqueta del conjunto. Varios pueden compartir etiqueta.

### 6. `text_input` — respuesta escrita
```json
{
  "type": "text_input",
  "answers": ["abeliano", "grupo abeliano"],
  "caseSensitive": false
}
```
Se acepta si coincide con alguna variante (normaliza espacios y, por defecto,
mayúsculas). Para el texto escrito no uses `$...$` (se compara literalmente).

### 7. `numeric` — respuesta numérica
```json
{
  "type": "numeric",
  "answer": 6,
  "tolerance": 0.01,
  "unit": "cm"
}
```
`tolerance` (absoluta, exacta por defecto) y `unit` son opcionales.

### 8. `hotspot` — etiquetar sobre un diagrama
```json
{
  "type": "hotspot",
  "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 160'>…</svg>",
  "labels": [ { "id": "hip", "content": "Hipotenusa" }, { "id": "cat", "content": "Cateto" } ],
  "targets": [ { "id": "t1", "x": 0.5, "y": 0.5, "labelId": "hip" } ]
}
```
El fondo es un SVG inline (usa comillas simples dentro y un color de trazo
explícito, p. ej. `#888`; se renderiza aislado y no ejecuta scripts). `x`,`y`
son fracciones 0–1 del ancho/alto. Varios puntos pueden compartir etiqueta.

### 9. `derivation` — demostración / resolución a dos columnas
```json
{
  "type": "derivation",
  "goal": "$x = 4$",
  "justifications": [
    { "id": "resta", "content": "Resto 3 a ambos lados" },
    { "id": "divide", "content": "Divido por 2" }
  ],
  "rows": [
    { "id": "r1", "statement": "$2x = 8$", "justificationId": "resta" },
    { "id": "r2", "statement": "$x = 4$", "justificationId": "divide" }
  ]
}
```
Cada fila muestra su `statement` y el alumno elige su `justification` del banco.
Para demostrar (por qué vale cada paso) y para resolver ecuaciones paso a paso.
Las justificaciones pueden repetirse entre filas. `goal` es opcional.

### 10. `cloze` — demostración en prosa con huecos
```json
{
  "type": "cloze",
  "blocks": [
    { "kind": "text", "content": "Supongamos $\\sqrt{2} = a/b$ con [[c]]." },
    { "kind": "math", "content": "a^2 = 2b^2" },
    { "kind": "note", "content": "Contradice la irreducibilidad." }
  ],
  "tokens": ["$\\gcd(a,b)=1$", "no son coprimos", "$a>b$"],
  "solution": { "c": "$\\gcd(a,b)=1$" }
}
```
Pasaje rico (prosa + matemáticas inline/bloque + notas) con huecos. Bloques:
`text` (prosa con huecos `[[id]]` y `$...$`), `math` (fórmula en bloque, LaTeX
crudo) y `note` (aside). Misma mecánica de huecos que `puzzle_drag`
(`tokens`, `solution`, `commutativeGroups`; los huecos no van dentro de `$...$`).

### 11. `formula` — reconstruir una fórmula (huecos dentro de la expresión)
```json
{
  "type": "formula",
  "latex": "\\int_a^b f'(x)\\,dx = [[fb]] - [[fa]]",
  "tokens": ["$f(b)$", "$f(a)$", "$F(b)$", "$f'(a)$"],
  "solution": { "fb": "$f(b)$", "fa": "$f(a)$" },
  "commutativeGroups": [["fb", "fa"]]
}
```
`latex` es **una única expresión LaTeX cruda (sin `$`)** con huecos `[[id]]` que
**pueden ir dentro de la matemática** (numerador de una fracción, límite de una
integral, un exponente…). Se renderiza como una sola pieza 2D y las casillas se
incrustan en su sitio. `tokens`/`solution` son fragmentos rich-text (envuelve la
matemática en `$...$`, como en `puzzle_drag`). Misma corrección de huecos
(`commutativeGroups` incluido). Sirve para reconstruir **desde cero** (casi todo
huecos + distractores) o **desde una construcción incompleta**.

### 12. `math_input` — escribir una fórmula (LaTeX o ASCII, con vista previa)
```json
{
  "type": "math_input",
  "answers": ["x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}"],
  "expectedForm": "x = \\square",
  "symbols": ["frac", "sqrt", "pm", "pow"],
  "placeholder": "\\dfrac{a}{b}"
}
```
El alumno **escribe** la fórmula y la ve renderizada en vivo (KaTeX), en tres modos
(toggle): **LaTeX** (`\sqrt{x}`), **ASCII** (`sqrt(x)`, la forma habitual en
matemática evaluada; se convierte con `asciimath2tex`) o **Visual** (editor MathLive
WYSIWYG, cargado en diferido). Se acepta si
coincide con alguna de las `answers` tras **normalizar la escritura** (espacios,
`\dfrac`/`\frac`, `\left`/`\right`, `\cdot`/`\times` ≡ yuxtaposición, llaves
redundantes en super/subíndices). `answers` son siempre **LaTeX**; `answers[0]` es
la forma canónica (se muestra al fallar). `expectedForm` (opcional, LaTeX con
`\square`) orienta sobre la forma esperada. `symbols` (opcional) son ids de la
paleta (p. ej. `sqrt`, `frac`, `pm`, `pow`, `int`, `sum`, `pi`…) para la fila
compacta de la barra de ayuda; si se omite, salen los principales (y el resto
siempre está en "Más símbolos"). No es equivalencia matemática: declara variantes
en `answers` si hay varias formas válidas.

### 13. `syntax_tree` — análisis sintáctico (etiquetar constituyentes)
```json
{
  "type": "syntax_tree",
  "tokens": ["El", "gato", "duerme"],
  "labels": [ { "id": "SN", "content": "SN" }, { "id": "SV", "content": "SV" },
              { "id": "Det", "content": "Det" }, { "id": "N", "content": "N" }, { "id": "V", "content": "V" } ],
  "constituents": [
    { "id": "sn", "from": 0, "to": 1, "labelId": "SN" },
    { "id": "sv", "from": 2, "to": 2, "labelId": "SV" },
    { "id": "det", "from": 0, "to": 0, "labelId": "Det" },
    { "id": "n", "from": 1, "to": 1, "labelId": "N" }
  ]
}
```
La oración es `tokens` (palabras). Cada `constituent` es un **corchete** sobre un
rango de tokens `[from, to]` (índices inclusivos, base 0) con su `labelId` correcto.
Opcionales por constituyente: **`side`** (`"above"` = corchete de función arriba,
por defecto; `"below"` = subrayado abajo, para las funciones internas al estilo
escolar) y **`color`** (nombre Mantine `grape`/`teal`/… o hex; si se omite, se
asigna uno). Se anidan por contención dentro de cada lado (se dibujan apilados). El
alumno **etiqueta** cada corchete eligiendo del banco `labels`, como en
`labeling`/`hotspot`. Dos spans deben ser disjuntos o uno contener al otro (sin
solapes parciales). Para `SV → V` sobre una sola palabra, declara el exterior antes.

**`mode`** (opcional): `"label"` (por defecto) = el alumno etiqueta los corchetes
dados; `"build"` = el alumno **define el rango** de cada estructura (toca la primera
y la última palabra) y la etiqueta, reconstruyendo el árbol. En `build`, `constituents`
es el objetivo y se corrige por el conjunto de `(from, to, labelId)` (los `side`/`color`
se ignoran; los corchetes se dibujan apilados arriba, autocoloreados).

### 14. `graph_point` — gráfica interactiva (arrastrar puntos)
```json
{
  "type": "graph_point",
  "figure": { "kind": "plot", "xRange": [-5, 5], "yRange": [-4, 4], "series": [ /* … */ ] },
  "points": [
    { "id": "f1", "label": "F", "target": [2.65, 0], "tolerance": 0.45, "start": [1, 3] },
    { "id": "f2", "label": "F'", "target": [-2.65, 0], "tolerance": 0.45, "start": [-1, -3] }
  ]
}
```
El `figure` (obligatorio) es el plano de coordenadas de fondo; el alumno
**arrastra** cada punto hasta su sitio. Se corrige por posición: correcto si
**todos** los puntos caen dentro de su `tolerance` (en unidades de datos, por
defecto `0.5`) respecto de su `target` `[x, y]`. `start` es la posición inicial
(por defecto el origen). Ideal para colocar el foco/vértice, los focos de una
elipse, un punto sobre una curva, construir el punto medio, etc.

### 15. `multi_part` — problema compuesto
```json
{
  "type": "multi_part",
  "prompt": "Contexto común del problema:",
  "parts": [ /* ejercicios hoja de los tipos 1–14 */ ]
}
```
Se corrige como una unidad: correcto si **todas** las partes lo son. No se anida.

## Integridad (validado por el schema)

- Ids únicos (ejercicios, pasos, opciones, pares, etiquetas, partes).
- `solution` cubre exactamente los slots de `template`; sus valores están en `tokens`.
- `correctOptionIds` / `labelId` referencian elementos existentes.
- Grupos (conmutativos/intercambiables) referencian ids reales.
- Ningún hueco `[[...]]` dentro de `$...$`.
- `graph_point` exige un `figure` de fondo e ids de punto únicos.
- `formula` exige ≥1 hueco; su `solution` cubre los huecos y sale de `tokens`
  (como `puzzle_drag`, pero los huecos sí viven dentro de la fórmula).

Un deck inválido se rechaza con errores legibles (ruta + mensaje) al cargarlo.
