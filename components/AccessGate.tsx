"use client";

import { useActionState } from "react";
import { unlockGallery, type UnlockState } from "@/app/g/[slug]/actions";
import { LockIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";

type Props = {
  slug: string;
  title: string;
  type: string;
  dateLabel: string;
  cover: string | null;
};

export function AccessGate({ slug, title, type, dateLabel, cover }: Props) {
  const [state, formAction, pending] = useActionState<UnlockState, FormData>(
    unlockGallery.bind(null, slug),
    {},
  );

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-sand via-[#eadcc8] to-[#d9c2a3] px-5 py-10">
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover blur-2xl" />
      )}
      <div className="absolute inset-0 bg-ivory/55" />

      <div className="fade-up relative w-full max-w-sm rounded-[2rem] border border-white/70 bg-ivory/90 px-7 pb-8 pt-9 text-center shadow-[0_30px_80px_-30px_rgba(60,40,20,0.35)] backdrop-blur-xl">
        <Logo className="text-xl" />
        <div className="shimmer-line mx-auto mt-6 h-px w-16" />

        <p className="eyebrow mt-6 text-champagne-dark">{type}</p>
        <h1 className="mt-2 font-serif text-4xl leading-tight">{title}</h1>
        <p className="mt-1 text-sm text-taupe">{dateLabel}</p>

        <form action={formAction} className="mt-8 space-y-3 text-left">
          <label htmlFor="code" className="flex items-center gap-1.5 text-xs text-taupe">
            <LockIcon className="size-3.5" />
            Código de acesso
          </label>
          <input
            id="code"
            name="code"
            required
            autoFocus
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="Digite seu código"
            aria-invalid={!!state.error}
            aria-describedby={state.error ? "code-error" : undefined}
            className="w-full rounded-2xl border border-line bg-white px-4 py-3.5 text-center text-lg uppercase tracking-[0.2em] outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-taupe/60 focus:border-champagne focus:ring-4 focus:ring-champagne/15"
          />
          {state.error && (
            <p id="code-error" role="alert" className="text-center text-sm text-[#a2543f]">
              {state.error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-2xl bg-ink py-3.5 text-sm tracking-wide text-ivory transition hover:bg-champagne-dark disabled:opacity-70"
          >
            {pending ? "Abrindo…" : "Abrir galeria"}
          </button>
        </form>

        <p className="mt-6 text-xs leading-relaxed text-taupe">
          O código está na mensagem que você recebeu junto com o link.
        </p>
      </div>
    </main>
  );
}
