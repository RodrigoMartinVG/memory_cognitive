import { useState } from "react";
import { Popover } from "@mantine/core";
import { MathFormula } from "./MathText.tsx";
import {
  MATH_SYMBOL_GROUPS,
  PRIMARY_SYMBOLS,
  symbolsByIds,
  type MathSymbol,
} from "./mathSymbols.ts";

/**
 * Barra de ayuda: una **fila compacta** con los símbolos principales (o los que
 * declare el ejercicio) y un botón "Más" que abre un **panel por categorías** con
 * todos. Es genérica: al pulsar un botón llama `onInsert(símbolo)` y quien la usa
 * decide cómo insertarlo según el modo activo. `onMouseDown` evita que el botón
 * robe el foco al campo, así el cursor se conserva donde estaba.
 */
export function MathToolbar({
  onInsert,
  disabled = false,
  primaryIds,
}: {
  readonly onInsert: (symbol: MathSymbol) => void;
  readonly disabled?: boolean;
  /** Ids de símbolos para la fila compacta (si el ejercicio los declara). */
  readonly primaryIds?: readonly string[];
}) {
  const [open, setOpen] = useState(false);
  const row = primaryIds && primaryIds.length > 0 ? symbolsByIds(primaryIds) : PRIMARY_SYMBOLS;

  return (
    <div className="math-toolbar">
      {row.map((symbol) => (
        <SymbolButton key={symbol.id} symbol={symbol} disabled={disabled} onInsert={onInsert} />
      ))}

      <Popover opened={open} onChange={setOpen} position="bottom-end" withArrow shadow="md" trapFocus={false}>
        <Popover.Target>
          <button
            type="button"
            className="math-toolbar-btn math-toolbar-more"
            title="Más símbolos"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen((o) => !o)}
          >
            ⋯
          </button>
        </Popover.Target>
        <Popover.Dropdown>
          <div className="math-panel">
            {MATH_SYMBOL_GROUPS.map((group) => (
              <div key={group.title} className="math-panel-group">
                <div className="math-panel-title">{group.title}</div>
                <div className="math-panel-grid">
                  {group.symbols.map((symbol) => (
                    <SymbolButton key={symbol.id} symbol={symbol} disabled={disabled} onInsert={onInsert} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}

function SymbolButton({
  symbol,
  disabled,
  onInsert,
}: {
  readonly symbol: MathSymbol;
  readonly disabled: boolean;
  readonly onInsert: (symbol: MathSymbol) => void;
}) {
  return (
    <button
      type="button"
      className="math-toolbar-btn"
      title={symbol.title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onInsert(symbol)}
    >
      <MathFormula latex={symbol.display} />
    </button>
  );
}
