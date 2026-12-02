import type { NextRequest } from "next/server";
import { cf } from "@/lib/cf";
import { safeEqual } from "@/lib/crypto";
import { purgeExpiredEvents } from "@/lib/retention";

/**
 * Limpeza das galerias vencidas, chamada todo dia pela tarefa agendada (custom-worker.ts).
 * Só aceita chamadas com a chave secreta do site no cabeçalho x-cron-key.
 */
export async function POST(request: NextRequest) {
  const { SESSION_SECRET } = await cf();
  const key = request.headers.get("x-cron-key") ?? "";
  if (!SESSION_SECRET || !safeEqual(key, SESSION_SECRET)) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const purged = await purgeExpiredEvents();
  return Response.json({ ok: true, purged });
}
