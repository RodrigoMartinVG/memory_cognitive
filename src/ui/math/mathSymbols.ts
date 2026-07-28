/**
 * Paleta **declarativa** de símbolos/estructuras para la barra de ayuda del
 * campo de fórmula. Cada símbolo sabe cómo insertarse en cada modo:
 *  - `latex`: fragmento LaTeX (también se usa en el modo Visual/MathLive).
 *  - `ascii`: fragmento AsciiMath.
 * El marcador `$0` indica dónde dejar el cursor tras insertar (opcional).
 * `display` es el LaTeX que se dibuja en el botón (icono). `primary` marca los que
 * salen en la fila compacta por defecto; el resto vive en el panel "Más símbolos".
 * Añadir un símbolo es añadir una fila aquí; ni la barra ni la inserción cambian.
 */
export interface MathSymbol {
  readonly id: string;
  readonly display: string;
  readonly latex: string;
  readonly ascii: string;
  readonly title: string;
  readonly primary?: boolean;
}

export interface SymbolGroup {
  readonly title: string;
  readonly symbols: readonly MathSymbol[];
}

export const MATH_SYMBOL_GROUPS: readonly SymbolGroup[] = [
  {
    title: "Estructuras",
    symbols: [
      { id: "frac", display: "\\frac{\\square}{\\square}", latex: "\\frac{$0}{}", ascii: "($0)/()", title: "Fracción", primary: true },
      { id: "sqrt", display: "\\sqrt{\\square}", latex: "\\sqrt{$0}", ascii: "sqrt($0)", title: "Raíz cuadrada", primary: true },
      { id: "nthroot", display: "\\sqrt[n]{\\square}", latex: "\\sqrt[$0]{}", ascii: "root($0)()", title: "Raíz n-ésima" },
      { id: "pow", display: "\\square^{n}", latex: "^{$0}", ascii: "^($0)", title: "Potencia (exponente)", primary: true },
      { id: "sub", display: "\\square_{n}", latex: "_{$0}", ascii: "_($0)", title: "Subíndice", primary: true },
      { id: "int", display: "\\int_{a}^{b}", latex: "\\int_{$0}^{}", ascii: "int_($0)^()", title: "Integral definida", primary: true },
      { id: "sum", display: "\\sum_{n}^{}", latex: "\\sum_{$0}^{}", ascii: "sum_($0)^()", title: "Sumatorio", primary: true },
      { id: "prod", display: "\\prod_{n}^{}", latex: "\\prod_{$0}^{}", ascii: "prod_($0)^()", title: "Productorio" },
      { id: "lim", display: "\\lim_{\\square}", latex: "\\lim_{$0}", ascii: "lim_($0)", title: "Límite" },
    ],
  },
  {
    title: "Operadores y relaciones",
    symbols: [
      { id: "pm", display: "\\pm", latex: "\\pm", ascii: "+-", title: "Más-menos", primary: true },
      { id: "cdot", display: "\\cdot", latex: "\\cdot", ascii: "*", title: "Multiplicación" },
      { id: "times", display: "\\times", latex: "\\times", ascii: "xx", title: "Por", primary: true },
      { id: "div", display: "\\div", latex: "\\div", ascii: "-:", title: "Dividido" },
      { id: "leq", display: "\\leq", latex: "\\leq", ascii: "<=", title: "Menor o igual", primary: true },
      { id: "geq", display: "\\geq", latex: "\\geq", ascii: ">=", title: "Mayor o igual", primary: true },
      { id: "neq", display: "\\neq", latex: "\\neq", ascii: "!=", title: "Distinto" },
      { id: "approx", display: "\\approx", latex: "\\approx", ascii: "~~", title: "Aproximado" },
      { id: "to", display: "\\to", latex: "\\to", ascii: "->", title: "Tiende a / implica" },
      { id: "infty", display: "\\infty", latex: "\\infty", ascii: "oo", title: "Infinito", primary: true },
    ],
  },
  {
    title: "Griegas",
    symbols: [
      { id: "pi", display: "\\pi", latex: "\\pi", ascii: "pi", title: "pi", primary: true },
      { id: "alpha", display: "\\alpha", latex: "\\alpha", ascii: "alpha", title: "alfa" },
      { id: "beta", display: "\\beta", latex: "\\beta", ascii: "beta", title: "beta" },
      { id: "theta", display: "\\theta", latex: "\\theta", ascii: "theta", title: "theta" },
      { id: "lambda", display: "\\lambda", latex: "\\lambda", ascii: "lambda", title: "lambda" },
      { id: "mu", display: "\\mu", latex: "\\mu", ascii: "mu", title: "mu" },
      { id: "sigma", display: "\\sigma", latex: "\\sigma", ascii: "sigma", title: "sigma" },
      { id: "phi", display: "\\varphi", latex: "\\varphi", ascii: "varphi", title: "phi" },
    ],
  },
  {
    title: "Conjuntos y lógica",
    symbols: [
      { id: "in", display: "\\in", latex: "\\in", ascii: "in", title: "Pertenece" },
      { id: "subset", display: "\\subset", latex: "\\subset", ascii: "sub", title: "Subconjunto" },
      { id: "cup", display: "\\cup", latex: "\\cup", ascii: "uu", title: "Unión" },
      { id: "cap", display: "\\cap", latex: "\\cap", ascii: "nn", title: "Intersección" },
      { id: "emptyset", display: "\\emptyset", latex: "\\emptyset", ascii: "O/", title: "Conjunto vacío" },
      { id: "reals", display: "\\mathbb{R}", latex: "\\mathbb{R}", ascii: "RR", title: "Reales" },
      { id: "forall", display: "\\forall", latex: "\\forall", ascii: "AA", title: "Para todo" },
      { id: "exists", display: "\\exists", latex: "\\exists", ascii: "EE", title: "Existe" },
    ],
  },
];

const ALL_SYMBOLS: readonly MathSymbol[] = MATH_SYMBOL_GROUPS.flatMap((g) => g.symbols);

/** Símbolos de la fila compacta por defecto (marcados `primary`). */
export const PRIMARY_SYMBOLS: readonly MathSymbol[] = ALL_SYMBOLS.filter((s) => s.primary);

const SYMBOL_BY_ID = new Map(ALL_SYMBOLS.map((s) => [s.id, s]));

export const isSymbolId = (id: string): boolean => SYMBOL_BY_ID.has(id);

/** Resuelve una lista de ids a sus símbolos (ignora los desconocidos). */
export function symbolsByIds(ids: readonly string[]): MathSymbol[] {
  return ids.flatMap((id) => {
    const symbol = SYMBOL_BY_ID.get(id);
    return symbol ? [symbol] : [];
  });
}
