import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { MathfieldElement } from "mathlive";
import "mathlive/static.css";

/**
 * Envoltorio React **controlado** del web component `<math-field>` de MathLive,
 * siguiendo la receta probada del proyecto `matex` para domar una librería
 * conflictiva:
 *  - CSS **estática** (`mathlive/static.css`) → sin carga dinámica de fuentes.
 *  - `soundsDirectory = null` → sin fetch de sonidos de teclado.
 *  - teclado virtual, menú y popover **desactivados**; chrome oculto por CSS.
 * Se crea el elemento de forma imperativa (no vía JSX) para control total; el
 * valor se sincroniza en un efecto aparte evitando bucles de realimentación.
 *
 * Se carga de forma diferida (lazy) desde `MathInput`, así que MathLive solo
 * entra en el bundle y se inicializa cuando el alumno elige el modo visual.
 */
MathfieldElement.soundsDirectory = null;

interface MathFieldProps {
  readonly value: string;
  readonly onChange: (latex: string) => void;
  readonly readOnly?: boolean;
}

/** Handle imperativo para insertar desde fuera (barra de símbolos). */
export interface MathFieldHandle {
  readonly insert: (latex: string) => void;
  readonly focus: () => void;
}

const MathField = forwardRef<MathFieldHandle, MathFieldProps>(function MathField(
  { value, onChange, readOnly = false },
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<MathfieldElement | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useImperativeHandle(
    ref,
    () => ({
      insert: (latex: string) => {
        const mf = fieldRef.current;
        if (!mf) return;
        mf.focus();
        mf.insert(latex);
      },
      focus: () => fieldRef.current?.focus(),
    }),
    [],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const mf = new MathfieldElement();
    // MathLive exige que el elemento esté montado en el DOM antes de configurarlo
    // (los setters como `menuItems` lanzan "Mathfield not mounted" si no lo está).
    host.appendChild(mf);

    mf.menuItems = [];
    mf.smartMode = false;
    // 'manual' = el teclado virtual nunca aparece solo (solo teclado físico).
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.popoverPolicy = "off";
    mf.className = "oda-mathfield";
    mf.readOnly = readOnly;
    mf.setValue(value, { silenceNotifications: true });

    const handleInput = (): void => onChangeRef.current(mf.getValue("latex"));
    mf.addEventListener("input", handleInput);
    fieldRef.current = mf;
    mf.focus();

    return () => {
      mf.removeEventListener("input", handleInput);
      mf.remove();
      fieldRef.current = null;
    };
    // Se monta una sola vez; `value`/`readOnly` se sincronizan en efectos aparte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const mf = fieldRef.current;
    if (mf && mf.getValue("latex") !== value) {
      mf.setValue(value, { silenceNotifications: true });
    }
  }, [value]);

  useEffect(() => {
    const mf = fieldRef.current;
    if (mf) mf.readOnly = readOnly;
  }, [readOnly]);

  return <div ref={hostRef} className="oda-mathfield-host" />;
});

export default MathField;
