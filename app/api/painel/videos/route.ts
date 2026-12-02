import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { cf } from "@/lib/cf";
import { isAdmin } from "@/lib/auth";
import { addVideo, getEventById } from "@/lib/db";
import { extensionFor, keys } from "@/lib/media";

/**
 * Envio de vídeos em pedaços (multipart), em 3 etapas:
 *   POST  { acao: "iniciar", eventId, fileName, contentType, size }  → { videoId, key, uploadId }
 *   PUT   ?key=…&uploadId=…&parte=N   (corpo = pedaço do arquivo)      → { partNumber, etag }
 *   POST  { acao: "concluir", eventId, videoId, key, uploadId, parts, posterKey, duration }
 *   POST  { acao: "cancelar", key, uploadId }
 * Cada pedaço tem até ~10 MB, abaixo do limite de 100 MB por requisição do plano gratuito.
 */
const MAX_VIDEO_BYTES = 4 * 1024 ** 3; // 4 GB por vídeo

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
    if (!contentType.startsWith("video/")) return bad("Esse arquivo não parece ser um vídeo.");
    if (!(size > 0 && size <= MAX_VIDEO_BYTES)) return bad("Vídeo vazio ou grande demais (limite de 4 GB).");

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
    const duration = Number(body.duration);
    const saved = await addVideo({
      id: videoId,
      event_id: eventId,
      file_key: key,
      poster_key: posterKey,
      content_type: obj.httpMetadata?.contentType || "video/mp4",
      size: obj.size,
      duration: Number.isFinite(duration) && duration > 0 ? duration : null,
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
