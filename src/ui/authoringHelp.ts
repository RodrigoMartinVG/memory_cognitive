/**
 * Prompt listo para pedirle a una IA que genere un deck válido del formato Oda
 * Puzzle. Se muestra en el modal de carga para copiar. Es el resumen operativo
 * del formato; la referencia completa vive en `FORMAT.md`.
 */
export const AUTHORING_PROMPT = `Genera un deck de ejercicios en JSON siguiendo el formato "Oda Puzzle 0.1".
Responde SOLO con el JSON, sin explicaciones ni bloques de código.

Estructura del deck:
{
  "schema": "oda-puzzle/0.1",
  "id": "<identificador-estable-unico>",        // opcional pero recomendado
  "title": "<título>",
  "path": ["<Materia>", "<Unidad>"],            // categoría base (opcional)
  "exercises": [ ... ]
}

Cada ejercicio tiene: "id" (único), "type", "prompt", y opcionalmente
"path" (sub-categoría relativa), "difficulty" (1-5), "explanation",
"hint" (pista revelable antes de responder), "requires" (ids de ejercicios
del mismo deck que hay que acertar antes; crea rutas de aprendizaje),
"figure" (gráfica que acompaña al ejercicio), y "theoryRefs" (ids de notas
teóricas del deck que se abren en un popup).

El deck puede incluir "theory": una lista de notas teóricas referenciables:
  "theory": [ { "id": "t_x", "title": "...", "body": [
    { "kind": "heading", "text": "..." },
    { "kind": "text", "content": "prosa con $...$" },
    { "kind": "math", "content": "formula en bloque (LaTeX crudo)" },
    { "kind": "figure", "figure": { ...plot... } }
  ] } ]

Gráfica ("figure"), adjuntable a cualquier ejercicio (datos, no fórmulas):
  "figure": {
    "kind": "plot",
    "xRange": [-5,5], "yRange": [-5,5],
    "series": [ { "points": [[x,y],...], "color": "blue", "closed": false } ],
    // o por fórmula: { "fn": "x^2/4", "domain": [-4,4] }  (usa x, + - * / ^, sin/cos/sqrt/exp/ln…, pi/e; mult. explícita)
    "lines":  [ { "from": [x,y], "to": [x,y], "dashed": true } ],  // asíntotas/ejes
    "markers":[ { "x": 0, "y": 1, "label": "F" } ],                 // focos/vértices/extremos
    "labels": [ { "x": 1, "y": 2, "text": "P" } ]
  }
Precalcula los puntos de las curvas. Escala uniforme (círculos redondos).

Convención de texto: en cualquier cadena, el LaTeX inline va entre $...$ y el
LaTeX en bloque (centrado) entre $$...$$. Ej.: "Como $a^2$ es par: $$a^2=2b^2$$".
NO pongas huecos [[...]] dentro de $...$ (cierra el $ antes del hueco).

Tipos disponibles:

1) "puzzle_drag" — rellenar huecos.
   "template": "[[a]] $+$ [[b]] $= 1$",         // huecos [[id]] FUERA de $...$
   "tokens": ["$\\\\sin^2(x)$","$\\\\cos^2(x)$","$\\\\tan^2(x)$"],  // banco (con distractores)
   "solution": { "a": "$\\\\sin^2(x)$", "b": "$\\\\cos^2(x)$" },
   "commutativeGroups": [["a","b"]]             // opcional: slots intercambiables

2) "sequence_order" — ordenar pasos.
   "steps": [ { "id":"s1","content":"..." }, { "id":"s2","content":"..." } ],
   "interchangeableGroups": [["s2","s3"]]        // opcional: pasos de orden libre

3) "matching" — emparejar dos columnas.
   "pairs": [ { "id":"p1","left":"...","right":"..." }, ... ]

4) "multiple_choice" — elegir una o varias correctas (con explicación).
   "options": [ { "id":"a","content":"..." }, { "id":"b","content":"..." } ],
   "correctOptionIds": ["a"]                     // varias => selección múltiple

5) "labeling" — etiquetar cada elemento con una categoría de un conjunto.
   "labels": [ { "id":"n","content":"Sustantivo" }, { "id":"v","content":"Verbo" } ],
   "items": [ { "id":"w1","content":"gato","labelId":"n" }, ... ]

6) "text_input" — respuesta escrita (se acepta cualquier variante).
   "answers": ["abeliano", "grupo abeliano"],
   "caseSensitive": false                        // opcional (por defecto false)

7) "numeric" — respuesta numérica con tolerancia.
   "answer": 6,
   "tolerance": 0.01,                            // opcional (exacto por defecto)
   "unit": "cm"                                  // opcional

8) "hotspot" — etiquetar puntos sobre un diagrama SVG.
   "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 160'>...</svg>",
   "labels": [ { "id":"hip","content":"Hipotenusa" }, { "id":"cat","content":"Cateto" } ],
   "targets": [ { "id":"t1","x":0.5,"y":0.5,"labelId":"hip" }, ... ]  // x,y en 0..1

9) "derivation" — demostración/resolución a dos columnas: cada fila tiene su
   enunciado y el alumno elige la justificación (del banco compartido). Ideal
   para demostrar y para resolver ecuaciones paso a paso. Las razones se repiten.
   "goal": "$x = 4$",                              // opcional (la meta)
   "justifications": [ { "id":"resta","content":"Resto 3 a ambos lados" }, ... ],
   "rows": [ { "id":"r1","statement":"$2x = 8$","justificationId":"resta" }, ... ]

10) "cloze" — demostración "de libro" en prosa con huecos. Bloques de texto
   (con huecos [[id]] y matemáticas), fórmulas en bloque y notas. Misma mecánica
   de huecos que puzzle_drag (tokens/solution/commutativeGroups).
   "blocks": [
     { "kind":"text", "content":"Supongamos $\\\\sqrt2=a/b$ con [[c]]." },
     { "kind":"math", "content":"a^2 = 2b^2" },      // fórmula en bloque (LaTeX crudo)
     { "kind":"note", "content":"Contradice la irreducibilidad." }
   ],
   "tokens": ["$\\\\gcd(a,b)=1$", "no son coprimos", ...],
   "solution": { "c": "$\\\\gcd(a,b)=1$" }

11) "formula" — reconstruir una fórmula arrastrando fichas a huecos que van DENTRO
   de la propia expresión (numerador de fracción, límite de integral, exponente...).
   "latex" es UNA expresión LaTeX cruda (sin $) con huecos [[id]]. tokens/solution
   son fragmentos rich-text (envuelve la matemática en $...$). Sirve para reconstruir
   desde cero (casi todo huecos + distractores) o desde una construcción incompleta.
   "latex": "\\\\int_a^b f'(x)\\\\,dx = [[fb]] - [[fa]]",
   "tokens": ["$f(b)$", "$f(a)$", "$F(b)$", "$f'(a)$"],
   "solution": { "fb": "$f(b)$", "fa": "$f(a)$" }

12) "math_input" — escribir la fórmula (el alumno elige modo LaTeX, ASCII o Visual/MathLive) con vista
   previa KaTeX en vivo. Se acepta si coincide con alguna "answers" tras normalizar la
   escritura (espacios, \dfrac/\frac, \cdot/\times, llaves redundantes...). answers son
   siempre LaTeX; answers[0] es la canónica. "expectedForm" (opcional, LaTeX con \square)
   orienta sobre la forma esperada. No es equivalencia matemática: declara variantes.
   "symbols" (opcional): ids de la paleta para la fila compacta de la barra (sqrt, frac,
   pm, pow, int, sum, pi...); si se omite salen los principales (el resto en "Más símbolos").
   "answers": ["a^2 + b^2 = c^2", "c^2 = a^2 + b^2"], "expectedForm": "\\square = \\square", "symbols": ["pow"]

13) "syntax_tree" — análisis sintáctico por constituyentes. La oración es "tokens"
   (palabras); cada "constituent" es un corchete sobre un rango [from,to] (índices base 0,
   inclusivos) con su "labelId" correcto; se anidan por contención (árbol). El alumno
   etiqueta cada corchete del banco "labels" (SN, SV, Det, N... o funciones: Sujeto, Predicado,
   Núcleo, Atributo, CD, CC...). Opcional por constituyente: "side" ("above"=corchete arriba,
   por defecto; "below"=subrayado abajo) y "color" (nombre Mantine o hex). Spans disjuntos o
   anidados (sin solapes). Para SV→V sobre una palabra, declara el exterior antes.
   "mode" (opcional): "label" (def, el alumno etiqueta los corchetes dados) o "build"
   (el alumno define el rango de cada estructura y la etiqueta; se corrige por el conjunto
   de (from,to,label)).
   "tokens": ["El","gato","duerme"],
   "labels": [ {"id":"SN","content":"SN"}, {"id":"SV","content":"SV"}, {"id":"Det","content":"Det"}, {"id":"N","content":"N"} ],
   "constituents": [ {"id":"sn","from":0,"to":1,"labelId":"SN"}, {"id":"sv","from":2,"to":2,"labelId":"SV"}, {"id":"det","from":0,"to":0,"labelId":"Det"}, {"id":"n","from":1,"to":1,"labelId":"N"} ]

14) "graph_point" — gráfica interactiva: el alumno arrastra puntos sobre el plano
   hasta su sitio (colocar el foco/vértice, los focos de una elipse, un punto de
   una curva...). Requiere un "figure" de fondo; se corrige por posición.
   "figure": { "kind":"plot", "xRange":[-5,5], "yRange":[-4,4], "series":[ ... ] },
   "points": [
     { "id":"f", "label":"F", "target":[0,1], "tolerance":0.5, "start":[3,4] }  // tolerance def. 0.5
   ]

15) "multi_part" — problema compuesto con contexto común y varias partes.
   "parts": [ <ejercicio hoja de los tipos 1-14>, ... ]  // correcto si todas lo son

Genera un deck sobre el siguiente tema:`;
