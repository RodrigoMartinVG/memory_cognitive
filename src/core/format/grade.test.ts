import { describe, expect, it } from "vitest";
import {
  gradeCloze,
  gradeDerivation,
  gradeExercise,
  gradeFormula,
  gradeGraphPoint,
  gradeHotspot,
  gradeLabeling,
  gradeMatching,
  gradeMathInput,
  gradeMultipleChoice,
  gradeSyntaxTree,
  gradeSyntaxTreeBuild,
  gradeNumeric,
  gradePuzzleDrag,
  gradeSequenceOrder,
  gradeTextInput,
} from "./grade.ts";
import type {
  ClozeExercise,
  DerivationExercise,
  FormulaExercise,
  GraphPointExercise,
  HotspotExercise,
  LabelingExercise,
  MatchingExercise,
  MathInputExercise,
  MultiPartExercise,
  SyntaxTreeExercise,
  MultipleChoiceExercise,
  NumericExercise,
  PuzzleDragExercise,
  SequenceOrderExercise,
  TextInputExercise,
} from "./schema.ts";

describe("gradePuzzleDrag", () => {
  const ex: PuzzleDragExercise = {
    id: "p",
    type: "puzzle_drag",
    prompt: "x",
    template: "[[a]] + [[b]] = 1",
    tokens: ["sin", "cos", "tan"],
    solution: { a: "sin", b: "cos" },
    commutativeGroups: [["a", "b"]],
  };

  it("acepta la colocación exacta", () => {
    expect(gradePuzzleDrag(ex, { a: "sin", b: "cos" })).toBe(true);
  });

  it("acepta una permutación dentro del grupo conmutativo", () => {
    expect(gradePuzzleDrag(ex, { a: "cos", b: "sin" })).toBe(true);
  });

  it("rechaza un token incorrecto", () => {
    expect(gradePuzzleDrag(ex, { a: "tan", b: "cos" })).toBe(false);
  });

  it("rechaza si falta rellenar un slot", () => {
    expect(gradePuzzleDrag(ex, { a: "sin", b: null })).toBe(false);
  });

  it("sin grupo conmutativo, exige la posición exacta", () => {
    const strict: PuzzleDragExercise = { ...ex, commutativeGroups: undefined };
    expect(gradePuzzleDrag(strict, { a: "cos", b: "sin" })).toBe(false);
    expect(gradePuzzleDrag(strict, { a: "sin", b: "cos" })).toBe(true);
  });
});

describe("gradeSequenceOrder", () => {
  const ex: SequenceOrderExercise = {
    id: "s",
    type: "sequence_order",
    prompt: "x",
    steps: [
      { id: "s1", content: "uno" },
      { id: "s2", content: "dos" },
      { id: "s3", content: "tres" },
    ],
  };

  it("acepta el orden correcto", () => {
    expect(gradeSequenceOrder(ex, ["s1", "s2", "s3"])).toBe(true);
  });

  it("rechaza un orden incorrecto", () => {
    expect(gradeSequenceOrder(ex, ["s2", "s1", "s3"])).toBe(false);
  });

  it("rechaza longitudes distintas", () => {
    expect(gradeSequenceOrder(ex, ["s1", "s2"])).toBe(false);
  });

  it("con grupo intercambiable acepta ambos órdenes internos", () => {
    const withGroup: SequenceOrderExercise = {
      ...ex,
      steps: [
        { id: "s1", content: "uno" },
        { id: "s2", content: "dos" },
        { id: "s3", content: "tres" },
        { id: "s4", content: "cuatro" },
      ],
      interchangeableGroups: [["s2", "s3"]],
    };
    expect(gradeSequenceOrder(withGroup, ["s1", "s2", "s3", "s4"])).toBe(true);
    expect(gradeSequenceOrder(withGroup, ["s1", "s3", "s2", "s4"])).toBe(true);
    // Mover un paso fijo fuera de su sitio sigue siendo incorrecto.
    expect(gradeSequenceOrder(withGroup, ["s2", "s1", "s3", "s4"])).toBe(false);
    expect(gradeSequenceOrder(withGroup, ["s1", "s2", "s4", "s3"])).toBe(false);
  });
});

