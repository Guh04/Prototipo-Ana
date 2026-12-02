import type { NextRequest } from "next/server";
import { cf } from "@/lib/cf";
import { isPublicKey, verifyMediaSignature } from "@/lib/media";

/**
 * Entrega os arquivos guardados no R2.
 * - Capas: abertas para todos.
 * - Vídeos e miniaturas: só com link assinado e dentro da validade.
 * - Suporta "Range" (o navegador pede pedaços do vídeo ao avançar/voltar).
 * - Com ?d=nome.mp4, força o download com esse nome.
 */
async function handle(request: NextRequest, ctx: RouteContext<"/m/[...key]">, headOnly: boolean) {
  const { key: parts } = await ctx.params;
  const key = parts.map(decodeURIComponent).join("/");
  const url = request.nextUrl;

  const isPublic = isPublicKey(key);
  if (!isPublic && !(await verifyMediaSignature(key, url.searchParams.get("e"), url.searchParams.get("s")))) {
    return new Response("Link expirado ou inválido. Volte à galeria e tente de novo.", { status: 403 });
  }

  const { MEDIA } = await cf();
  const headers = new Headers();
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", isPublic ? "public, max-age=86400" : "private, max-age=3600");

  const download = url.searchParams.get("d");
  if (download) {
    const ascii = download.replace(/[^\w.\-]/g, "_");
    headers.set("content-disposition", `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(download)}`);
  }

  if (headOnly) {
    const head = await MEDIA.head(key);
    if (!head) return new Response(null, { status: 404 });
    head.writeHttpMetadata(headers);
    headers.set("etag", head.httpEtag);
    headers.set("content-length", String(head.size));
    return new Response(null, { status: 200, headers });
  }

  const hasRange = request.headers.has("range");
  const obj = await MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
  if (!obj) return new Response("Arquivo não encontrado.", { status: 404 });

  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);

  if (!("body" in obj)) {
    // O navegador já tem a versão mais recente
    return new Response(null, { status: 304, headers });
  }

  if (hasRange && obj.range) {
    const r = obj.range as { offset?: number; length?: number; suffix?: number };
    const offset = r.suffix !== undefined ? obj.size - r.suffix : (r.offset ?? 0);
    const length = r.suffix !== undefined ? r.suffix : (r.length ?? obj.size - offset);
    headers.set("content-range", `bytes ${offset}-${offset + length - 1}/${obj.size}`);
    headers.set("content-length", String(length));
    return new Response(obj.body, { status: 206, headers });
  }

  headers.set("content-length", String(obj.size));
  return new Response(obj.body, { status: 200, headers });
}

export async function GET(request: NextRequest, ctx: RouteContext<"/m/[...key]">) {
  return handle(request, ctx, false);
}

export async function HEAD(request: NextRequest, ctx: RouteContext<"/m/[...key]">) {
  return handle(request, ctx, true);
}
