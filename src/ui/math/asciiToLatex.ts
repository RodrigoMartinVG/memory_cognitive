import AsciiMathParser from "asciimath2tex";

/**
 * Conversión AsciiMath → LaTeX para el modo de entrada "ASCII" (sqrt(x), a/b,
 * x^2…), la forma habitual de escribir matemática evaluada. El parser (de Numbas)
 * no tiene estado entre llamadas, así que basta una instancia. Puede lanzar ante
 * una entrada inválida/incompleta: el llamador debe capturarlo.
 */
const parser = new AsciiMathParser();

export function asciiToLatex(ascii: string): string {
  return parser.parse(ascii);
}