describe("gradeMatching", () => {
  const ex: MatchingExercise = {
    id: "m",
    type: "matching",
    prompt: "x",
    pairs: [
      { id: "p1", left: "A", right: "1" },
      { id: "p2", left: "B", right: "2" },
    ],
  };

  it("acepta el emparejamiento correcto", () => {
    expect(gradeMatching(ex, { p1: "p1", p2: "p2" })).toBe(true);
  });

  it("rechaza un cruce", () => {
    expect(gradeMatching(ex, { p1: "p2", p2: "p1" })).toBe(false);
  });

  it("rechaza si falta un emparejamiento", () => {
    expect(gradeMatching(ex, { p1: "p1", p2: null })).toBe(false);
  });
});

describe("gradeMultipleChoice", () => {
  const single: MultipleChoiceExercise = {
    id: "mc",
    type: "multiple_choice",
    prompt: "x",
    options: [
      { id: "a", content: "A" },
      { id: "b", content: "B" },
    ],
    correctOptionIds: ["b"],
  };

  const multi: MultipleChoiceExercise = {
    ...single,
    correctOptionIds: ["a", "b"],
  };

  it("acepta la única correcta", () => {
    expect(gradeMultipleChoice(single, ["b"])).toBe(true);
  });

  it("rechaza la incorrecta", () => {
    expect(gradeMultipleChoice(single, ["a"])).toBe(false);
  });

  it("multi-correcta: exige el conjunto exacto, sin importar el orden", () => {
    expect(gradeMultipleChoice(multi, ["b", "a"])).toBe(true);
    expect(gradeMultipleChoice(multi, ["a"])).toBe(false);
    expect(gradeMultipleChoice(multi, ["a", "b", "a"])).toBe(false);
  });
});

describe("gradeLabeling", () => {
  const ex: LabelingExercise = {
    id: "l",
    type: "labeling",
    prompt: "Etiqueta cada palabra",
    labels: [
      { id: "det", content: "Determinante" },
      { id: "sus", content: "Sustantivo" },
      { id: "ver", content: "Verbo" },
    ],
    items: [
      { id: "w1", content: "El", labelId: "det" },
      { id: "w2", content: "gato", labelId: "sus" },
      { id: "w3", content: "duerme", labelId: "ver" },
    ],
  };

  it("acepta el etiquetado correcto", () => {
    expect(gradeLabeling(ex, { w1: "det", w2: "sus", w3: "ver" })).toBe(true);
  });

  it("rechaza una etiqueta equivocada", () => {
    expect(gradeLabeling(ex, { w1: "det", w2: "ver", w3: "sus" })).toBe(false);
  });

  it("rechaza si falta etiquetar un elemento", () => {
    expect(gradeLabeling(ex, { w1: "det", w2: "sus", w3: null })).toBe(false);
  });
});

describe("gradeTextInput", () => {
  const ex: TextInputExercise = {
    id: "t",
    type: "text_input",
    prompt: "x",
    answers: ["abeliano", "grupo abeliano"],
  };

  it("acepta una variante, ignorando mayúsculas y espacios extra", () => {
    expect(gradeTextInput(ex, "  Abeliano ")).toBe(true);
    expect(gradeTextInput(ex, "grupo   abeliano")).toBe(true);
  });

  it("rechaza una respuesta distinta o vacía", () => {
    expect(gradeTextInput(ex, "cíclico")).toBe(false);
    expect(gradeTextInput(ex, "   ")).toBe(false);
  });

  it("respeta caseSensitive cuando se pide", () => {
    const cs: TextInputExercise = { ...ex, answers: ["Abeliano"], caseSensitive: true };
    expect(gradeTextInput(cs, "abeliano")).toBe(false);
    expect(gradeTextInput(cs, "Abeliano")).toBe(true);
  });
});

