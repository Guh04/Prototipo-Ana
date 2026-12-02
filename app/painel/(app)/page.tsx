import Link from "next/link";
import { listEvents } from "@/lib/db";
import { coverUrl, formatEventDate } from "@/lib/events";
import { formatSize } from "@/lib/format";

export const metadata = { title: "Eventos" };

export default async function PainelHome() {
  const events = await listEvents();
  const totalSize = events.reduce((s, e) => s + e.total_size, 0);
  const totalVideos = events.reduce((s, e) => s + e.video_count, 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Eventos</h1>
          <p className="mt-1 text-sm text-taupe">
            {events.length} eventos · {totalVideos} vídeos · {formatSize(totalSize)} armazenados
          </p>
        </div>
        <Link
          href="/painel/novo"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm text-ivory transition hover:bg-champagne-dark"
        >
          <span className="text-lg leading-none">+</span> Novo evento
        </Link>
      </div>

      {events.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-line bg-ivory p-10 text-center">
          <p className="font-serif text-2xl italic">Nenhum evento ainda</p>
          <p className="mt-2 text-sm text-taupe">Crie o primeiro evento e suba os stories da festa.</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {events.map((e) => {
            const cover = coverUrl(e);
            return (
              <li key={e.id}>
                <Link
                  href={`/painel/eventos/${e.id}`}
                  className="group flex gap-4 rounded-3xl border border-line bg-ivory p-3 transition hover:border-champagne hover:shadow-[0_20px_40px_-30px_rgba(60,40,20,0.5)]"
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
                    <p className="mt-2 text-xs text-taupe">
                      {e.video_count} vídeos · {formatSize(e.total_size)}
                    </p>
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
