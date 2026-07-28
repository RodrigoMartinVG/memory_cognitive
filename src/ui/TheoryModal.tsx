import { Modal, Stack, Text, Title } from "@mantine/core";
import type { TheoryNote } from "../core/format/index.ts";
import { KatexBlock, MathText } from "./math/MathText.tsx";
import { FigureView } from "./FigureView.tsx";

interface TheoryModalProps {
  readonly opened: boolean;
  readonly onClose: () => void;
  readonly notes: readonly TheoryNote[];
}

/** Popup grande que muestra una o varias notas teóricas referenciadas. */
export function TheoryModal({ opened, onClose, notes }: TheoryModalProps) {
  return (
    <Modal opened={opened} onClose={onClose} title="Teoría" size="xl" centered>
      <Stack gap="xl">
        {notes.map((note) => (
          <TheoryNoteView key={note.id} note={note} />
        ))}
      </Stack>
    </Modal>
  );
}

/** Renderiza una nota teórica: título + bloques (encabezado, prosa, fórmula, gráfica). */
export function TheoryNoteView({ note }: { note: TheoryNote }) {
  return (
    <div>
      <Title order={3} mb="sm">
        {note.title}
      </Title>
      <Stack gap="sm">
        {note.body.map((block, i) => {
          if (block.kind === "heading") {
            return (
              <Title key={i} order={5} mt="xs">
                {block.text}
              </Title>
            );
          }
          if (block.kind === "math") {
            return <KatexBlock key={i} latex={block.content} />;
          }
          if (block.kind === "figure") {
            return <FigureView key={i} figure={block.figure} />;
          }
          return (
            <Text key={i}>
              <MathText>{block.content}</MathText>
            </Text>
          );
        })}
      </Stack>
    </div>
  );
}
