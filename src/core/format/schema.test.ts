import { describe, expect, it } from "vitest";
import { parseDeck } from "./parse.ts";
import type { Deck } from "./schema.ts";

/** Deck mínimo válido con un ejercicio de cada tipo. */
function validDeck(): unknown {
  return {
    schema: "oda-puzzle/0.1",
    title: "Deck de prueba",
    exercises: [
      {
        id: "trig_01",
        type: "puzzle_drag",
        prompt: "Completa la identidad pitagórica:",
        template: "[[left]] + [[right]] = 1",
        tokens: ["\\sin^2(x)", "\\cos^2(x)", "\\tan^2(x)"],
        solution: { left: "\\sin^2(x)", right: "\\cos^2(x)" },
        commutativeGroups: [["left", "right"]],
      },
      {
        id: "proof_01",
        type: "sequence_order",
        prompt: "Ordena la demostración:",
        steps: [
          { id: "s1", content: "Asumir p/q irreducible." },
          { id: "s2", content: "Elevar al cuadrado." },
        ],
      },
      {
        id: "match_01",
        type: "matching",
        prompt: "Empareja estructura con complejidad:",
        pairs: [
          { id: "p1", left: "Búsqueda binaria", right: "O(log n)" },
          { id: "p2", left: "Búsqueda lineal", right: "O(n)" },
        ],
      },
      {
        id: "mc_01",
        type: "multiple_choice",
        prompt: "¿Cuál es primo?",
        options: [
          { id: "a", content: "9" },
          { id: "b", content: "7" },
        ],
        correctOptionIds: ["b"],
        explanation: "7 solo es divisible por 1 y por sí mismo.",
      },
    ],
  };
}

describe("parseDeck", () => {
  it("acepta un deck válido con los cuatro tipos", () => {
    const result = parseDeck(validDeck());
    expect(result.ok).toBe(true);
  });

  it("rechaza un schema desconocido", () => {
    const deck = validDeck() as { schema: string };
    deck.schema = "oda-puzzle/9.9";
    expect(parseDeck(deck).ok).toBe(false);
  });

  it("detecta ids de ejercicio duplicados", () => {
    const deck = validDeck() as { exercises: { id: string }[] };
    deck.exercises[1]!.id = deck.exercises[0]!.id;
    const result = parseDeck(deck);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.message.includes("duplicado"))).toBe(true);
    }
  });

  it("acepta un prerrequisito que referencia un ejercicio existente", () => {
    const deck = validDeck() as { exercises: { id: string; requires?: string[] }[] };
    deck.exercises[1]!.requires = [deck.exercises[0]!.id];
    expect(parseDeck(deck).ok).toBe(true);
  });

  it("rechaza un prerrequisito inexistente", () => {
    const deck = validDeck() as { exercises: { requires?: string[] }[] };
    deck.exercises[1]!.requires = ["no_existe"];
    expect(parseDeck(deck).ok).toBe(false);
  });

  it("rechaza un ejercicio que es prerrequisito de sí mismo", () => {
    const deck = validDeck() as { exercises: { id: string; requires?: string[] }[] };
    deck.exercises[0]!.requires = [deck.exercises[0]!.id];
    expect(parseDeck(deck).ok).toBe(false);
  });
});

