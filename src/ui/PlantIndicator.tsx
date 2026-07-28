import { Text } from "@mantine/core";
import type { MemoryHealth } from "../core/srs/index.ts";

/**
 * Indicador visual de consolidación como una **planta que crece**: refleja de un
 * vistazo cuán robusto está el recuerdo (brote → hojas → árbol → flor) o si se
 * está olvidando (se marchita). Mapea `MemoryHealth` (estado + fuerza) a una
 * etapa. Es puro presentacional; `plantFor` se puede testear aparte.
 */
const GROWTH = ["🌱", "🌿", "🪴", "🌳"] as const;

export function plantFor(health: MemoryHealth): { emoji: string; label: string } {
  if (health.status === "new") return { emoji: "🌱", label: "Recién plantado" };
  if (health.status === "due") return { emoji: "🥀", label: "Se está olvidando" };
  if (health.status === "mastered") return { emoji: "🌸", label: "En flor (dominado)" };
  // Aprendiendo: crece con la fuerza (caja de Leitner / máximo).
  const idx = Math.min(GROWTH.length - 1, Math.floor(health.strength * GROWTH.length));
  return { emoji: GROWTH[idx]!, label: "Creciendo" };
}

export function PlantIndicator({
  health,
  retention,
  size = "1.35rem",
}: {
  readonly health: MemoryHealth;
  /** Retención estimada 0..1 (para el tooltip). */
  readonly retention?: number;
  readonly size?: string;
}) {
  const { emoji, label } = plantFor(health);
  const title =
    retention !== undefined && health.status !== "new"
      ? `${label} · recuerdo ${Math.round(retention * 100)}%`
      : label;
  return (
    <Text component="span" fz={size} lh={1} title={title} aria-label={title} style={{ userSelect: "none" }}>
      {emoji}
    </Text>
  );
}
