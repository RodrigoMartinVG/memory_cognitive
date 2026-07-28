import { describe, expect, it } from "vitest";
import { parseInlineMath } from "./parseInlineMath.ts";

describe("parseInlineMath", () => {
  it("separa prosa de fragmentos matemáticos", () => {
    expect(parseInlineMath("Resuelve $2x = 4$ ahora")).toEqual([
      { kind: "text", value: "Resuelve " },
      { kind: "math", value: "2x = 4" },
      { kind: "text", value: " ahora" },
    ]);
  });

  it("trata una cadena sin delimitadores como texto", () => {
    expect(parseInlineMath("solo texto")).toEqual([{ kind: "text", value: "solo texto" }]);
  });

  it("trata una cadena totalmente matemática", () => {
    expect(parseInlineMath("$\\sin^2(x)$")).toEqual([{ kind: "math", value: "\\sin^2(x)" }]);
  });

  it("respeta el dólar escapado como literal", () => {
    expect(parseInlineMath("cuesta \\$5")).toEqual([{ kind: "text", value: "cuesta $5" }]);
  });

  it("no pierde contenido con un dólar sin cerrar", () => {
    expect(parseInlineMath("precio $5 sin cerrar")).toEqual([
      { kind: "text", value: "precio " },
      { kind: "text", value: "$5 sin cerrar" },
    ]);
  });

  it("no genera un segmento de texto vacío al empezar con matemáticas", () => {
    expect(parseInlineMath("$a$ y $b$")).toEqual([
      { kind: "math", value: "a" },
      { kind: "text", value: " y " },
      { kind: "math", value: "b" },
    ]);
  });

  it("distingue matemáticas en bloque ($$) de inline ($)", () => {
    expect(parseInlineMath("Como $a^2$ tenemos $$a^2 = 2b^2$$ y listo")).toEqual([
      { kind: "text", value: "Como " },
      { kind: "math", value: "a^2" },
      { kind: "text", value: " tenemos " },
      { kind: "mathblock", value: "a^2 = 2b^2" },
      { kind: "text", value: " y listo" },
    ]);
  });

  it("no pierde contenido con un bloque $$ sin cerrar", () => {
    expect(parseInlineMath("texto $$a = b")).toEqual([
      { kind: "text", value: "texto " },
      { kind: "text", value: "$$a = b" },
    ]);
  });
});