describe("integridad de puzzle_drag", () => {
  function puzzle(): Record<string, unknown> {
    return {
      id: "p",
      type: "puzzle_drag",
      prompt: "x",
      template: "[[a]] + [[b]]",
      tokens: ["1", "2"],
      solution: { a: "1", b: "2" },
    };
  }

  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }

  it("rechaza una plantilla sin slots", () => {
    const ex = puzzle();
    ex.template = "1 + 2";
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza una solución que falta para un slot", () => {
    const ex = puzzle();
    ex.solution = { a: "1" };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza una solución fuera del banco de tokens", () => {
    const ex = puzzle();
    ex.solution = { a: "1", b: "99" };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza una clave de solución que no es slot", () => {
    const ex = puzzle();
    ex.solution = { a: "1", b: "2", c: "1" };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza un grupo conmutativo con un slot inexistente", () => {
    const ex = puzzle();
    ex.commutativeGroups = [["a", "z"]];
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza un slot dentro de una región matemática $...$", () => {
    const ex = puzzle();
    ex.template = "$[[a]] + [[b]]$";
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("integridad de multiple_choice", () => {
  it("rechaza una opción correcta inexistente", () => {
    const deck = {
      schema: "oda-puzzle/0.1",
      title: "t",
      exercises: [
        {
          id: "mc",
          type: "multiple_choice",
          prompt: "x",
          options: [
            { id: "a", content: "A" },
            { id: "b", content: "B" },
          ],
          correctOptionIds: ["z"],
        },
      ],
    };
    expect(parseDeck(deck).ok).toBe(false);
  });
});

describe("integridad de labeling", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }

  it("acepta un labeling válido", () => {
    const ex = {
      id: "l",
      type: "labeling",
      prompt: "x",
      labels: [
        { id: "a", content: "A" },
        { id: "b", content: "B" },
      ],
      items: [{ id: "i1", content: "uno", labelId: "a" }],
    };
    expect(parseDeck(deckWith(ex)).ok).toBe(true);
  });

  it("rechaza un item con etiqueta inexistente", () => {
    const ex = {
      id: "l",
      type: "labeling",
      prompt: "x",
      labels: [
        { id: "a", content: "A" },
        { id: "b", content: "B" },
      ],
      items: [{ id: "i1", content: "uno", labelId: "z" }],
    };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("theory", () => {
  const note = {
    id: "n1",
    title: "Teoría",
    body: [
      { kind: "heading", text: "Sección" },
      { kind: "text", content: "Prosa con $x^2$." },
      { kind: "math", content: "a^2 + b^2 = c^2" },
    ],
  };
  const mc = (extra: Record<string, unknown>) => ({
    id: "e",
    type: "multiple_choice",
    prompt: "x",
    options: [
      { id: "a", content: "A" },
      { id: "b", content: "B" },
    ],
    correctOptionIds: ["a"],
    ...extra,
  });

  it("acepta un deck con teoría y una referencia válida", () => {
    const deck = { schema: "oda-puzzle/0.1", title: "t", theory: [note], exercises: [mc({ theoryRefs: ["n1"] })] };
    expect(parseDeck(deck).ok).toBe(true);
  });

  it("rechaza una referencia teórica inexistente", () => {
    const deck = { schema: "oda-puzzle/0.1", title: "t", theory: [note], exercises: [mc({ theoryRefs: ["nope"] })] };
    expect(parseDeck(deck).ok).toBe(false);
  });
});

describe("figure", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }
  const plot = {
    kind: "plot",
    xRange: [-5, 5],
    yRange: [-5, 5],
    series: [{ points: [[-2, 0], [0, 1], [2, 0]] }],
    markers: [{ x: 0, y: 1, label: "F" }],
  };

  it("acepta un figure adjunto a cualquier ejercicio", () => {
    const ex = {
      id: "e",
      type: "multiple_choice",
      prompt: "x",
      figure: plot,
      options: [
        { id: "a", content: "A" },
        { id: "b", content: "B" },
      ],
      correctOptionIds: ["a"],
    };
    expect(parseDeck(deckWith(ex)).ok).toBe(true);
  });

  it("acepta un hotspot con figure como fondo (sin svg)", () => {
    const ex = {
      id: "h",
      type: "hotspot",
      prompt: "x",
      figure: plot,
      labels: [
        { id: "a", content: "A" },
        { id: "b", content: "B" },
      ],
      targets: [{ id: "t", x: 0.5, y: 0.5, labelId: "a" }],
    };
    expect(parseDeck(deckWith(ex)).ok).toBe(true);
  });

  it("rechaza un hotspot sin svg ni figure", () => {
    const ex = {
      id: "h",
      type: "hotspot",
      prompt: "x",
      labels: [
        { id: "a", content: "A" },
        { id: "b", content: "B" },
      ],
      targets: [{ id: "t", x: 0.5, y: 0.5, labelId: "a" }],
    };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("cloze", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }
  function cloze(): Record<string, unknown> {
    return {
      id: "c",
      type: "cloze",
      prompt: "x",
      blocks: [
        { kind: "text", content: "Como [[a]], y $x$ además [[b]]." },
        { kind: "math", content: "a^2 = 2b^2" },
      ],
      tokens: ["uno", "dos", "tres"],
      solution: { a: "uno", b: "dos" },
    };
  }

  it("acepta un cloze válido con huecos repartidos en varios bloques", () => {
    expect(parseDeck(deckWith(cloze())).ok).toBe(true);
  });

  it("rechaza un cloze sin ningún hueco", () => {
    const ex = cloze();
    ex.blocks = [{ kind: "text", content: "Sin huecos." }];
    ex.solution = {};
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza un hueco dentro de una región matemática en un bloque", () => {
    const ex = cloze();
    ex.blocks = [{ kind: "text", content: "$[[a]] + [[b]]$" }];
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("formula", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }
  function formula(): Record<string, unknown> {
    return {
      id: "f",
      type: "formula",
      prompt: "Reconstruye",
      latex: "P(A\\mid B) = \\dfrac{[[num]]}{[[den]]}",
      tokens: ["P(B\\mid A)P(A)", "P(B)", "P(A)"],
      solution: { num: "P(B\\mid A)P(A)", den: "P(B)" },
    };
  }

  it("acepta una fórmula válida con huecos dentro de la matemática", () => {
    expect(parseDeck(deckWith(formula())).ok).toBe(true);
  });

  it("rechaza una fórmula sin ningún hueco", () => {
    const ex = formula();
    ex.latex = "P(A\\mid B) = 1";
    ex.solution = {};
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza una solución que falta para un hueco", () => {
    const ex = formula();
    ex.solution = { num: "P(B\\mid A)P(A)" };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza una solución fuera del banco de tokens", () => {
    const ex = formula();
    ex.solution = { num: "P(B\\mid A)P(A)", den: "P(Z)" };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("syntax_tree", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }
  function tree(): Record<string, unknown> {
    return {
      id: "s",
      type: "syntax_tree",
      prompt: "Analiza",
      tokens: ["El", "gato", "duerme"],
      labels: [
        { id: "SN", content: "SN" },
        { id: "SV", content: "SV" },
      ],
      constituents: [
        { id: "sn", from: 0, to: 1, labelId: "SN" },
        { id: "sv", from: 2, to: 2, labelId: "SV" },
      ],
    };
  }

  it("acepta un análisis válido", () => {
    expect(parseDeck(deckWith(tree())).ok).toBe(true);
  });

  it("rechaza un rango fuera de los tokens", () => {
    const ex = tree();
    (ex.constituents as { to: number }[])[1]!.to = 9;
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza una etiqueta inexistente", () => {
    const ex = tree();
    (ex.constituents as { labelId: string }[])[0]!.labelId = "XX";
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza spans que se solapan parcialmente (no forman árbol)", () => {
    const ex = tree();
    ex.constituents = [
      { id: "a", from: 0, to: 1, labelId: "SN" },
      { id: "b", from: 1, to: 2, labelId: "SV" },
    ];
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("graph_point", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }
  const plot = { kind: "plot", xRange: [-5, 5], yRange: [-4, 4], series: [] };
  function graph(): Record<string, unknown> {
    return {
      id: "g",
      type: "graph_point",
      prompt: "Coloca el foco",
      figure: plot,
      points: [{ id: "f", label: "F", target: [2, 0], tolerance: 0.4 }],
    };
  }

  it("acepta un graph_point válido con figure", () => {
    expect(parseDeck(deckWith(graph())).ok).toBe(true);
  });

  it("rechaza un graph_point sin figure", () => {
    const ex = graph();
    delete ex.figure;
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });

  it("rechaza ids de punto duplicados", () => {
    const ex = graph();
    ex.points = [
      { id: "f", target: [2, 0] },
      { id: "f", target: [-2, 0] },
    ];
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

describe("multi_part", () => {
  function deckWith(exercise: Record<string, unknown>): unknown {
    return { schema: "oda-puzzle/0.1", title: "t", exercises: [exercise] };
  }

  const validPart = {
    id: "p1",
    type: "multiple_choice",
    prompt: "x",
    options: [
      { id: "a", content: "A" },
      { id: "b", content: "B" },
    ],
    correctOptionIds: ["a"],
  };

  it("acepta un multi_part con partes válidas", () => {
    const ex = { id: "mp", type: "multi_part", prompt: "ctx", parts: [validPart] };
    expect(parseDeck(deckWith(ex)).ok).toBe(true);
  });

  it("propaga la integridad a las partes (opción correcta inexistente)", () => {
    const badPart = { ...validPart, correctOptionIds: ["z"] };
    const ex = { id: "mp", type: "multi_part", prompt: "ctx", parts: [badPart] };
    const result = parseDeck(deckWith(ex));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      // La ruta del error debe apuntar dentro de la parte.
      expect(result.errors.some((e) => e.path.includes("parts"))).toBe(true);
    }
  });

  it("detecta ids de parte duplicados", () => {
    const ex = {
      id: "mp",
      type: "multi_part",
      prompt: "ctx",
      parts: [validPart, { ...validPart }],
    };
    expect(parseDeck(deckWith(ex)).ok).toBe(false);
  });
});

// Chequeo de tipos en compilación: `Deck` es utilizable como tipo.
export const _typecheck = (d: Deck): number => d.exercises.length;
