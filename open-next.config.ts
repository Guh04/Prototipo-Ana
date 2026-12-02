import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Todas as páginas são dinâmicas (leem do banco), então não precisamos de cache extra.
export default defineCloudflareConfig({});
