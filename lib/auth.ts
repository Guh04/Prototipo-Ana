import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cf } from "@/lib/cf";
import { nowSeconds, safeEqual, sign, verify } from "@/lib/crypto";

/**
 * Login do painel (uma única pessoa: a storymaker).
 * A senha fica no segredo ADMIN_PASSWORD. Ao entrar, ela recebe um cookie
 * assinado que vale por 30 dias.
 */
const COOKIE = "vds_painel";
const SESSION_DAYS = 30;

export async function checkPassword(password: string) {
  const { ADMIN_PASSWORD } = await cf();
  if (!ADMIN_PASSWORD) throw new Error("ADMIN_PASSWORD não configurada.");
  // Compara as assinaturas (tamanho fixo) para não vazar informação pelo tempo
  return safeEqual(await sign(`pw:${password}`), await sign(`pw:${ADMIN_PASSWORD}`));
}

export async function startAdminSession() {
  const exp = nowSeconds() + SESSION_DAYS * 86400;
  const value = `${exp}.${await sign(`admin:${exp}`)}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < nowSeconds()) return false;
  return verify(`admin:${exp}`, sig);
}

/** Use em páginas do painel: manda para o login se não estiver logada. */
export async function requireAdminPage() {
  if (!(await isAdmin())) redirect("/painel/entrar");
}

/** Use em ações e rotas do painel: interrompe se não estiver logada. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Não autorizado");
}
