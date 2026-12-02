import { formatSize } from "@/lib/format";
import { site } from "@/config/site";

/** Medidor do espaço usado no armazenamento, comparado com o limite gratuito. */
export function StorageMeter({ used }: { used: number }) {
  const limit = site.freeStorageBytes;
  const pct = Math.min(100, (used / limit) * 100);
  const level = pct >= 100 ? "over" : pct >= 80 ? "warn" : "ok";
  const bar = { ok: "bg-champagne", warn: "bg-[#d39a3a]", over: "bg-[#b5543b]" }[level];

  return (
    <div className="rounded-3xl border border-line bg-ivory p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span>
          <strong className="font-medium">{formatSize(used)}</strong>
          <span className="text-taupe"> de {formatSize(limit)} grátis</span>
        </span>
        <span className="text-xs text-taupe">{pct < 1 && used > 0 ? "menos de 1%" : `${Math.round(pct)}%`} usado</span>
      </div>
      <div
        className="mt-2.5 h-2 overflow-hidden rounded-full bg-sand"
        role="meter"
        aria-label="Espaço usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(pct, used > 0 ? 1 : 0)}%` }} />
      </div>
      {level !== "ok" && (
        <p className={`mt-2.5 text-xs leading-relaxed ${level === "over" ? "text-[#8a3f2b]" : "text-[#7a5418]"}`}>
          {level === "over"
            ? "Você passou do espaço gratuito: o excedente é cobrado pela Cloudflare (cerca de US$ 0,015 por GB por mês). Exclua eventos antigos ou encurte a validade das galerias."
            : "Você está chegando perto do limite gratuito. Considere excluir eventos antigos ou encurtar a validade das galerias."}
        </p>
      )}
    </div>
  );
}
