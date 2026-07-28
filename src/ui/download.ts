import JSZip from "jszip";

/** Descarga un texto como archivo. */
export function downloadTextFile(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  triggerDownload(filename, url);
}

/** Empaqueta varios archivos en un ZIP y lo descarga. */
export async function downloadZip(
  zipName: string,
  files: readonly { readonly name: string; readonly content: string }[],
): Promise<void> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const file of files) {
    let name = file.name;
    while (used.has(name)) name = name.replace(/\.json$/, "") + "_.json";
    used.add(name);
    zip.file(name, file.content);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  triggerDownload(zipName, URL.createObjectURL(blob));
}

/** Convierte un texto en un nombre de archivo seguro. */
export function slug(text: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "deck";
}

function triggerDownload(filename: string, url: string): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
