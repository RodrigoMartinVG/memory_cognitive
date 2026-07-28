import { describe, expect, it } from "vitest";
import { normalizeLatex } from "./latexNormalize.ts";

describe("normalizeLatex", () => {
  it("ignora los espacios", () => {
    expect(normalizeLatex("a + b")).toBe(normalizeLatex("a+b"));
    expect(normalizeLatex("  x = 1 ")).toBe("x=1");
  });

  it("unifica \\dfrac, \\tfrac y \\frac", () => {
    expect(normalizeLatex("\\dfrac{a}{b}")).toBe(normalizeLatex("\\frac{a}{b}"));
    expect(normalizeLatex("\\tfrac{a}{b}")).toBe(normalizeLatex("\\frac{a}{b}"));
  });

  it("ignora \\left y \\right", () => {
    expect(normalizeLatex("\\left(x\\right)")).toBe(normalizeLatex("(x)"));
  });

  it("unifica la multiplicación explícita con la yuxtaposición", () => {
    expect(normalizeLatex("4 \\cdot a \\cdot c")).toBe(normalizeLatex("4ac"));
    expect(normalizeLatex("a \\times b")).toBe(normalizeLatex("ab"));
  });

  it("ignora las macros de espaciado", () => {
    expect(normalizeLatex("a\\,b")).toBe(normalizeLatex("ab"));
    expect(normalizeLatex("a\\;b")).toBe("ab");
  });

  it("quita llaves redundantes en super/subíndices de un solo token", () => {
    expect(normalizeLatex("x^{2}")).toBe(normalizeLatex("x^2"));
    expect(normalizeLatex("a_{i}")).toBe(normalizeLatex("a_i"));
  });

  it("quita los delimitadores $...$ envolventes", () => {
    expect(normalizeLatex("$x^2$")).toBe(normalizeLatex("x^2"));
  });

  it("distingue fórmulas realmente distintas", () => {
    expect(normalizeLatex("a^2+b^2")).not.toBe(normalizeLatex("a^2-b^2"));
    expect(normalizeLatex("\\frac{a}{b}")).not.toBe(normalizeLatex("\\frac{b}{a}"));
  });
});
