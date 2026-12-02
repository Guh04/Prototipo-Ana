import "server-only";
import type { EventRow, VideoRow } from "@/lib/db";
import { publicMediaUrl, signedMediaUrl } from "@/lib/media";
import { slugify } from "@/lib/format";

/** Versão do evento que pode ir para o navegador do cliente (sem o código de acesso). */
export type PublicVideo = {
  id: string;
  title: string;
  src: string;
  downloadUrl: string;
  poster: string | null;
  downloadName: string;
  size: number;
};

export type PublicEvent = {
  slug: string;
  title: string;
  type: string;
  dateLabel: string;
  location: string;
  cover: string | null;
  videos: PublicVideo[];
};

export function formatEventDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export { slugify };

export function coverUrl(event: EventRow) {
  return event.cover_key ? publicMediaUrl(event.cover_key) : null;
}

export async function toPublicEvent(event: EventRow, videos: VideoRow[]): Promise<PublicEvent> {
  return {
    slug: event.slug,
    title: event.title,
    type: event.type,
    dateLabel: formatEventDate(event.date),
    location: event.location,
    cover: coverUrl(event),
    videos: await Promise.all(
      videos.map(async (v, i) => {
        const ext = v.file_key.split(".").pop() || "mp4";
        const n = String(i + 1).padStart(2, "0");
        const downloadName = `${event.slug}-${n}-${slugify(v.title) || "story"}.${ext}`;
        return {
          id: v.id,
          title: v.title,
          src: await signedMediaUrl(v.file_key),
          downloadUrl: await signedMediaUrl(v.file_key, downloadName),
          poster: v.poster_key ? await signedMediaUrl(v.poster_key) : null,
          downloadName,
          size: v.size,
        };
      }),
    ),
  };
}
