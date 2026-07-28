/**
 * Evaluador seguro de expresiones matemáticas de una variable `x`. Parser de
 * descenso recursivo que compila a una función `(x) => number`. NO usa `eval`
 * ni `Function`: solo aritmética, funciones conocidas y constantes. Pensado para
 * graficar `y = f(x)`.
 *
 * Gramática:
 *   expr  := term (('+' | '-') term)*
 *   term  := unary (('*' | '/') unary)*
 *   unary := ('-' | '+') unary | power
 *   power := primary ('^' unary)?        // asociativo por la derecha
 *   primary := number | 'x' | const | func '(' expr ')' | '(' expr ')'
 */

export type CompiledExpr = (x: number) => number;

const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sqrt: Math.sqrt, cbrt: Math.cbrt, exp: Math.exp,
  ln: Math.log, log: Math.log10, abs: Math.abs,
  sign: Math.sign, floor: Math.floor, ceil: Math.ceil, round: Math.round,
};

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };

/** Compila una expresión en una función. Lanza `Error` si la sintaxis es inválida. */
export function compileExpr(source: string): CompiledExpr {
  let pos = 0;
  const s = source;

  const ws = (): void => {
    while (pos < s.length && /\s/.test(s[pos]!)) pos++;
  };

  function parseExpr(): CompiledExpr {
    let left = parseTerm();
    for (;;) {
      ws();
      const c = s[pos];
      if (c !== "+" && c !== "-") break;
      pos++;
      const right = parseTerm();
      const l = left;
      left = c === "+" ? (x) => l(x) + right(x) : (x) => l(x) - right(x);
    }
    return left;
  }

  function parseTerm(): CompiledExpr {
    let left = parseUnary();
    for (;;) {
      ws();
      const c = s[pos];
      if (c !== "*" && c !== "/") break;
      pos++;
      const right = parseUnary();
      const l = left;
      left = c === "*" ? (x) => l(x) * right(x) : (x) => l(x) / right(x);
    }
    return left;
  }

  function parseUnary(): CompiledExpr {
    ws();
    const c = s[pos];
    if (c === "-") {
      pos++;
      const a = parseUnary();
      return (x) => -a(x);
    }
    if (c === "+") {
      pos++;
      return parseUnary();
    }
    return parsePower();
  }

  function parsePower(): CompiledExpr {
    const base = parsePrimary();
    ws();
    if (s[pos] === "^") {
      pos++;
      const exp = parseUnary();
      return (x) => Math.pow(base(x), exp(x));
    }
    return base;
  }

  function parsePrimary(): CompiledExpr {
    ws();
    const c = s[pos];
    if (c === "(") {
      pos++;
      const e = parseExpr();
      ws();
      if (s[pos] !== ")") throw new Error("Falta el paréntesis de cierre.");
      pos++;
      return e;
    }
    const numMatch = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(pos));
    if (numMatch) {
      pos += numMatch[0].length;
      const value = Number(numMatch[0]);
      return () => value;
    }
    const identMatch = /^[a-zA-Z][a-zA-Z0-9]*/.exec(s.slice(pos));
    if (identMatch) {
      const name = identMatch[0];
      pos += name.length;
      ws();
      if (s[pos] === "(") {
        const fn = FUNCS[name];
        if (!fn) throw new Error(`Función desconocida: ${name}`);
        pos++;
        const arg = parseExpr();
        ws();
        if (s[pos] !== ")") throw new Error("Falta el paréntesis de cierre.");
        pos++;
        return (x) => fn(arg(x));
      }
      if (name === "x") return (x) => x;
      if (name in CONSTS) {
        const value = CONSTS[name]!;
        return () => value;
      }
      throw new Error(`Identificador desconocido: ${name}`);
    }
    throw new Error(`Token inesperado en la posición ${pos}.`);
  }

  const fn = parseExpr();
  ws();
  if (pos < s.length) throw new Error(`Sobra contenido: "${s.slice(pos)}".`);
  return fn;
}
