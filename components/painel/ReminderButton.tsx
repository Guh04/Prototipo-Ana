"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/config/site";
import { daysLeftLabel } from "@/lib/format";
import { ChatIcon } from "@/components/icons";

const subscribe = () => () => {};

/**
 * Abre o WhatsApp com uma mensagem pronta lembrando o cliente do prazo da galeria.
 * Sem número definido: a storymaker escolhe o contato no próprio WhatsApp.
 */
export function ReminderButton({
  title,
  slug,
  code,
  expiresLabel,
  daysLeft,
  compact = false,
}: {
  title: string;
  slug: string;
  code: string;
  expiresLabel: string;
  daysLeft: number;
  compact?: boolean;
}) {
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const link = `${origin}/g/${slug}/entrar?codigo=${encodeURIComponent(code)}`;
  const when = daysLeft === 0 ? "só até hoje" : `só até *${expiresLabel}* (${daysLeftLabel(daysLeft)})`;
  const message =
    `Oi! 💛 Passando para lembrar: as fotos e os vídeos de *${title}* ficam disponíveis ${when}.\n\n` +
    `Baixe antes dessa data para não perder nada:\n${link}\n\n` +
    `Com carinho, ${site.name} ✨`;

  return (
    <a
      href={`https://wa.me/?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 rounded-full transition ${
        compact
          ? "border border-line px-3.5 py-2 text-xs hover:border-champagne"
          : "bg-ink px-5 py-2.5 text-sm text-ivory hover:bg-champagne-dark"
      }`}
    >
      <ChatIcon className={compact ? "size-3.5" : "size-4"} />
      Lembrar cliente
    </a>
  );
}
