import "server-only";
import { cf } from "@/lib/cf";

/**
 * Assinaturas digitais (HMAC-SHA256) usadas em:
 * - links temporários dos vídeos;
 * - cookie de acesso do cliente à galeria;
 * - cookie de login do painel.
 * Quem não conhece o SESSION_SECRET não consegue falsificar nenhum deles.
 */
const encoder = new TextEncoder();
let cachedKey: { secret: string; key: CryptoKey } | null = null;

async function hmacKey() {
  const { SESSION_SECRET } = await cf();
  if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET ausente ou curto demais (mínimo 32 caracteres).");
  }
  if (cachedKey?.secret !== SESSION_SECRET) {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(SESSION_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    cachedKey = { secret: SESSION_SECRET, key };
  }
  return cachedKey.key;
}

function toBase64Url(bytes: ArrayBuffer) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sign(payload: string) {
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(payload));
  return toBase64Url(sig).slice(0, 32);
}

/** Compara dois textos sem revelar, pelo tempo de resposta, onde está a diferença. */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verify(payload: string, signature: string) {
  return safeEqual(await sign(payload), signature);
}

export function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}
