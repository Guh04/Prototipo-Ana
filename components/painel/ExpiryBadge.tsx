import { daysLeftLabel, formatDateShort, type ExpiryInfo } from "@/lib/format";
import { site } from "@/config/site";

/** Etiqueta com a situação da validade de um evento (usada no painel). */
export function ExpiryBadge({ info, purged }: { info: ExpiryInfo; purged?: boolean }) {
  if (info.kind === "none") {
    return <span className="inline-block rounded-2xl bg-sand px-2.5 py-1 text-[11px] leading-snug text-taupe">Sem validade</span>;
  }
  if (info.kind === "expired") {
    return (
      <span className="inline-block rounded-2xl bg-[#f1e4df] px-2.5 py-1 text-[11px] leading-snug text-[#8a3f2b]">
        Expirou em {formatDateShort(info.date)}
        {purged ? " · vídeos apagados" : ""}
      </span>
    );
  }
  const soon = info.daysLeft <= site.expiryWarningDays;
  return (
    <span
      className={`inline-block rounded-2xl px-2.5 py-1 text-[11px] leading-snug ${soon ? "bg-[#f7ead2] text-[#7a5418]" : "bg-sand text-taupe"}`}
    >
      Até {formatDateShort(info.date)} · {daysLeftLabel(info.daysLeft)}
    </span>
  );
}
