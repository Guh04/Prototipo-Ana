import Link from "next/link";
import { listEvents } from "@/lib/db";
import { coverUrl, formatEventDate } from "@/lib/events";
import { purgeExpiredEvents } from "@/lib/retention";
import {
  count,
  expiryInfo,
  formatDateLong,
  formatSize,
  mediaCountLabel,
  todayISO,
  type ExpiryInfo,
} from "@/lib/format";
import { site } from "@/config/site";
import { ExpiryBadge } from "@/components/painel/ExpiryBadge";
import { StorageMeter } from "@/components/painel/StorageMeter";
import { ReminderButton } from "@/components/painel/ReminderButton";

export const metadata = { title: "Eventos" };

export default async function PainelHome() {
  const today = todayISO();
  // Garantia extra: apaga os vídeos de galerias vencidas (além da limpeza diária automática)
  const purged = await purgeExpiredEvents(today);

  const events = await listEvents();
  const totalSize = events.reduce((s, e) => s + e.total_size, 0);
  const totalVideos = events.reduce((s, e) => s + e.video_count, 0);
  const totalPhotos = events.reduce((s, e) => s + e.photo_count, 0);

  const expiring = events
    .map((event) => ({ event, info: expiryInfo(event.expires_at, today) }))
    .filter(
      (x): x is { event: (typeof events)[number]; info: Extract<ExpiryInfo, { kind: "active" }> } =>
        x.info.kind === "active" &&
        x.info.daysLeft <= site.expiryWarningDays &&
        x.event.video_count + x.event.photo_count > 0,
    )
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Eventos</h1>
          <p className="mt-1 text-sm text-taupe">
            {count(events.length, "evento", "eventos")} · {mediaCountLabel(totalVideos, totalPhotos)}
          </p>
        </div>
        <Link
          href="/painel/novo"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm text-ivory transition hover:bg-champagne-dark"
        >
          <span className="text-lg leading-none">+</span> Novo evento
        </Link>
      </div>

      <div className="mt-6">
        <StorageMeter used={totalSize} />
      </div>

      {purged.length > 0 && (
        <p className="mt-4 rounded-2xl bg-sand px-4 py-3 text-sm text-taupe">
          Galerias vencidas tiveram os vídeos apagados para liberar espaço: {purged.map((p) => p.slug).join(", ")}.
        </p>
      )}

      {/* Galerias perto do fim: lembrar o cliente e conferir o backup */}
      {expiring.length > 0 && (
        <section className="mt-6 rounded-3xl border border-[#ecd9b8] bg-[#fbf3e4] p-4 sm:p-5">
          <h2 className="font-serif text-2xl">Expiram nos próximos {site.expiryWarningDays} dias</h2>
          <p className="mt-0.5 text-xs text-taupe">
            Lembre o cliente de baixar e confira se você já fez o backup antes de os arquivos saírem do ar.
          </p>
          <ul className="mt-4 space-y-2.5">
            {expiring.map(({ event: e, info }) => (
              <li
                key={e.id}
                className="flex flex-col gap-3 rounded-2xl bg-ivory p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link href={`/painel/eventos/${e.id}`} className="font-serif text-xl hover:text-champagne-dark">
                    {e.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <ExpiryBadge info={info} />
                    {e.backup_at ? (
                      <span className="text-[11px] text-champagne-dark">✓ backup feito</span>
                    ) : (
                      <span className="text-[11px] text-[#8a3f2b]">⚠ sem backup</span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <ReminderButton
                    compact
                    title={e.title}
                    slug={e.slug}
                    code={e.access_code}
                    expiresLabel={formatDateLong(info.date)}
                    daysLeft={info.daysLeft}
                  />
                  {!e.backup_at && (
                    <Link
                      href={`/painel/eventos/${e.id}#backup`}
                      className="inline-flex items-center rounded-full border border-line px-3.5 py-2 text-xs transition hover:border-champagne"
                    >
                      Fazer backup
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {events.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-line bg-ivory p-10 text-center">
          <p className="font-serif text-2xl italic">Nenhum evento ainda</p>
          <p className="mt-2 text-sm text-taupe">Crie o primeiro evento e suba os stories da festa.</p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {events.map((e) => {
            const cover = coverUrl(e);
            const info = expiryInfo(e.expires_at, today);
            return (
              <li key={e.id}>
                <Link
                  href={`/painel/eventos/${e.id}`}
                  className={`group flex gap-4 rounded-3xl border border-line bg-ivory p-3 transition hover:border-champagne hover:shadow-[0_20px_40px_-30px_rgba(60,40,20,0.5)] ${
                    info.kind === "expired" ? "opacity-70" : ""
                  }`}
                >
                  <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-sand to-champagne">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" className="size-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 py-1">
                    <p className="eyebrow text-champagne-dark">
                      {e.type}
                      {e.showcase ? " · exemplo" : ""}
                    </p>
                    <p className="mt-1 truncate font-serif text-2xl leading-tight">{e.title}</p>
                    <p className="mt-1 text-sm text-taupe">{formatEventDate(e.date)}</p>
                    <p className="mt-1.5 text-xs text-taupe">
                      {mediaCountLabel(e.video_count, e.photo_count)} · {formatSize(e.total_size)}
                    </p>
                    <div className="mt-2">
                      <ExpiryBadge info={info} purged={!!e.purged_at} />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
