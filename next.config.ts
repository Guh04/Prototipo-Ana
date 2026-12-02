import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Permite abrir o site de desenvolvimento pelo celular na mesma rede Wi-Fi
  // (endereços de rede local). Não afeta o site publicado.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// No computador, simula o banco (D1) e o armazenamento (R2) da Cloudflare.
// Os dados ficam FORA do projeto (../vemdestories-dados-locais): o simulador grava
// neles o tempo todo e, dentro do projeto, faria o Next recarregar a página sem parar.
// (ver scripts/dados-locais.mjs)
initOpenNextCloudflareForDev({ persist: { path: "../vemdestories-dados-locais/v3" } });