describe("gradeNumeric", () => {
  it("exacto por defecto", () => {
    const ex: NumericExercise = { id: "n", type: "numeric", prompt: "x", answer: 6 };
    expect(gradeNumeric(ex, 6)).toBe(true);
    expect(gradeNumeric(ex, 6.1)).toBe(false);
  });

  it("acepta dentro de la tolerancia", () => {
    const ex: NumericExercise = { id: "n", type: "numeric", prompt: "x", answer: 3.14, tolerance: 0.01 };
    expect(gradeNumeric(ex, 3.15)).toBe(true);
    expect(gradeNumeric(ex, 3.2)).toBe(false);
  });

  it("rechaza valores no finitos", () => {
    const ex: NumericExercise = { id: "n", type: "numeric", prompt: "x", answer: 0 };
    expect(gradeNumeric(ex, NaN)).toBe(false);
  });
});

describe("gradeHotspot", () => {
  const ex: HotspotExercise = {
    id: "h",
    type: "hotspot",
    prompt: "Etiqueta los lados",
    svg: "<svg/>",
    labels: [
      { id: "hip", content: "Hipotenusa" },
      { id: "cat", content: "Cateto" },
    ],
    targets: [
      { id: "t1", x: 0.5, y: 0.5, labelId: "hip" },
      { id: "t2", x: 0.1, y: 0.5, labelId: "cat" },
      { id: "t3", x: 0.5, y: 0.9, labelId: "cat" },
    ],
  };

  it("acepta el etiquetado correcto (con etiquetas compartidas)", () => {
    expect(gradeHotspot(ex, { t1: "hip", t2: "cat", t3: "cat" })).toBe(true);
  });

  it("rechaza un punto mal etiquetado o sin etiquetar", () => {
    expect(gradeHotspot(ex, { t1: "cat", t2: "cat", t3: "cat" })).toBe(false);
    expect(gradeHotspot(ex, { t1: "hip", t2: "cat", t3: null })).toBe(false);
  });
});

describe("gradeDerivation", () => {
  const ex: DerivationExercise = {
    id: "d",
    type: "derivation",
    prompt: "Resuelve",
    justifications: [
      { id: "r1", content: "resta 3 a ambos lados" },
      { id: "r2", content: "divide por 2" },
    ],
    rows: [
      { id: "row1", statement: "2x + 3 = 11", justificationId: "r1" },
      { id: "row2", statement: "2x = 8", justificationId: "r2" },
    ],
  };

  it("acepta cuando cada fila lleva su justificación correcta", () => {
    expect(gradeDerivation(ex, { row1: "r1", row2: "r2" })).toBe(true);
  });

  it("rechaza una justificación equivocada o ausente", () => {
    expect(gradeDerivation(ex, { row1: "r2", row2: "r2" })).toBe(false);
    expect(gradeDerivation(ex, { row1: "r1", row2: null })).toBe(false);
  });
});

describe("gradeCloze", () => {
  const ex: ClozeExercise = {
    id: "c",
    type: "cloze",
    prompt: "Completa",
    blocks: [
      { kind: "text", content: "Como [[a]] y [[b]], termina." },
      { kind: "math", content: "a^2 = 2b^2" },
    ],
    tokens: ["par", "impar", "coprimos"],
    solution: { a: "par", b: "coprimos" },
  };

  it("acepta el relleno correcto", () => {
    expect(gradeCloze(ex, { a: "par", b: "coprimos" })).toBe(true);
  });

  it("rechaza un hueco mal rellenado o vacío", () => {
    expect(gradeCloze(ex, { a: "impar", b: "coprimos" })).toBe(false);
    expect(gradeCloze(ex, { a: "par", b: null })).toBe(false);
  });
});

