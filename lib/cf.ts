import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Acesso aos recursos da Cloudflare:
 * - env.DB     → banco de dados D1
 * - env.MEDIA  → armazenamento R2 (vídeos, miniaturas, capas)
 * - env.ADMIN_PASSWORD / env.SESSION_SECRET → segredos
 * No computador, tudo isso é simulado pelo Wrangler (pasta .wrangler/).
 */
export async function cf() {
  const { env } = await getCloudflareContext({ async: true });
  return env;
}
