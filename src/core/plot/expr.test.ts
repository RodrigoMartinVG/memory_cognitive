import { describe, expect, it } from "vitest";
import { compileExpr } from "./expr.ts";

describe("compileExpr", () => {
  it("evalúa aritmética con precedencia y paréntesis", () => {
    expect(compileExpr("2 + 3 * 4")(0)).toBe(14);
    expect(compileExpr("(2 + 3) * 4")(0)).toBe(20);
    expect(compileExpr("10 / 2 - 3")(0)).toBe(2);
  });

  it("usa la variable x", () => {
    const f = compileExpr("x^2 / 4");
    expect(f(2)).toBe(1);
    expect(f(4)).toBe(4);
  });

  it("potencia asociativa por la derecha y unario", () => {
    expect(compileExpr("2^3^2")(0)).toBe(512); // 2^(3^2)
    expect(compileExpr("-x^2")(3)).toBe(-9); // -(x^2)
    expect(compileExpr("2^-1")(0)).toBe(0.5);
  });

  it("funciones y constantes", () => {
    expect(compileExpr("sin(0)")(0)).toBeCloseTo(0);
    expect(compileExpr("cos(pi)")(0)).toBeCloseTo(-1);
    expect(compileExpr("sqrt(x)")(9)).toBe(3);
    expect(compileExpr("ln(e)")(0)).toBeCloseTo(1);
  });

  it("lanza error ante sintaxis inválida o identificadores desconocidos", () => {
    expect(() => compileExpr("2 +")(0)).toThrow();
    expect(() => compileExpr("foo(x)")(0)).toThrow();
    expect(() => compileExpr("2 x")(0)).toThrow(); // sin operador explícito
  });
});
