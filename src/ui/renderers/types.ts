/**
 * Contrato común de los renderers. Cada renderer gestiona su interacción y
 * reporta su respuesta actual (o `null` si está incompleta) vía `onChange`. No
 * corrige ni muestra el botón "Comprobar": de eso se encarga el orquestador
 * (`ExercisePlayer`), lo que permite componer varios renderers dentro de un
 * `multi_part` bajo un único "Comprobar".
 */
import type { Exercise } from "../../core/format/index.ts";

export interface RendererProps<E extends Exercise> {
  readonly exercise: E;
  /** `true` una vez comprobada la respuesta: la interacción queda bloqueada. */
  readonly submitted: boolean;
  /** Reporta la respuesta actual del renderer, o `null` si aún no está completa. */
  readonly onChange: (answer: unknown) => void;
}
