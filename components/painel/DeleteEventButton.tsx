"use client";

import { useTransition } from "react";
import { deleteEvent } from "@/app/painel/actions";

export function DeleteEventButton({ id, title, videoCount }: { id: string; title: string; videoCount: number }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        const ok = confirm(
          `Excluir "${title}" e ${videoCount} foto(s) e vídeo(s)?\n\nO link do cliente para de funcionar e os arquivos são apagados. Isso não pode ser desfeito.`,
        );
        if (ok) startTransition(() => deleteEvent(id));
      }}
      className="rounded-full border border-[#e3c2b6] px-5 py-2.5 text-sm text-[#8a3f2b] transition hover:bg-[#f6e3dc] disabled:opacity-60"
    >
      {pending ? "Excluindo…" : "Excluir evento"}
    </button>
  );
}
