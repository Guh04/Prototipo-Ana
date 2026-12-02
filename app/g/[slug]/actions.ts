"use server";

import { revalidatePath } from "next/cache";
import { getEventBySlug } from "@/lib/db";
import { codeMatches, grantAccess } from "@/lib/access";

export type UnlockState = { error?: string };

/** Confere o código digitado pelo cliente e, se estiver certo, libera a galeria. */
export async function unlockGallery(
  slug: string,
  _prev: UnlockState,
  formData: FormData,
): Promise<UnlockState> {
  const event = await getEventBySlug(slug);
  if (!event) return { error: "Galeria não encontrada." };

  const code = String(formData.get("code") ?? "");
  if (!code.trim()) return { error: "Digite o código que você recebeu." };
  if (!codeMatches(event, code)) {
    await new Promise((r) => setTimeout(r, 500)); // atrasa tentativas em série
    return { error: "Código incorreto. Confira a mensagem que você recebeu e tente de novo." };
  }

  await grantAccess(event);
  revalidatePath(`/g/${slug}`);
  return {};
}
