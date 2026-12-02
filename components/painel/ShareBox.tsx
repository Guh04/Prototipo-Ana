"use client";

import { useState, useSyncExternalStore } from "react";
import { site } from "@/config/site";
import { ChatIcon, PlayIcon } from "@/components/icons";

const subscribe = () => () => {};

/** Monta a mensagem para o cliente, com link que já entra na galeria. */
export function ShareBox({
  title,
  slug,
  code,
  expiresLabel,
}: {
  title: string;
  slug: string;
  code: string;
  expiresLabel: string | null;
}) {
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);

  const link = `${origin}/g/${slug}/entrar?codigo=${encodeURIComponent(code)}`;
  const message =
    `Oi! 🎉 Os stories de *${title}* estão prontos!\n\n` +
    `Assista e baixe aqui:\n${link}\n\n` +
    `Se o site pedir, o código de acesso é: *${code}*\n\n` +
    (expiresLabel ? `Os vídeos ficam disponíveis até *${expiresLabel}*. Baixe antes dessa data! 📥\n\n` : "") +
    `Com carinho, ${site.name} ✨`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // navegadores antigos: seleciona o texto para copiar manualmente
      const ta = document.createElement("textarea");
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="space-y-3">
      <pre className="whitespace-pre-wrap rounded-2xl bg-white/80 p-4 font-sans text-sm leading-relaxed text-ink/85">
        {message}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="rounded-full bg-ink px-5 py-2.5 text-sm text-ivory transition hover:bg-champagne-dark"
        >
          {copied ? "✓ Copiado!" : "Copiar mensagem"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm transition hover:border-champagne"
        >
          <ChatIcon className="size-4" /> Enviar pelo WhatsApp
        </a>
        <a
          href={`/g/${slug}/entrar?codigo=${encodeURIComponent(code)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm transition hover:border-champagne"
        >
          <PlayIcon className="size-3.5" /> Ver como o cliente
        </a>
      </div>
    </div>
  );
}
