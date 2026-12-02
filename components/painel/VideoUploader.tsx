"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  guessMediaType,
  isPhotoFile,
  postJson,
  readPhotoInfo,
  readVideoInfo,
  sendWithProgress,
} from "@/lib/client-media";
import { formatSize } from "@/lib/format";
import { DownloadIcon } from "@/components/icons";

const CHUNK = 10 * 1024 * 1024; // pedaços de 10 MB

type Status = "fila" | "preparando" | "enviando" | "finalizando" | "pronto" | "erro";
type Item = { id: string; file: File; status: Status; progress: number; error?: string; warning?: string };

const statusLabel: Record<Status, string> = {
  fila: "Na fila",
  preparando: "Preparando miniatura…",
  enviando: "Enviando",
  finalizando: "Finalizando…",
  pronto: "Pronto ✓",
  erro: "Erro",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function VideoUploader({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const queue = useRef<Item[]>([]);
  const running = useRef(false);

  const update = (id: string, patch: Partial<Item>) =>
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  const uploading = items.some((i) => !["pronto", "erro"].includes(i.status));

  // Avisa antes de fechar a página no meio de um envio
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  async function uploadOne(item: Item) {
    const { file } = item;
    const photo = isPhotoFile(file);
    const contentType = guessMediaType(file);
    if (contentType === "image/heic" || contentType === "image/heif") {
      throw new Error("Fotos HEIC não abrem em todos os aparelhos. Exporte como JPG e envie de novo.");
    }

    update(item.id, { status: "preparando" });
    const info = photo ? await readPhotoInfo(file) : await readVideoInfo(file);
    if (!info.poster) {
      update(item.id, {
        warning: photo
          ? "Não foi possível criar a miniatura desta foto. Ela será enviada assim mesmo."
          : "Este navegador não conseguiu abrir o vídeo para criar a miniatura. Ele será enviado, mas pode não tocar em todos os aparelhos. Prefira MP4.",
      });
    }

    const start = await postJson<{ videoId: string; key: string; uploadId: string }>("/api/painel/videos", {
      acao: "iniciar",
      eventId,
      fileName: file.name,
      contentType,
      size: file.size,
    });

    try {
      update(item.id, { status: "enviando", progress: 0 });
      const parts: unknown[] = [];
      let sent = 0;
      for (let n = 1, offset = 0; offset < file.size; n++, offset += CHUNK) {
        const chunk = file.slice(offset, Math.min(offset + CHUNK, file.size));
        const url = `/api/painel/videos?${new URLSearchParams({ key: start.key, uploadId: start.uploadId, parte: String(n) })}`;
        for (let attempt = 1; ; attempt++) {
          try {
            parts.push(
              await sendWithProgress("PUT", url, chunk, (loaded) =>
                update(item.id, { progress: (sent + loaded) / file.size }),
              ),
            );
            break;
          } catch (err) {
            if (attempt >= 3) throw err;
            await sleep(1500 * attempt); // internet oscilou: tenta o mesmo pedaço de novo
          }
        }
        sent += chunk.size;
      }

      update(item.id, { status: "finalizando", progress: 1 });
      let posterKey: string | null = null;
      if (info.poster) {
        const q = new URLSearchParams({ tipo: "miniatura", eventId, videoId: start.videoId });
        posterKey = (await sendWithProgress<{ key: string }>("PUT", `/api/painel/imagem?${q}`, info.poster)).key;
      }
      await postJson("/api/painel/videos", {
        acao: "concluir",
        eventId,
        videoId: start.videoId,
        key: start.key,
        uploadId: start.uploadId,
        parts,
        posterKey,
        duration: info.duration,
        width: info.width,
        height: info.height,
      });
      update(item.id, { status: "pronto" });
      router.refresh();
    } catch (err) {
      await postJson("/api/painel/videos", { acao: "cancelar", key: start.key, uploadId: start.uploadId }).catch(() => {});
      throw err;
    }
  }

  async function runQueue() {
    if (running.current) return;
    running.current = true;
    while (queue.current.length) {
      const item = queue.current.shift()!;
      try {
        await uploadOne(item);
      } catch (err) {
        update(item.id, { status: "erro", error: err instanceof Error ? err.message : "Falha no envio" });
      }
    }
    running.current = false;
  }

  function addFiles(files: FileList | File[]) {
    const videos = Array.from(files).filter(
      (f) => f.type.startsWith("video/") || /\.(mp4|mov|m4v|webm)$/i.test(f.name) || isPhotoFile(f),
    );
    if (!videos.length) return;
    // Identificador só para a fila na tela. (crypto.randomUUID não existe em http:// fora do localhost,
    // como ao testar pelo celular na rede Wi-Fi.)
    const newItems = videos.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      status: "fila" as Status,
      progress: 0,
    }));
    setItems((list) => [...list, ...newItems]);
    queue.current.push(...newItems);
    runQueue();
  }

  const done = items.filter((i) => i.status === "pronto").length;

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition ${
          dragging ? "border-champagne bg-champagne/10" : "border-line bg-white/60 hover:border-champagne/60"
        }`}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-ink text-ivory">
          <DownloadIcon className="size-5 rotate-180" />
        </span>
        <span className="font-serif text-2xl">Adicionar fotos e vídeos</span>
        <span className="text-sm text-taupe">Toque para escolher ou arraste os arquivos para cá. Pode escolher vários de uma vez.</span>
        <input
          type="file"
          accept="video/*,image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {items.length > 0 && (
        <div className="mt-4 rounded-3xl border border-line bg-white/70 p-4">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span>
              {done} de {items.length} enviados
            </span>
            {uploading && <span className="text-xs text-[#8a3f2b]">Não feche esta página até terminar</span>}
          </div>
          <ul className="space-y-3">
            {items.map((it) => (
              <li key={it.id} className="text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{it.file.name}</span>
                  <span
                    className={`shrink-0 text-xs ${it.status === "erro" ? "text-[#a2543f]" : it.status === "pronto" ? "text-champagne-dark" : "text-taupe"}`}
                  >
                    {it.status === "enviando" ? `${Math.round(it.progress * 100)}%` : statusLabel[it.status]} ·{" "}
                    {formatSize(it.file.size)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${it.status === "erro" ? "bg-[#c98a76]" : "bg-champagne"}`}
                    style={{ width: `${Math.round((it.status === "pronto" ? 1 : it.progress) * 100)}%` }}
                  />
                </div>
                {it.error && <p className="mt-1 text-xs text-[#a2543f]">{it.error}</p>}
                {it.warning && it.status !== "erro" && <p className="mt-1 text-xs text-taupe">{it.warning}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