describe("gradeFormula", () => {
  const ex: FormulaExercise = {
    id: "f",
    type: "formula",
    prompt: "Reconstruye el TFC",
    latex: "\\int_a^b f'(x)\\,dx = [[fb]] - [[fa]]",
    tokens: ["f(b)", "f(a)", "F(b)", "f'(b)"],
    solution: { fb: "f(b)", fa: "f(a)" },
  };

  it("acepta la reconstrucción correcta", () => {
    expect(gradeFormula(ex, { fb: "f(b)", fa: "f(a)" })).toBe(true);
  });

  it("rechaza un token equivocado", () => {
    expect(gradeFormula(ex, { fb: "F(b)", fa: "f(a)" })).toBe(false);
  });

  it("rechaza si falta rellenar un hueco", () => {
    expect(gradeFormula(ex, { fb: "f(b)", fa: null })).toBe(false);
  });

  it("respeta los grupos conmutativos", () => {
    const sum: FormulaExercise = {
      ...ex,
      latex: "a^2 + b^2 = [[x]] + [[y]]",
      tokens: ["a^2", "b^2", "2ab"],
      solution: { x: "a^2", y: "b^2" },
      commutativeGroups: [["x", "y"]],
    };
    expect(gradeFormula(sum, { x: "b^2", y: "a^2" })).toBe(true);
    expect(gradeFormula(sum, { x: "2ab", y: "b^2" })).toBe(false);
  });
});

describe("gradeSyntaxTree", () => {
  const ex: SyntaxTreeExercise = {
    id: "s",
    type: "syntax_tree",
    prompt: "Analiza",
    tokens: ["El", "gato", "duerme"],
    labels: [
      { id: "SN", content: "SN" },
      { id: "SV", content: "SV" },
      { id: "Det", content: "Det" },
      { id: "N", content: "N" },
    ],
    constituents: [
      { id: "sn", from: 0, to: 1, labelId: "SN" },
      { id: "sv", from: 2, to: 2, labelId: "SV" },
      { id: "det", from: 0, to: 0, labelId: "Det" },
      { id: "n", from: 1, to: 1, labelId: "N" },
    ],
  };

  it("acepta cuando cada constituyente lleva su etiqueta correcta", () => {
    expect(gradeSyntaxTree(ex, { sn: "SN", sv: "SV", det: "Det", n: "N" })).toBe(true);
  });

  it("rechaza una etiqueta equivocada o faltante", () => {
    expect(gradeSyntaxTree(ex, { sn: "SV", sv: "SV", det: "Det", n: "N" })).toBe(false);
    expect(gradeSyntaxTree(ex, { sn: "SN", sv: "SV", det: "Det" })).toBe(false);
  });

  it("modo build: acepta el conjunto exacto de (from,to,label), rechaza extras/faltantes/errados", () => {
    const target = [
      { from: 0, to: 1, labelId: "SN" },
      { from: 2, to: 2, labelId: "SV" },
    ];
    const build: SyntaxTreeExercise = {
      ...ex,
      mode: "build",
      constituents: target.map((c, i) => ({ id: `c${i}`, ...c })),
    };
    expect(gradeSyntaxTreeBuild(build, [{ from: 2, to: 2, labelId: "SV" }, { from: 0, to: 1, labelId: "SN" }])).toBe(true);
    expect(gradeSyntaxTreeBuild(build, [{ from: 0, to: 1, labelId: "SN" }])).toBe(false); // falta uno
    expect(gradeSyntaxTreeBuild(build, [...target, { from: 0, to: 0, labelId: "Det" }])).toBe(false); // extra
    expect(gradeSyntaxTreeBuild(build, [{ from: 0, to: 1, labelId: "SV" }, { from: 2, to: 2, labelId: "SV" }])).toBe(false); // rango ok, label mal
  });
});

