/**
 * Porta de entrada do site na Cloudflare.
 * - fetch: os acessos normais ao site, atendidos pelo Next.js (gerado pelo build).
 * - scheduled: a tarefa diária (ver "triggers" no wrangler.jsonc) que apaga os vídeos
 *   das galerias vencidas, chamando a rota interna /api/cron/limpeza.
 *
 * Este arquivo fica fora da checagem do TypeScript (tsconfig.json → exclude), porque
 * importa um arquivo que só existe depois do build.
 */
import handler from "./.open-next/worker.js";

export default {
  fetch: handler.fetch,

  async scheduled(_controller, env, ctx) {
    const res = await handler.fetch(
      new Request("https://cron.interno/api/cron/limpeza", {
        method: "POST",
        headers: { "x-cron-key": env.SESSION_SECRET },
      }),
      env,
      ctx,
    );
    console.log("Limpeza diária:", res.status, await res.text());
  },
};
