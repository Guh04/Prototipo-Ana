import "server-only";
import { cf } from "@/lib/cf";
import { listEventsToPurge, markEventPurged } from "@/lib/db";
import { keys } from "@/lib/media";
import { todayISO } from "@/lib/format";

/**
 * Validade das galerias: apaga os vídeos e miniaturas dos eventos vencidos para liberar espaço.
 * O evento em si (nome, data, capa) continua existindo, e o cliente vê "esta galeria expirou".
 *
 * Roda em dois momentos:
 * - todo dia de madrugada, pelo agendador da Cloudflare (custom-worker.ts → /api/cron/limpeza);
 * - sempre que a storymaker abre a lista de eventos no painel (garantia extra).
 */

/** Apaga do R2 todos os arquivos que começam com um prefixo (ex.: todos os vídeos de um evento). */
export async function deletePrefix(prefix: string) {
  const { MEDIA } = await cf();
  let cursor: string | undefined;
  let deleted = 0;
  do {
    const list = await MEDIA.list({ prefix, cursor, limit: 1000 });
    if (list.objects.length) {
      await MEDIA.delete(list.objects.map((o) => o.key));
      deleted += list.objects.length;
    }
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
  return deleted;
}

export async function purgeExpiredEvents(today = todayISO()) {
  const expired = await listEventsToPurge(today);
  const purged: { slug: string; files: number }[] = [];
  for (const event of expired) {
    const files = await deletePrefix(keys.eventPrefix(event.id));
    await markEventPurged(event.id);
    purged.push({ slug: event.slug, files });
  }
  return purged;
}
