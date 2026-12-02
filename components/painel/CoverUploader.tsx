"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resizeImage, sendWithProgress } from "@/lib/client-media";
import { removeCover } from "@/app/painel/actions";

export function CoverUploader({ eventId, cover }: { eventId: string; cover: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const blob = await resizeImage(file);
      await sendWithProgress("PUT", `/api/painel/imagem?tipo=capa&eventId=${eventId}`, blob);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar a capa.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative aspect-[4/5] w-36 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-sand to-champagne">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="Capa atual" className="size-full object-cover" />
        )}
        {(busy || pending) && (
          <div className="absolute inset-0 flex items-center justify-center bg-ivory/70 text-xs">Enviando…</div>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-sm text-taupe">
          Foto que aparece no topo da galeria e na tela do código. Prefira uma foto na vertical ou quadrada.
        </p>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer rounded-full bg-ink px-5 py-2.5 text-sm text-ivory transition hover:bg-champagne-dark">
            {cover ? "Trocar foto" : "Escolher foto"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
                e.target.value = "";
              }}
            />
          </label>
          {cover && (
            <button
              type="button"
              onClick={() => startTransition(() => removeCover(eventId))}
              className="rounded-full border border-line px-5 py-2.5 text-sm text-taupe transition hover:border-champagne hover:text-ink"
            >
              Remover
            </button>
          )}
        </div>
        {error && <p className="text-sm text-[#a2543f]">{error}</p>}
      </div>
    </div>
  );
}
