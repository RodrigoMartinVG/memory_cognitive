import { createTheme, type MantineThemeOverride } from "@mantine/core";

/**
 * Tema base. Estética sobria y cálida ("hueso"): superficies claras en blanco
 * roto. El acento (`primaryColor`) es configurable en runtime; el resto hereda.
 */
export function makeTheme(primaryColor?: string): MantineThemeOverride {
  return createTheme({
    autoContrast: true,
    defaultRadius: "md",
    white: "#f7f4ee",
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    headings: { fontWeight: "600" },
    ...(primaryColor ? { primaryColor } : {}),
  });
}

export const theme = makeTheme();
