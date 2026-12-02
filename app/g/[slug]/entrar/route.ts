import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { getEventBySlug } from "@/lib/db";
import { codeMatches, grantAccess } from "@/lib/access";

/**
 * Link com o código embutido, para mandar ao cliente numa mensagem só:
 *   /g/ana-e-pedro/entrar?codigo=ANAPEDRO
 * Se o código estiver certo, libera a galeria e abre direto.
 * Se estiver errado ou faltar, abre a tela que pede o código.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/g/[slug]/entrar">) {
  const { slug } = await ctx.params;
  const event = await getEventBySlug(slug);
  if (!event) redirect("/");

  const code = request.nextUrl.searchParams.get("codigo") ?? "";
  if (code && codeMatches(event, code)) await grantAccess(event);

  redirect(`/g/${slug}`);
}
