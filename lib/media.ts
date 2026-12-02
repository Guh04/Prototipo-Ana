import "server-only";
import { nowSeconds, sign, verify } from "@/lib/crypto";

/**
 * Organização dos arquivos no armazenamento (R2):
 *   capas/<id-do-evento>-<aleatório>.jpg            → capa (pública, aparece antes do código)
 *   eventos/<id-do-evento>/videos/<id>.mp4           → vídeo (privado)
 *   eventos/<id-do-evento>/posters/<id>.jpg          → miniatura (privada)
 *
 * Arquivos privados só abrem com um link assinado que expira.
 * O site entrega os arquivos pela rota /m/... (app/m/[...key]/route.ts).
 */

const LINK_HOURS = 6;

export const keys = {
  cover: (eventId: string, ext = "jpg") => `capas/${eventId}-${crypto.randomUUID().slice(0, 8)}.${ext}`,
  video: (eventId: string, videoId: string, ext: string) => `eventos/${eventId}/videos/${videoId}.${ext}`,
  poster: (eventId: string, videoId: string) => `eventos/${eventId}/posters/${videoId}.jpg`,
  eventPrefix: (eventId: string) => `eventos/${eventId}/`,
};

export function isPublicKey(key: string) {
  return key.startsWith("capas/");
}

function encodeKey(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

/** Link público (só para capas). */
export function publicMediaUrl(key: string) {
  return `/m/${encodeKey(key)}`;
}

/**
 * Link temporário para um arquivo privado.
 * A validade é arredondada para a hora cheia: assim o link fica igual por um tempo
 * e o navegador consegue reaproveitar o que já baixou.
 */
export async function signedMediaUrl(key: string, downloadName?: string) {
  const exp = Math.ceil((nowSeconds() + LINK_HOURS * 3600) / 3600) * 3600;
  const s = await sign(`m:${key}:${exp}`);
  const params = new URLSearchParams({ e: String(exp), s });
  if (downloadName) params.set("d", downloadName);
  return `/m/${encodeKey(key)}?${params}`;
}

export async function verifyMediaSignature(key: string, exp: string | null, sig: string | null) {
  if (!exp || !sig) return false;
  const e = Number(exp);
  if (!Number.isFinite(e) || e < nowSeconds()) return false;
  return verify(`m:${key}:${e}`, sig);
}

export function extensionFor(fileName: string, contentType: string) {
  const fromName = fileName.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,4}$/.test(fromName)) return fromName;
  if (contentType.includes("quicktime")) return "mov";
  if (contentType === "video/webm") return "webm";
  if (contentType === "image/jpeg") return "jpg";
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  return "mp4";
}
