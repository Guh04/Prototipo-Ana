"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { PublicVideo } from "@/lib/events";
import { DownloadIcon, PlayIcon } from "@/components/icons";

/** Quantas colunas o mosaico usa em cada largura de tela (celular → computador grande). */
const BREAKPOINTS: [string, number][] = [
  ["(min-width: 1280px)", 5],
  ["(min-width: 1024px)", 4],
  ["(min-width: 640px)", 3],
];

function subscribe(onChange: () => void) {
  const lists = BREAKPOINTS.map(([q]) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

function currentColumns() {
  for (const [query, n] of BREAKPOINTS) if (window.matchMedia(query).matches) return n;
  return 2;
}

/**
 * Mosaico de fotos e vídeos: cada item no seu formato original, sem cortes.
 * Os itens são colocados, na ordem do evento, sempre na coluna mais curta,
 * então a leitura segue da esquerda para a direita.
 */
export function MediaMosaic({ items, onOpen }: { items: PublicVideo[]; onOpen: (index: number) => void }) {
  const columnCount = useSyncExternalStore(subscribe, currentColumns, () => 2);

  const columns = useMemo(() => {
    const cols = Array.from({ length: columnCount }, () => ({ height: 0, entries: [] as { item: PublicVideo; index: number }[] }));
    items.forEach((item, index) => {
      let shortest = 0;
      for (let c = 1; c < cols.length; c++) if (cols[c].height < cols[shortest].height - 0.01) shortest = c;
      cols[shortest].entries.push({ item, index });
      cols[shortest].height += 1 / item.ratio;
    });
    return cols;
  }, [items, columnCount]);

  return (
    <div className="flex items-start gap-2 sm:gap-3">
      {columns.map((col, c) => (
        <ul key={c} className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
          {col.entries.map(({ item, index }) => (
            <MosaicTile key={item.id} item={item} index={index} onOpen={onOpen} />
          ))}
        </ul>
      ))}
    </div>
  );
}

function MosaicTile({ item, index, onOpen }: { item: PublicVideo; index: number; onOpen: (index: number) => void }) {
  const isVideo = item.kind === "video";
  return (
    <li className="fade-up relative" style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
      <button
        type="button"
        onClick={() => onOpen(index)}
        aria-label={`${isVideo ? "Assistir" : "Ver foto"}: ${item.title}`}
        style={{ aspectRatio: item.ratio }}
        className="group relative block w-full overflow-hidden rounded-xl bg-gradient-to-br from-sand to-[#dccab2] text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-champagne"
      >
        {item.poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.poster}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.03]"
          />
        )}
        <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/10" />

        {isVideo && (
          <>
            <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/55 to-transparent" />
            <span className="absolute left-2.5 top-2.5 flex size-8 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition group-hover:scale-110">
              <PlayIcon className="ml-0.5 size-3.5" />
            </span>
            <span className="absolute inset-x-0 bottom-0 p-2.5 text-[13px] leading-snug text-white sm:p-3 sm:text-sm">
              {item.title}
            </span>
          </>
        )}
      </button>

      <a
        href={item.downloadUrl}
        download={item.downloadName}
        aria-label={`Baixar: ${item.title}`}
        title={isVideo ? "Baixar vídeo" : "Baixar foto"}
        className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur transition hover:bg-white"
      >
        <DownloadIcon className="size-4" />
      </a>
    </li>
  );
}