describe("gradeMathInput", () => {
  const ex: MathInputExercise = {
    id: "mi",
    type: "math_input",
    prompt: "Escribe la fórmula cuadrática",
    answers: ["x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}"],
  };

  it("acepta la respuesta exacta", () => {
    expect(gradeMathInput(ex, "x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}")).toBe(true);
  });

  it("acepta variaciones de escritura (espacios, \\frac, sin llaves)", () => {
    expect(gradeMathInput(ex, "x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}")).toBe(true);
  });

  it("rechaza una fórmula distinta o vacía", () => {
    expect(gradeMathInput(ex, "x = \\frac{-b + \\sqrt{b^2-4ac}}{2a}")).toBe(false);
    expect(gradeMathInput(ex, "   ")).toBe(false);
  });

  it("acepta cualquiera de las variantes declaradas", () => {
    const multi: MathInputExercise = { ...ex, answers: ["a^2+b^2=c^2", "c^2 = a^2 + b^2"] };
    expect(gradeMathInput(multi, "c^2=a^2+b^2")).toBe(true);
    expect(gradeMathInput(multi, "a^{2} + b^{2} = c^{2}")).toBe(true);
  });
});

describe("gradeGraphPoint", () => {
  const ex: GraphPointExercise = {
    id: "g",
    type: "graph_point",
    prompt: "Coloca los focos",
    figure: { kind: "plot", xRange: [-5, 5], yRange: [-4, 4], series: [] },
    points: [
      { id: "f1", target: [2.65, 0], tolerance: 0.45 },
      { id: "f2", target: [-2.65, 0], tolerance: 0.45 },
    ],
  };

  it("acepta cuando cada punto cae dentro de su tolerancia", () => {
    expect(gradeGraphPoint(ex, { f1: [2.5, 0.1], f2: [-2.8, -0.2] })).toBe(true);
  });

  it("acepta el punto exacto", () => {
    expect(gradeGraphPoint(ex, { f1: [2.65, 0], f2: [-2.65, 0] })).toBe(true);
  });

  it("rechaza cuando un punto queda fuera de la tolerancia", () => {
    expect(gradeGraphPoint(ex, { f1: [2.65, 0], f2: [-1.5, 0] })).toBe(false);
  });

  it("rechaza si falta colocar un punto", () => {
    expect(gradeGraphPoint(ex, { f1: [2.65, 0] })).toBe(false);
  });

  it("usa 0.5 como tolerancia por defecto", () => {
    const ex2: GraphPointExercise = {
      id: "g2",
      type: "graph_point",
      prompt: "x",
      figure: { kind: "plot", xRange: [-5, 5], yRange: [-5, 5], series: [] },
      points: [{ id: "p", target: [3, 4] }],
    };
    expect(gradeGraphPoint(ex2, { p: [3.3, 4.2] })).toBe(true);
    expect(gradeGraphPoint(ex2, { p: [3.6, 4.6] })).toBe(false);
  });
});

describe("gradeExercise (despacho + multi_part)", () => {
  const mc: MultipleChoiceExercise = {
    id: "mc",
    type: "multiple_choice",
    prompt: "x",
    options: [
      { id: "a", content: "A" },
      { id: "b", content: "B" },
    ],
    correctOptionIds: ["b"],
  };

  it("despacha al grader del tipo correspondiente", () => {
    expect(gradeExercise(mc, ["b"])).toBe(true);
    expect(gradeExercise(mc, ["a"])).toBe(false);
  });

  const multi: MultiPartExercise = {
    id: "mp",
    type: "multi_part",
    prompt: "contexto",
    parts: [
      mc,
      {
        id: "pz",
        type: "puzzle_drag",
        prompt: "y",
        template: "[[x]]",
        tokens: ["1", "2"],
        solution: { x: "1" },
      },
    ],
  };

  it("multi_part es correcto solo si TODAS las partes lo son", () => {
    expect(gradeExercise(multi, { mc: ["b"], pz: { x: "1" } })).toBe(true);
    expect(gradeExercise(multi, { mc: ["b"], pz: { x: "2" } })).toBe(false);
    expect(gradeExercise(multi, { mc: ["a"], pz: { x: "1" } })).toBe(false);
  });

  it("multi_part con una parte sin responder es incorrecto", () => {
    expect(gradeExercise(multi, { mc: ["b"] })).toBe(false);
  });
});
