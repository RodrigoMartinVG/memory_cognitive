import { useState } from "react";
import {
  Accordion,
  Alert,
  Button,
  Code,
  CopyButton,
  Divider,
  FileInput,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { addUploadedDeck, removeUploadedDeck } from "../library/deckStore.ts";
import type { LoadedDeck } from "../content/loadDecks.ts";
import type { ParseError } from "../core/format/index.ts";
import { AUTHORING_PROMPT } from "./authoringHelp.ts";

interface AddDeckModalProps {
  readonly opened: boolean;
  readonly onClose: () => void;
  /** Decks subidos actuales (para listar y borrar). */
  readonly uploaded: readonly LoadedDeck[];
  /** Se llama tras añadir o borrar, para que el padre recargue. */
  readonly onChanged: () => void;
}

/** Modal para añadir decks (archivo o pegar), gestionarlos y ver cómo crearlos. */
export function AddDeckModal({ opened, onClose, uploaded, onChanged }: AddDeckModalProps) {
  const [raw, setRaw] = useState("");
  const [errors, setErrors] = useState<readonly ParseError[] | null>(null);

  function reset(): void {
    setRaw("");
    setErrors(null);
  }

  async function handleFile(file: File | null): Promise<void> {
    if (!file) return;
    setRaw(await file.text());
    setErrors(null);
  }

  function handleAdd(): void {
    const result = addUploadedDeck(raw);
    if (result.ok) {
      reset();
      onChanged();
    } else {
      setErrors(result.errors);
    }
  }

  function handleRemove(key: string): void {
    removeUploadedDeck(key);
    onChanged();
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Añadir material" size="lg" centered>
      <Stack gap="md">
        <FileInput
          accept="application/json,.json"
          label="Cargar un archivo .json"
          placeholder="Selecciona un archivo"
          clearable
          onChange={handleFile}
        />

        <Textarea
          label="…o pega el JSON del deck"
          placeholder='{ "schema": "oda-puzzle/0.1", "title": "...", "exercises": [ ... ] }'
          autosize
          minRows={4}
          maxRows={12}
          value={raw}
          onChange={(e) => {
            setRaw(e.currentTarget.value);
            setErrors(null);
          }}
          styles={{ input: { fontFamily: "monospace", fontSize: "0.85rem" } }}
        />

        {errors && (
          <Alert color="red" title="El deck no es válido">
            <Stack gap={4}>
              {errors.slice(0, 8).map((err, i) => (
                <Text key={i} size="sm">
                  {err.path ? `${err.path}: ` : ""}
                  {err.message}
                </Text>
              ))}
            </Stack>
          </Alert>
        )}

        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cerrar
          </Button>
          <Button disabled={raw.trim().length === 0} onClick={handleAdd}>
            Añadir deck
          </Button>
        </Group>

        {uploaded.length > 0 && (
          <>
            <Divider label="Material subido" />
            <Stack gap="xs">
              {uploaded.map(({ key, deck }) => (
                <Group key={key} justify="space-between" wrap="nowrap">
                  <div style={{ minWidth: 0 }}>
                    <Text size="sm" fw={500} truncate>
                      {deck.title}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {deck.exercises.length} ejercicios
                      {deck.path ? ` · ${deck.path.join(" / ")}` : ""}
                    </Text>
                  </div>
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="red"
                    onClick={() => handleRemove(key)}
                  >
                    Borrar
                  </Button>
                </Group>
              ))}
            </Stack>
          </>
        )}

        <Accordion variant="contained">
          <Accordion.Item value="how">
            <Accordion.Control>¿Cómo crear un deck? (prompt para IA)</Accordion.Control>
            <Accordion.Panel>
              <Stack gap="sm">
                <Text size="sm" c="dimmed">
                  Copia este prompt, pégalo en tu IA y añade el tema al final. Devuelve un
                  JSON que puedes pegar arriba.
                </Text>
                <Group justify="flex-end">
                  <CopyButton value={AUTHORING_PROMPT}>
                    {({ copied, copy }) => (
                      <Button
                        size="compact-sm"
                        variant="light"
                        {...(copied ? { color: "green" } : {})}
                        onClick={copy}
                      >
                        {copied ? "¡Copiado!" : "Copiar prompt"}
                      </Button>
                    )}
                  </CopyButton>
                </Group>
                <Code block style={{ maxHeight: 220, overflow: "auto", fontSize: "0.75rem" }}>
                  {AUTHORING_PROMPT}
                </Code>
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Stack>
    </Modal>
  );
}
