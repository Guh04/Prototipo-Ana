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

// No computador, simula o banco (D1) e o armazenamento (R2) da Cloudflare
initOpenNextCloudflareForDev();
