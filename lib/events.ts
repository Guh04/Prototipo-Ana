import "server-only";
import type { EventRow, MediaKind, VideoRow } from "@/lib/db";
import { publicMediaUrl, signedMediaUrl } from "@/lib/media";
import { expiryInfo, formatDateLong, slugify, type ExpiryInfo } from "@/lib/format";

/** Um item da galeria (vídeo ou foto) na versão que pode ir para o navegador do cliente. */
export type PublicVideo = {
  id: string;
  kind: MediaKind;
  title: string;
  src: string;
  downloadUrl: string;
  poster: string | null;
  downloadName: string;
  size: number;
  /** largura ÷ altura (ex.: 0,5625 para 9:16). Usado pelo mosaico. */
  ratio: number;
};

/** Versão do evento que pode ir para o navegador do cliente (sem o código de acesso). */
export type PublicEvent = {
  slug: string;
  title: string;
  type: string;
  dateLabel: string;
  location: string;
  cover: string | null;
  /** Vídeo que roda ao fundo da capa (só depois do código). */
  coverVideo: { src: string; poster: string | null } | null;
  expiry: ExpiryInfo;
  videos: PublicVideo[];
};

const STORY_RATIO = 9 / 16;

function ratioOf(v: VideoRow) {
  if (!v.width || !v.height) return STORY_RATIO;
  // limita formatos extremos (panorâmicas, prints longos) para o mosaico não ficar estranho
  return Math.min(2, Math.max(0.4, v.width / v.height));
}

export function formatEventDate(date: string) {
  return formatDateLong(date);
}

export { slugify };

export function coverUrl(event: EventRow) {
  return event.cover_key ? publicMediaUrl(event.cover_key) : null;
}

export async function toPublicEvent(event: EventRow, videos: VideoRow[]): Promise<PublicEvent> {
  const items: PublicVideo[] = await Promise.all(
    videos.map(async (v, i) => {
      const ext = v.file_key.split(".").pop() || (v.kind === "photo" ? "jpg" : "mp4");
      const n = String(i + 1).padStart(2, "0");
      const fallback = v.kind === "photo" ? "foto" : "story";
      const downloadName = `${event.slug}-${n}-${slugify(v.title) || fallback}.${ext}`;
      return {
        id: v.id,
        kind: v.kind,
        title: v.title,
        src: await signedMediaUrl(v.file_key),
        downloadUrl: await signedMediaUrl(v.file_key, downloadName),
        poster: v.poster_key ? await signedMediaUrl(v.poster_key) : null,
        downloadName,
        size: v.size,
        ratio: ratioOf(v),
      };
    }),
  );

  const cover = items.find((it) => it.id === event.cover_video_id && it.kind === "video");

  return {
    slug: event.slug,
    title: event.title,
    type: event.type,
    dateLabel: formatEventDate(event.date),
    location: event.location,
    cover: coverUrl(event),
    coverVideo: cover ? { src: cover.src, poster: cover.poster } : null,
    expiry: expiryInfo(event.expires_at),
    videos: items,
  };
}
