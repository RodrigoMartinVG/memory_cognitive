import { describe, expect, it } from "vitest";
import { asciiToLatex } from "./asciiToLatex.ts";
import { normalizeLatex } from "../../core/format/latexNormalize.ts";

describe("asciiToLatex", () => {
  it("convierte ASCII a LaTeX equivalente al patrón (tras normalizar)", () => {
    expect(normalizeLatex(asciiToLatex("sqrt(x)"))).toBe(normalizeLatex("\\sqrt{x}"));
    expect(normalizeLatex(asciiToLatex("a^2 + b^2 = c^2"))).toBe(normalizeLatex("a^2 + b^2 = c^2"));
    expect(normalizeLatex(asciiToLatex("(a)/(b)"))).toBe(normalizeLatex("\\frac{a}{b}"));
  });

  it("una cuadrática ASCII coincide con su patrón LaTeX tras normalizar", () => {
    const ascii = "x = (-b +- sqrt(b^2-4*a*c))/(2*a)";
    const latex = "x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}";
    expect(normalizeLatex(asciiToLatex(ascii))).toBe(normalizeLatex(latex));
  });
});
