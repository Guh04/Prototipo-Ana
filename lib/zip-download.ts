/**
 * Download de vários arquivos de uma vez, no NAVEGADOR (usado pelo "Baixar todos"
 * da galeria e pelo backup do painel).
 */

export type DownloadFile = { name: string; url: string; size: number };

export type Part = { index: number; first: number; last: number; files: DownloadFile[]; size: number };

/** Separa os arquivos em partes de até `limit` bytes, para não travar o aparelho. */
export function splitIntoParts(files: DownloadFile[], limit: number): Part[] {
  const parts: Part[] = [];
  let current: Part | null = null;
  files.forEach((f, i) => {
    if (!current || (current.size + f.size > limit && current.files.length > 0)) {
      current = { index: parts.length + 1, first: i + 1, last: i + 1, files: [], size: 0 };
      parts.push(current);
    }
    current.files.push(f);
    current.size += f.size;
    current.last = i + 1;
  });
  return parts;
}

/** Baixa os arquivos de uma parte, junta num .zip e entrega para o navegador salvar. */
export async function zipAndSave(files: DownloadFile[], zipName: string, onProgress: (done: number) => void) {
  const { zipSync } = await import("fflate");
  const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
  let done = 0;
  for (const f of files) {
    const res = await fetch(f.url);
    if (!res.ok) throw new Error(`Falha ao baixar ${f.name}`);
    entries[f.name] = [new Uint8Array(await res.arrayBuffer()), { level: 0 }];
    onProgress(++done);
  }
  const zipped = zipSync(entries);
  const url = URL.createObjectURL(new Blob([zipped as BlobPart], { type: "application/zip" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---------------- Salvar direto numa pasta (Chrome/Edge no computador) ----------------

type WritableStream = { write(data: BufferSource | Blob): Promise<void>; close(): Promise<void> };
type FileHandle = { createWritable(): Promise<WritableStream> };
type DirHandle = {
  getDirectoryHandle(name: string, opts: { create: boolean }): Promise<DirHandle>;
  getFileHandle(name: string, opts: { create: boolean }): Promise<FileHandle>;
};
type WindowWithPicker = Window & { showDirectoryPicker?: (opts?: { mode?: "readwrite" }) => Promise<DirHandle> };

/** O navegador permite escolher uma pasta e salvar os arquivos direto nela? */
export function canSaveToFolder() {
  return typeof window !== "undefined" && typeof (window as WindowWithPicker).showDirectoryPicker === "function";
}

/**
 * Pede para a pessoa escolher uma pasta e salva os arquivos numa subpasta `folderName`,
 * um por um, direto no disco (sem .zip e sem ocupar a memória do navegador).
 * Retorna false se a pessoa cancelar a escolha da pasta.
 */
export async function saveToFolder(files: DownloadFile[], folderName: string, onProgress: (done: number) => void) {
  let root: DirHandle;
  try {
    root = await (window as WindowWithPicker).showDirectoryPicker!({ mode: "readwrite" });
  } catch {
    return false; // cancelou
  }
  const dir = await root.getDirectoryHandle(folderName, { create: true });
  let done = 0;
  for (const f of files) {
    const res = await fetch(f.url);
    if (!res.ok || !res.body) throw new Error(`Falha ao baixar ${f.name}`);
    const out = await (await dir.getFileHandle(f.name, { create: true })).createWritable();
    const reader = res.body.getReader();
    for (;;) {
      const { done: end, value } = await reader.read();
      if (end) break;
      await out.write(value);
    }
    await out.close();
    onProgress(++done);
  }
  return true;
}
