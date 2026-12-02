"use client";

import { useState, useTransition } from "react";
import { deleteVideo, renameVideo, reorderVideos, setCoverVideo } from "@/app/painel/actions";
import { formatDuration, formatSize } from "@/lib/format";
import { ChevronLeft, ChevronRight, CloseIcon, PhotoIcon, PlayIcon } from "@/components/icons";

export type ManagedVideo = {
  id: string;
  kind: "video" | "photo";
  title: string;
  src: string;
  poster: string | null;
  size: number;
  duration: number | null;
};

/** Lista de fotos e vídeos do evento no painel: renomear, reordenar, excluir e escolher a capa em vídeo. */
export function VideoManager({
  eventId,
  videos,
  coverVideoId,
}: {
  eventId: string;
  videos: ManagedVideo[];
  coverVideoId: string | null;
}) {
  const [order, setOrder] = useState(videos);
  const [cover, setCover] = useState(coverVideoId);
  const [pending, startTransition] = useTransition();

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
    startTransition(() => reorderVideos(eventId, next.map((v) => v.id)));
  }

  function remove(item: ManagedVideo) {
    const what = item.kind === "photo" ? "a foto" : "o vídeo";
    if (!confirm(`Excluir ${what} "${item.title}"? Isso não pode ser desfeito.`)) return;
    setOrder((list) => list.filter((v) => v.id !== item.id));
    if (cover === item.id) setCover(null);
    startTransition(() => deleteVideo(item.id));
  }

  function toggleCover(item: ManagedVideo) {
    const next = cover === item.id ? null : item.id;
    setCover(next);
    startTransition(() => setCoverVideo(eventId, next));
  }

  if (order.length === 0) {
    return <p className="rounded-3xl bg-white/60 p-6 text-center text-sm text-taupe">Nenhuma foto ou vídeo ainda.</p>;
  }

  return (
    <ol className={`space-y-2 transition-opacity ${pending ? "opacity-70" : ""}`}>
      {order.map((v, i) => {
        const isCover = cover === v.id;
        return (
          <li
            key={v.id}
            className={`flex items-center gap-3 rounded-2xl border bg-ivory p-2 pr-3 ${isCover ? "border-champagne" : "border-line"}`}
          >
            <a
              href={v.src}
              target="_blank"
              rel="noopener noreferrer"
              title={v.kind === "photo" ? "Ver foto" : "Assistir"}
              className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-sand to-champagne"
            >
              {v.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.poster} alt="" loading="lazy" className="size-full object-cover" />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/10 text-white">
                {v.kind === "photo" ? <PhotoIcon className="size-4" /> : <PlayIcon className="size-4" />}
              </span>
            </a>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-serif text-sm italic text-taupe">{String(i + 1).padStart(2, "0")}</span>
                <input
                  defaultValue={v.title}
                  aria-label={v.kind === "photo" ? "Nome da foto" : "Nome do vídeo"}
                  maxLength={80}
                  onBlur={(e) => {
                    const title = e.target.value.trim();
                    if (title && title !== v.title) startTransition(() => renameVideo(v.id, title));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  className="w-full min-w-0 rounded-lg border border-transparent bg-transparent px-1.5 py-1 outline-none transition hover:border-line focus:border-champagne focus:bg-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-8 pr-1.5 text-xs text-taupe">
                <span className="whitespace-nowrap">
                  {v.kind === "photo" ? "Foto" : "Vídeo"} · {formatSize(v.size)}
                  {v.duration ? ` · ${formatDuration(v.duration)}` : ""}
                </span>
                {v.kind === "video" && (
                  <button
                    type="button"
                    onClick={() => toggleCover(v)}
                    aria-pressed={isCover}
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 transition ${
                      isCover ? "bg-champagne text-ivory" : "border border-line hover:border-champagne hover:text-ink"
                    }`}
                  >
                    {isCover ? "✦ Capa da galeria" : "Usar como capa"}
                  </button>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label="Mover para cima"
                className="flex size-9 items-center justify-center rounded-full text-taupe transition hover:bg-sand hover:text-ink disabled:opacity-25"
              >
                <ChevronLeft className="size-4.5 rotate-90" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === order.length - 1}
                aria-label="Mover para baixo"
                className="flex size-9 items-center justify-center rounded-full text-taupe transition hover:bg-sand hover:text-ink disabled:opacity-25"
              >
                <ChevronRight className="size-4.5 rotate-90" />
              </button>
              <button
                type="button"
                onClick={() => remove(v)}
                aria-label={`Excluir ${v.title}`}
                className="flex size-9 items-center justify-center rounded-full text-taupe transition hover:bg-[#f6e3dc] hover:text-[#8a3f2b]"
              >
                <CloseIcon className="size-4.5" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
