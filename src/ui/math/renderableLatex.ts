/**
 * MathLive emite `\placeholder{}` (marcadores de tab-stop) que KaTeX no entiende
 * y que no deben contar como parte de la respuesta. Se sustituyen por `\square`
 * para la vista previa y la corrección (un hueco sin rellenar así no coincide con
 * ninguna respuesta). Lección tomada del proyecto `matex`.
 */
export function renderableLatex(latex: string): string {
  return latex.replace(/\\placeholder\{[^}]*\}/g, "\\square");
}
