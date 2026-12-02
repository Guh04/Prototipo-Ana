"use client";

import { useCallback, useMemo, useState } from "react";
import type { PublicEvent, PublicVideo } from "@/lib/events";
import { DownloadIcon } from "@/components/icons";
import { daysLeftLabel, formatDateLong, formatSize, mediaCountLabel } from "@/lib/format";
import { site } from "@/config/site";
import { StoryViewer } from "@/components/StoryViewer";
import { MediaMosaic } from "@/components/MediaMosaic";

/** Tamanho máximo de cada .zip montado no navegador (para não travar o celular). */
const PART_LIMIT = 200 * 1024 * 1024;

type Part = { index: number; first: number; last: number; videos: PublicVideo[]; size: number };

type ZipState =
  | { status: "idle" }
  | { status: "working"; part: number; done: number; total: number }
  | { status: "error"; part: number };

type Filter = "all" | "video" | "photo";

function splitIntoParts(videos: PublicVideo[]): Part[] {
  const parts: Part[] = [];
  let current: Part | null = null;
  videos.forEach((v, i) => {
    if (!current || (current.size + v.size > PART_LIMIT && current.videos.length > 0)) {
      current = { index: parts.length + 1, first: i + 1, last: i + 1, videos: [], size: 0 };
      parts.push(current);
    }
    current.videos.push(v);
    current.size += v.size;
    current.last = i + 1;
  });
  return parts;
}

