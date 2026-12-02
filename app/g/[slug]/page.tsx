import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug, listVideos } from "@/lib/db";
import { coverUrl, formatEventDate, toPublicEvent } from "@/lib/events";
import { hasAccess } from "@/lib/access";
import { expiryInfo, formatDateLong } from "@/lib/format";
import { AccessGate } from "@/components/AccessGate";
import { ExpiredGallery } from "@/components/ExpiredGallery";
import { CoverVideo } from "@/components/CoverVideo";
import { Gallery } from "@/components/Gallery";
import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";

export async function generateMetadata({ params }: PageProps<"/g/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  return {
    title: event ? event.title : "Galeria",
    robots: { index: false, follow: false }, // galerias não aparecem no Google
  };
}

export default async function GalleryPage({ params }: PageProps<"/g/[slug]">) {
  const { slug } = await params;
  const stored = await getEventBySlug(slug);
  if (!stored) notFound();

  // Galeria vencida: mostra só o aviso (não revela nada além do que a tela do código já mostra)
  const expiry = expiryInfo(stored.expires_at);
  if (expiry.kind === "expired") {
    return (
      <ExpiredGallery
        title={stored.title}
        type={stored.type}
        cover={coverUrl(stored)}
        expiredOn={formatDateLong(expiry.date)}
      />
    );
  }

  // Sem o código, mostra só a tela de acesso (os vídeos nem são enviados)
  if (!(await hasAccess(stored))) {
    return (
      <AccessGate
        slug={stored.slug}
        title={stored.title}
        type={stored.type}
        dateLabel={formatEventDate(stored.date)}
        cover={coverUrl(stored)}
      />
    );
  }

  const event = await toPublicEvent(stored, await listVideos(stored.id));

  return (
    <>
      {/* Capa */}
      <header className="relative flex h-[78svh] min-h-[460px] max-h-[860px] flex-col overflow-hidden bg-gradient-to-br from-sand via-[#e3d3bd] to-champagne">
        {event.coverVideo ? (
          <>
            <CoverVideo src={event.coverVideo.src} poster={event.cover ?? event.coverVideo.poster} />
            {/* escurece o vídeo (clima de cinema) para o nome do casal ficar sempre legível */}
            <div className="absolute inset-0 bg-black/45" />
          </>
        ) : (
          event.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.cover} alt="" className="absolute inset-0 size-full object-cover" />
          )
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />

        <div className="relative flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
          <Logo light />
        </div>

        <div className="fade-up relative mt-auto px-6 pb-12 text-center text-ivory sm:pb-16">
          <p className="eyebrow text-ivory/85">{event.type}</p>
          <h1 className="mt-3 font-serif text-[3.25rem] font-medium leading-[0.95] sm:text-7xl lg:text-8xl">
            {event.title}
          </h1>
          <div className="mx-auto mt-5 h-px w-16 bg-ivory/60" />
          <p className="mt-5 text-sm tracking-wide text-ivory/90">{event.dateLabel}</p>
          {event.location && <p className="mt-1 text-sm text-ivory/75">{event.location}</p>}
          {event.videos.length > 0 && (
            <a
              href="#videos"
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-ivory/50 px-6 py-3 text-sm tracking-wide text-ivory backdrop-blur-sm transition hover:bg-ivory hover:text-ink"
            >
              Ver a galeria
            </a>
          )}
        </div>
      </header>

      <main className="flex-1 pt-6 sm:pt-10">
        {event.videos.length > 0 ? (
          <Gallery event={event} />
        ) : (
          <p className="mx-auto max-w-md px-6 py-20 text-center font-serif text-2xl italic text-taupe">
            As fotos e os stories deste evento estão sendo preparados. Volte em breve!
          </p>
        )}
      </main>

      <SiteFooter invite="Gostou? Vamos registrar a sua próxima festa." />
    </>
  );
}
