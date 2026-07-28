import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { makeTheme } from "../theme.ts";

const ACCENT_KEY = "oda:accent";
const DEFAULT_ACCENT = "blue";

/** Acentos disponibles (nombres de color de Mantine). */
export const ACCENTS = ["blue", "teal", "green", "grape", "violet", "orange", "red", "cyan"];

interface AccentContextValue {
  readonly accent: string;
  readonly setAccent: (accent: string) => void;
}

const AccentContext = createContext<AccentContextValue>({
  accent: DEFAULT_ACCENT,
  setAccent: () => {},
});

export const useAccent = (): AccentContextValue => useContext(AccentContext);

/**
 * Envuelve la app con Mantine y gestiona el color de acento configurable
 * (persistido en `localStorage`). Reemplaza al `MantineProvider` estático.
 */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const [accent, setAccentState] = useState<string>(() => {
    try {
      return localStorage.getItem(ACCENT_KEY) ?? DEFAULT_ACCENT;
    } catch {
      return DEFAULT_ACCENT;
    }
  });

  function setAccent(value: string): void {
    setAccentState(value);
    try {
      localStorage.setItem(ACCENT_KEY, value);
    } catch {
      // no fatal
    }
  }

  const theme = useMemo(() => makeTheme(accent), [accent]);

  return (
    <AccentContext.Provider value={{ accent, setAccent }}>
      <MantineProvider theme={theme} defaultColorScheme="auto">
        {children}
      </MantineProvider>
    </AccentContext.Provider>
  );
}
