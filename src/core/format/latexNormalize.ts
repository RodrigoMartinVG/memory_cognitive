/**
 * Normalización de LaTeX para comparar la fórmula escrita por el alumno con las
 * respuestas aceptadas del autor. No busca equivalencia matemática (eso queda
 * para más adelante): normaliza variaciones **de escritura** de la MISMA fórmula
 * —espacios, `\dfrac`/`\frac`, `\left`/`\right`, llaves redundantes en super/
 * subíndices de un solo carácter— para que "reproduje la fórmula" sea robusto.
 *
 * Es deliberadamente conservador y predecible; la misma transformación se aplica
 * a los dos lados de la comparación, así que lo que importa es la consistencia.
 */
export function normalizeLatex(input: string): string {
  let s = input.trim();
  // Quitar delimitadores $...$ envolventes.
  s = s.replace(/^\$+/, "").replace(/\$+$/, "");
  // Unificar variantes de fracción a \frac.
  s = s.replace(/\\dfrac|\\tfrac/g, "\\frac");
  // \left y \right son puramente de tamaño: se ignoran.
  s = s.replace(/\\left|\\right/g, "");
  // Multiplicación explícita ≡ yuxtaposición: 4·a·c ≡ 4ac (asciimath emite \cdot).
  s = s.replace(/\\cdot|\\times/g, "");
  // Macros de espaciado explícito.
  s = s.replace(/\\[,;:!]/g, "").replace(/\\ /g, "");
  // Quitar todo el espacio en blanco.
  s = s.replace(/\s+/g, "");
  // Llaves redundantes en super/subíndices de un solo token: x^{2} → x^2.
  s = s.replace(/([_^])\{([A-Za-z0-9])\}/g, "$1$2");
  return s;
}
