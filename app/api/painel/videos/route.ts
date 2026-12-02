import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { cf } from "@/lib/cf";
import { isAdmin } from "@/lib/auth";
import { addVideo, getEventById } from "@/lib/db";
import { extensionFor, keys } from "@/lib/media";

/**
 * Envio de vídeos E fotos em pedaços (multipart), em 3 etapas:
 *   POST  { acao: "iniciar", eventId, fileName, contentType, size }  → { videoId, key, uploadId }
 *   PUT   ?key=…&uploadId=…&parte=N   (corpo = pedaço do arquivo)      → { partNumber, etag }
 *   POST  { acao: "concluir", eventId, videoId, key, uploadId, parts, posterKey, duration, width, height }
 *   POST  { acao: "cancelar", key, uploadId }
 * Cada pedaço tem até ~10 MB, abaixo do limite de 100 MB por requisição do plano gratuito.
 * (Fotos usam o mesmo caminho; a pasta no R2 continua se chamando "videos".)
 */
const MAX_VIDEO_BYTES = 4 * 1024 ** 3; // 4 GB por vídeo
const MAX_PHOTO_BYTES = 50 * 1024 ** 2; // 50 MB por foto

// Formatos de foto que abrem em qualquer navegador (HEIC do iPhone, por exemplo, não abre no Chrome)
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function positiveInt(value: unknown) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n > 0 && n < 100_000 ? n : null;
}

function unauthorized() {
  return Response.json({ error: "Sessão expirada. Entre de novo no painel." }, { status: 401 });
}

function bad(message: string) {
  return Response.json({ error: message }, { status: 400 });
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await request.json()) as Record<string, unknown>;
  const { MEDIA } = await cf();

  if (body.acao === "iniciar") {
    const eventId = String(body.eventId ?? "");
    const fileName = String(body.fileName ?? "video.mp4");
    const contentType = String(body.contentType || "video/mp4");
    const size = Number(body.size ?? 0);
    if (!(await getEventById(eventId))) return bad("Evento não encontrado.");
    const isVideo = contentType.startsWith("video/");
    const isPhoto = PHOTO_TYPES.includes(contentType);
    if (contentType === "image/heic" || contentType === "image/heif") {
      return bad("Fotos HEIC não abrem em todos os aparelhos. Exporte como JPG e envie de novo.");
    }
    if (!isVideo && !isPhoto) return bad("Envie vídeos ou fotos (JPG, PNG ou WebP).");
    if (isVideo && !(size > 0 && size <= MAX_VIDEO_BYTES)) return bad("Vídeo vazio ou grande demais (limite de 4 GB).");
    if (isPhoto && !(size > 0 && size <= MAX_PHOTO_BYTES)) return bad("Foto vazia ou grande demais (limite de 50 MB).");

    const videoId = crypto.randomUUID();
    const key = keys.video(eventId, videoId, extensionFor(fileName, contentType));
    const upload = await MEDIA.createMultipartUpload(key, { httpMetadata: { contentType } });
    return Response.json({ videoId, key, uploadId: upload.uploadId });
  }

  if (body.acao === "concluir") {
    const eventId = String(body.eventId ?? "");
    const videoId = String(body.videoId ?? "");
    const key = String(body.key ?? "");
    const uploadId = String(body.uploadId ?? "");
    const parts = body.parts as R2UploadedPart[];
    const posterKey = body.posterKey ? String(body.posterKey) : null;
    if (!key.startsWith(`eventos/${eventId}/videos/${videoId}.`)) return bad("Envio inválido.");
    if (posterKey && posterKey !== keys.poster(eventId, videoId)) return bad("Miniatura inválida.");
    if (!Array.isArray(parts) || parts.length === 0) return bad("Nenhum pedaço recebido.");

    const obj = await MEDIA.resumeMultipartUpload(key, uploadId).complete(parts);
    const contentType = obj.httpMetadata?.contentType || "video/mp4";
    const kind = contentType.startsWith("image/") ? "photo" : "video";
    const duration = Number(body.duration);
    const saved = await addVideo({
      id: videoId,
      event_id: eventId,
      kind,
      file_key: key,
      poster_key: posterKey,
      content_type: contentType,
      size: obj.size,
      duration: kind === "video" && Number.isFinite(duration) && duration > 0 ? duration : null,
      width: positiveInt(body.width),
      height: positiveInt(body.height),
    });
    revalidatePath(`/painel/eventos/${eventId}`);
    return Response.json({ ok: true, ...saved });
  }

  if (body.acao === "cancelar") {
    const key = String(body.key ?? "");
    if (!key.startsWith("eventos/")) return bad("Envio inválido.");
    await MEDIA.resumeMultipartUpload(key, String(body.uploadId ?? "")).abort().catch(() => {});
    return Response.json({ ok: true });
  }

  return bad("Ação desconhecida.");
}

export async function PUT(request: NextRequest) {
  if (!(await isAdmin())) return unauthorized();
  const params = request.nextUrl.searchParams;
  const key = params.get("key") ?? "";
  const uploadId = params.get("uploadId") ?? "";
  const partNumber = Number(params.get("parte"));
  if (!key.startsWith("eventos/") || !uploadId) return bad("Envio inválido.");
  if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) return bad("Pedaço inválido.");

  const chunk = await request.arrayBuffer();
  if (chunk.byteLength === 0) return bad("Pedaço vazio.");
  const { MEDIA } = await cf();
  const part = await MEDIA.resumeMultipartUpload(key, uploadId).uploadPart(partNumber, chunk);
  return Response.json(part);
}
