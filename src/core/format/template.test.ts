import { describe, expect, it } from "vitest";
import { extractSlotIds, hasSlotInsideMath, parseTemplate } from "./template.ts";

describe("parseTemplate", () => {
  it("separa texto estático de slots en orden", () => {
    expect(parseTemplate("[[left]] + [[right]] = 1")).toEqual([
      { kind: "slot", id: "left" },
      { kind: "text", value: " + " },
      { kind: "slot", id: "right" },
      { kind: "text", value: " = 1" },
    ]);
  });

  it("tolera espacios dentro de los delimitadores", () => {
    expect(extractSlotIds("[[  a  ]]-[[b]]")).toEqual(["a", "b"]);
  });

  it("trata una plantilla sin slots como texto puro", () => {
    expect(parseTemplate("2x = 4")).toEqual([{ kind: "text", value: "2x = 4" }]);
  });

  it("no produce segmentos de texto vacíos entre slots contiguos", () => {
    expect(parseTemplate("[[a]][[b]]")).toEqual([
      { kind: "slot", id: "a" },
      { kind: "slot", id: "b" },
    ]);
  });
});

describe("hasSlotInsideMath", () => {
  it("detecta un slot dentro de $...$", () => {
    expect(hasSlotInsideMath("$f(a) = [[x]]$ fin")).toBe(true);
    expect(hasSlotInsideMath("se cumple $[[x]] \\in H$")).toBe(true);
  });

  it("acepta slots fuera de las matemáticas", () => {
    expect(hasSlotInsideMath("[[a]] $+$ [[b]] $= 1$")).toBe(false);
    expect(hasSlotInsideMath("$f(a*b) =$ [[x]] para todos $a \\in G$")).toBe(false);
  });

  it("no confunde un dólar escapado con región matemática", () => {
    expect(hasSlotInsideMath("cuesta \\$5 el hueco [[x]]")).toBe(false);
  });
});