export function Gallery({ event }: { event: PublicEvent }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [zip, setZip] = useState<ZipState>({ status: "idle" });
  const [showParts, setShowParts] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const closeViewer = useCallback(() => setOpenIndex(null), []);

  const videoCount = event.videos.filter((v) => v.kind === "video").length;
  const photoCount = event.videos.length - videoCount;
  const hasBoth = videoCount > 0 && photoCount > 0;

  // O filtro muda o que aparece no mosaico e no modo stories; o "Baixar todos" baixa tudo
  const visible = useMemo(
    () => (filter === "all" ? event.videos : event.videos.filter((v) => v.kind === filter)),
    [event.videos, filter],
  );

  const parts = useMemo(() => splitIntoParts(event.videos), [event.videos]);
  const totalSize = parts.reduce((s, p) => s + p.size, 0);
  const busy = zip.status === "working";

  /** Junta os arquivos de uma parte num .zip, dentro do próprio navegador. */
  async function downloadPart(part: Part) {
    if (busy) return;
    const total = part.videos.length;
    setZip({ status: "working", part: part.index, done: 0, total });
    try {
      const { zipSync } = await import("fflate");
      const files: Record<string, [Uint8Array, { level: 0 }]> = {};
      let done = 0;
      for (const v of part.videos) {
        const res = await fetch(v.src);
        if (!res.ok) throw new Error(`Falha ao baixar ${v.title}`);
        files[v.downloadName] = [new Uint8Array(await res.arrayBuffer()), { level: 0 }];
        done += 1;
        setZip({ status: "working", part: part.index, done, total });
      }
      const zipped = zipSync(files);
      const url = URL.createObjectURL(new Blob([zipped as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = parts.length > 1 ? `${event.slug}-parte-${part.index}.zip` : `${event.slug}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setZip({ status: "idle" });
    } catch (err) {
      console.error(err);
      setZip({ status: "error", part: part.index });
    }
  }

  function onDownloadAll() {
    if (parts.length === 1) downloadPart(parts[0]);
    else setShowParts((s) => !s);
  }

  const mainLabel =
    parts.length === 1 && zip.status === "working"
      ? `Preparando ${zip.done}/${zip.total}`
      : parts.length === 1 && zip.status === "error"
        ? "Tentar de novo"
        : "Baixar todos";

  const filters: { key: Filter; label: string; n: number }[] = [
    { key: "all", label: "Tudo", n: event.videos.length },
    { key: "video", label: "Vídeos", n: videoCount },
    { key: "photo", label: "Fotos", n: photoCount },
  ];

  return (
    <section id="videos" className="mx-auto w-full max-w-7xl px-3 pb-20 sm:px-6">
      {/* Cabeçalho da seção, fica grudado no topo ao rolar */}
      <div className="sticky top-0 z-20 -mx-3 mb-4 border-b border-line/70 bg-ivory/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-serif text-2xl leading-none sm:text-3xl">A galeria</h2>
            <p className="mt-1 text-xs text-taupe">
              {mediaCountLabel(videoCount, photoCount)} · {formatSize(totalSize)}
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadAll}
            disabled={busy && parts.length === 1}
            aria-expanded={parts.length > 1 ? showParts : undefined}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm text-ivory transition hover:bg-champagne-dark disabled:cursor-wait disabled:opacity-80 sm:px-5"
          >
            <DownloadIcon className="size-4.5" />
            {mainLabel}
          </button>
        </div>

        {/* Filtro: só aparece quando há fotos e vídeos */}
        {hasBoth && (
          <div role="tablist" aria-label="Mostrar" className="mt-3 flex gap-1.5">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                  filter === f.key ? "bg-ink text-ivory" : "border border-line text-taupe hover:border-champagne hover:text-ink"
                }`}
              >
                {f.label} <span className="opacity-60">{f.n}</span>
              </button>
            ))}
          </div>
        )}

        {/* Eventos grandes: download em partes */}
        {parts.length > 1 && showParts && (
          <div className="mt-3 rounded-2xl border border-line bg-white/70 p-3">
            <p className="px-1 pb-2 text-xs leading-relaxed text-taupe">
              Para não pesar no celular, separamos os arquivos em {parts.length} partes. Baixe uma de cada vez.
            </p>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {parts.map((p) => {
                const working = zip.status === "working" && zip.part === p.index;
                const failed = zip.status === "error" && zip.part === p.index;
                return (
                  <li key={p.index}>
                    <button
                      type="button"
                      onClick={() => downloadPart(p)}
                      disabled={busy}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-ivory px-4 py-3 text-left text-sm transition hover:border-champagne disabled:opacity-60"
                    >
                      <span>
                        <span className="block font-medium">Parte {p.index}</span>
                        <span className="block text-xs text-taupe">
                          Itens {p.first}–{p.last} · {formatSize(p.size)}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-champagne-dark">
                        {working ? `${zip.done}/${zip.total}` : failed ? "Tentar de novo" : <DownloadIcon className="size-4.5" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Validade da galeria */}
      {event.expiry.kind === "active" &&
        (event.expiry.daysLeft <= site.expiryWarningDays ? (
          <p role="status" className="mb-4 rounded-2xl bg-[#f7ead2] px-4 py-3 text-sm leading-relaxed text-[#6b4a14]">
            <strong className="font-medium">
              {event.expiry.daysLeft === 0 ? "Hoje é o último dia!" : `Atenção: ${daysLeftLabel(event.expiry.daysLeft)}.`}
            </strong>{" "}
            As fotos e vídeos ficam disponíveis até {formatDateLong(event.expiry.date)}. Baixe agora para não perder.
          </p>
        ) : (
          <p className="mb-4 text-center text-xs text-taupe">
            Disponível até {formatDateLong(event.expiry.date)}. Baixe seus arquivos antes dessa data.
          </p>
        ))}

      {zip.status === "error" && (
        <p role="alert" className="mb-4 rounded-xl bg-sand px-4 py-3 text-sm text-taupe">
          Não foi possível preparar o arquivo agora. Verifique a conexão ou baixe os itens um a um.
        </p>
      )}

      <MediaMosaic key={filter} items={visible} onOpen={setOpenIndex} />

      {openIndex !== null && (
        <StoryViewer videos={visible} startIndex={openIndex} eventTitle={event.title} onClose={closeViewer} />
      )}
    </section>
  );
}
