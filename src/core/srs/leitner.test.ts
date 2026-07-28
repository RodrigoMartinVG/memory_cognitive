import { describe, expect, it } from "vitest";
import {
  BOX_INTERVALS_MS,
  MAX_BOX_LEVEL,
  estimatedRetention,
  retentionHistory,
  initStats,
  isDue,
  memoryHealth,
  recordResult,
  reviewPriority,
} from "./leitner.ts";

const T0 = 1_000_000_000_000; // instante base arbitrario

describe("recordResult", () => {
  it("acertar sube una caja y agenda el próximo repaso", () => {
    const s = recordResult(initStats("e"), true, T0);
    expect(s.boxLevel).toBe(1);
    expect(s.successStreak).toBe(1);
    expect(s.failures).toBe(0);
    expect(s.lastReviewed).toBe(T0);
    expect(s.dueAt).toBe(T0 + BOX_INTERVALS_MS[1]!);
  });

  it("fallar reinicia a la caja 0 y cuenta el error", () => {
    let s = initStats("e");
    s = recordResult(s, true, T0);
    s = recordResult(s, true, T0);
    s = recordResult(s, false, T0);
    expect(s.boxLevel).toBe(0);
    expect(s.successStreak).toBe(0);
    expect(s.failures).toBe(1);
  });

  it("no supera la caja máxima por muchos aciertos seguidos", () => {
    let s = initStats("e");
    for (let i = 0; i < 10; i++) s = recordResult(s, true, T0);
    expect(s.boxLevel).toBe(MAX_BOX_LEVEL);
    expect(s.successStreak).toBe(10);
  });

  it("timesCorrect es monótono: cuenta aciertos y no decrece al fallar", () => {
    let s = initStats("e");
    expect(s.timesCorrect).toBe(0);
    s = recordResult(s, true, T0);
    s = recordResult(s, true, T0);
    expect(s.timesCorrect).toBe(2);
    s = recordResult(s, false, T0);
    expect(s.timesCorrect).toBe(2); // no decrece
  });
});

describe("isDue", () => {
  it("un ejercicio nuevo siempre toca", () => {
    expect(isDue(initStats("e"), T0)).toBe(true);
  });

  it("tras acertar, no toca hasta cumplirse el intervalo", () => {
    const s = recordResult(initStats("e"), true, T0);
    expect(isDue(s, T0 + 1)).toBe(false);
    expect(isDue(s, T0 + BOX_INTERVALS_MS[1]!)).toBe(true);
  });
});

describe("reviewPriority", () => {
  it("más fallos aumentan la prioridad", () => {
    const base = { ...initStats("e"), lastReviewed: T0, dueAt: T0 };
    const pocos = reviewPriority({ ...base, failures: 1 }, 3, T0);
    const muchos = reviewPriority({ ...base, failures: 5 }, 3, T0);
    expect(muchos).toBeGreaterThan(pocos);
  });

  it("una racha más larga reduce la prioridad", () => {
    const base = { ...initStats("e"), failures: 3, lastReviewed: T0, dueAt: T0 };
    const rachaCorta = reviewPriority({ ...base, successStreak: 0 }, 3, T0);
    const rachaLarga = reviewPriority({ ...base, successStreak: 5 }, 3, T0);
    expect(rachaLarga).toBeLessThan(rachaCorta);
  });

  it("mayor retraso aumenta la prioridad", () => {
    const s = { ...initStats("e"), dueAt: T0 };
    const alDia = reviewPriority(s, 3, T0);
    const atrasado = reviewPriority(s, 3, T0 + 5 * 24 * 60 * 60 * 1000);
    expect(atrasado).toBeGreaterThan(alDia);
  });

  it("mayor dificultad manual aumenta la prioridad", () => {
    const s = { ...initStats("e"), dueAt: T0 };
    expect(reviewPriority(s, 5, T0)).toBeGreaterThan(reviewPriority(s, 1, T0));
  });
});

describe("memoryHealth", () => {
  it("un ejercicio nuevo es 'new'", () => {
    expect(memoryHealth(initStats("e"), T0).status).toBe("new");
  });

  it("recién acertado (no toca) es 'learning'", () => {
    const s = recordResult(initStats("e"), true, T0);
    expect(memoryHealth(s, T0 + 1).status).toBe("learning");
  });

  it("en la caja máxima y sin tocar repaso es 'mastered'", () => {
    let s = initStats("e");
    for (let i = 0; i < MAX_BOX_LEVEL; i++) s = recordResult(s, true, T0);
    expect(memoryHealth(s, T0 + 1).status).toBe("mastered");
    expect(memoryHealth(s, T0 + 1).strength).toBe(1);
  });

  it("cuando toca repasar es 'due'", () => {
    const s = recordResult(initStats("e"), true, T0);
    expect(memoryHealth(s, T0 + BOX_INTERVALS_MS[1]!).status).toBe("due");
  });
});

describe("estimatedRetention", () => {
  it("un ejercicio nuevo tiene retención 0", () => {
    expect(estimatedRetention(initStats("e"), T0)).toBe(0);
  });

  it("justo tras repasar la retención es máxima (~1) y decae con el tiempo", () => {
    const s = recordResult(initStats("e"), true, T0);
    expect(estimatedRetention(s, T0)).toBeCloseTo(1, 5);
    const later = estimatedRetention(s, T0 + BOX_INTERVALS_MS[1]!);
    expect(later).toBeLessThan(1);
    expect(later).toBeGreaterThan(0);
  });
});

describe("retentionHistory", () => {
  const DAY = 24 * 60 * 60 * 1000;

  it("está vacío sin historial", () => {
    expect(retentionHistory(initStats("e"), T0)).toEqual([]);
  });

  it("registra cada repaso y produce saltos a 1 (refuerzo)", () => {
    let s = initStats("e");
    s = recordResult(s, true, T0);
    s = recordResult(s, true, T0 + 2 * DAY);
    expect(s.history).toHaveLength(2);
    const pts = retentionHistory(s, T0 + 3 * DAY);
    // Cada segmento arranca en r≈1 (inicio = momento del repaso).
    expect(pts[0]!.r).toBeCloseTo(1, 5);
    // La retención en cualquier punto está en (0, 1].
    for (const p of pts) {
      expect(p.r).toBeGreaterThan(0);
      expect(p.r).toBeLessThanOrEqual(1.0001);
    }
  });
});
