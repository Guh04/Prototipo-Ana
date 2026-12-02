import "server-only";
import { cookies } from "next/headers";
import type { EventRow } from "@/lib/db";
import { nowSeconds, sign, verify } from "@/lib/crypto";

/**
 * Acesso do cliente à galeria.
 * Quando ele digita o código certo, recebe um cookie ASSINADO (não dá para falsificar).
 * Se a storymaker trocar o código no painel, os acessos antigos deixam de valer.
 */
const ACCESS_DAYS = 90;

function cookieName(event: EventRow) {
  return `vds_g_${event.id.slice(0, 8)}`;
}

function payload(event: EventRow, exp: number) {
  return `g:${event.id}:${normalizeCode(event.access_code)}:${exp}`;
}

export function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function codeMatches(event: EventRow, code: string) {
  return normalizeCode(code) === normalizeCode(event.access_code);
}

/** Grava o cookie de acesso (só funciona em Server Actions e Route Handlers). */
export async function grantAccess(event: EventRow) {
  const exp = nowSeconds() + ACCESS_DAYS * 86400;
  (await cookies()).set(cookieName(event), `${exp}.${await sign(payload(event, exp))}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ACCESS_DAYS * 86400,
  });
}

export async function hasAccess(event: EventRow) {
  const value = (await cookies()).get(cookieName(event))?.value;
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < nowSeconds()) return false;
  return verify(payload(event, Number(exp)), sig);
}
