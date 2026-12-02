"use client";

import { useCallback, useMemo, useState } from "react";
import type { PublicEvent, PublicVideo } from "@/lib/events";
import { DownloadIcon, PlayIcon } from "@/components/icons";
import { count, daysLeftLabel, formatDateLong, formatSize } from "@/lib/format";
import { site } from "@/config/site";
import { StoryViewer } from "@/components/StoryViewer";

/** Tamanho máximo de cada .zip montado no navegador (para não travar o celular). */
const PART_LIMIT = 200 * 1024 * 1024;

type Part = { index: number; first: number; last: number; videos: PublicVideo[]; size: number };

type ZipState =
  | { status: "idle" }
  | { status: "working"; part: number; done: number; total: number }
  | { status: "error"; part: number };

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
  const closeViewer = useCallback(() => setOpenIndex(null), []);

  const parts = useMemo(() => splitIntoParts(event.videos), [event.videos]);
  const totalSize = parts.reduce((s, p) => s + p.size, 0);
  const busy = zip.status === "working";

  /** Junta os vídeos de uma parte num .zip, dentro do próprio navegador. */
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
      a.download = parts.length > 1 ? `${event.slug}-stories-parte-${part.index}.zip` : `${event.slug}-stories.zip`;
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

  return (
    <section id="videos" className="mx-auto w-full max-w-7xl px-3 pb-20 sm:px-6">
      {/* Cabeçalho da seção, fica grudado no topo ao rolar */}
      <div className="sticky top-0 z-20 -mx-3 mb-4 border-b border-line/70 bg-ivory/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl leading-none sm:text-3xl">Os stories</h2>
            <p className="mt-1 text-xs text-taupe">
              {count(event.videos.length, "vídeo", "vídeos")} · {formatSize(totalSize)} · toque para assistir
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

        {/* Eventos grandes: download em partes */}
        {parts.length > 1 && showParts && (
          <div className="mt-3 rounded-2xl border border-line bg-white/70 p-3">
            <p className="px-1 pb-2 text-xs leading-relaxed text-taupe">
              Para não pesar no celular, separamos os vídeos em {parts.length} partes. Baixe uma de cada vez.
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
                          Vídeos {p.first}–{p.last} · {formatSize(p.size)}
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
            Os vídeos ficam disponíveis até {formatDateLong(event.expiry.date)}. Baixe agora para não perder.
          </p>
        ) : (
          <p className="mb-4 text-center text-xs text-taupe">
            Disponível até {formatDateLong(event.expiry.date)}. Baixe seus vídeos antes dessa data.
          </p>
        ))}

      {zip.status === "error" && (
        <p role="alert" className="mb-4 rounded-xl bg-sand px-4 py-3 text-sm text-taupe">
          Não foi possível preparar o arquivo agora. Verifique a conexão ou baixe os vídeos um a um.
        </p>
      )}

      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {event.videos.map((video, i) => (
          <li key={video.id} className="fade-up relative" style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }}>
            <button
              type="button"
              onClick={() => setOpenIndex(i)}
              aria-label={`Assistir: ${video.title}`}
              className="group relative block aspect-[9/16] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-sand to-[#dccab2] text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-champagne"
            >
              {video.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={video.poster}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.04]"
                />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
              <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white backdrop-blur-sm transition duration-300 group-hover:scale-110 group-hover:bg-white/30">
                <PlayIcon className="ml-0.5 size-5" />
              </span>
              <span className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                <span className="block font-serif text-sm italic text-white/80">{String(i + 1).padStart(2, "0")}</span>
                <span className="block text-sm leading-snug text-white sm:text-[15px]">{video.title}</span>
              </span>
            </button>
            <a
              href={video.downloadUrl}
              download={video.downloadName}
              aria-label={`Baixar: ${video.title}`}
              title="Baixar vídeo"
              className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur transition hover:bg-white"
            >
              <DownloadIcon className="size-4.5" />
            </a>
          </li>
        ))}
      </ul>

      {openIndex !== null && (
        <StoryViewer
          videos={event.videos}
          startIndex={openIndex}
          eventTitle={event.title}
          onClose={closeViewer}
        />
      )}
    </section>
  );
}
