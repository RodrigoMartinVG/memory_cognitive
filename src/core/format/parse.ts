/**
 * Punto de entrada para cargar contenido: validación de decks contra el
 * schema, devolviendo un resultado explícito (nunca lanza por datos inválidos).
 */
import { z } from "zod";
import { deckSchema, type Deck } from "./schema.ts";

export interface ParseError {
  readonly path: string;
  readonly message: string;
}

export type ParseResult =
  | { readonly ok: true; readonly deck: Deck }
  | { readonly ok: false; readonly errors: readonly ParseError[] };

/** Valida un objeto ya parseado de JSON contra el schema del deck. */
export function parseDeck(data: unknown): ParseResult {
  const result = deckSchema.safeParse(data);
  if (result.success) {
    return { ok: true, deck: result.data };
  }
  return { ok: false, errors: toParseErrors(result.error) };
}

/** Igual que `parseDeck`, pero partiendo de una cadena JSON cruda. */
export function parseDeckJson(json: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (error) {
    return {
      ok: false,
      errors: [{ path: "", message: `JSON inválido: ${(error as Error).message}` }],
    };
  }
  return parseDeck(data);
}

function toParseErrors(error: z.ZodError): ParseError[] {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}
