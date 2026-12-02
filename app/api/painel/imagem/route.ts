import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { cf } from "@/lib/cf";
import { isAdmin } from "@/lib/auth";
import { getEventById, setEventCover } from "@/lib/db";
import { keys } from "@/lib/media";

/**
 * Envio de imagens (já redimensionadas no navegador, em JPEG):
 *   PUT ?tipo=miniatura&eventId=…&videoId=…   → miniatura de um vídeo
 *   PUT ?tipo=capa&eventId=…                  → capa do evento (substitui a anterior)
 */
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function PUT(request: NextRequest) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Sessão expirada. Entre de novo no painel." }, { status: 401 });
  }
  const params = request.nextUrl.searchParams;
  const tipo = params.get("tipo");
  const eventId = params.get("eventId") ?? "";
  const event = await getEventById(eventId);
  if (!event) return Response.json({ error: "Evento não encontrado." }, { status: 400 });

  const body = await request.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_IMAGE_BYTES) {
    return Response.json({ error: "Imagem vazia ou grande demais." }, { status: 400 });
  }
  const { MEDIA } = await cf();
  const httpMetadata = { contentType: "image/jpeg" };

  if (tipo === "miniatura") {
    const videoId = params.get("videoId") ?? "";
    if (!/^[0-9a-f-]{36}$/.test(videoId)) return Response.json({ error: "Vídeo inválido." }, { status: 400 });
    const key = keys.poster(eventId, videoId);
    await MEDIA.put(key, body, { httpMetadata });
    return Response.json({ key });
  }

  if (tipo === "capa") {
    const key = keys.cover(eventId);
    await MEDIA.put(key, body, { httpMetadata });
    if (event.cover_key) await MEDIA.delete(event.cover_key);
    await setEventCover(eventId, key);
    revalidatePath(`/painel/eventos/${eventId}`);
    revalidatePath(`/g/${event.slug}`);
    return Response.json({ key });
  }

  return Response.json({ error: "Tipo desconhecido." }, { status: 400 });
}
