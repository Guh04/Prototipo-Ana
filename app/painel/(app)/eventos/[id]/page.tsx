import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getEventById, listVideos } from "@/lib/db";
import { coverUrl, formatEventDate } from "@/lib/events";
import { signedMediaUrl } from "@/lib/media";
import { count, expiryInfo, formatDateLong, formatSize } from "@/lib/format";
import { ExpiryBadge } from "@/components/painel/ExpiryBadge";
import { EventForm } from "@/components/painel/EventForm";
import { VideoUploader } from "@/components/painel/VideoUploader";
import { VideoManager } from "@/components/painel/VideoManager";
import { CoverUploader } from "@/components/painel/CoverUploader";
import { ShareBox } from "@/components/painel/ShareBox";
import { DeleteEventButton } from "@/components/painel/DeleteEventButton";

export async function generateMetadata({ params }: PageProps<"/painel/eventos/[id]">) {
  const { id } = await params;
  const event = await getEventById(id);
  return { title: event?.title ?? "Evento" };
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-ivory p-5 sm:p-7">
      <h2 className="font-serif text-2xl">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-taupe">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function EventoPainel({ params, searchParams }: PageProps<"/painel/eventos/[id]">) {
  const { id } = await params;
  const { novo } = await searchParams;
  const event = await getEventById(id);
  if (!event) notFound();

  const rows = await listVideos(id);
  const videos = await Promise.all(
    rows.map(async (v) => ({
      id: v.id,
      title: v.title,
      src: await signedMediaUrl(v.file_key),
      poster: v.poster_key ? await signedMediaUrl(v.poster_key) : null,
      size: v.size,
      duration: v.duration,
    })),
  );
  const totalSize = rows.reduce((s, v) => s + v.size, 0);
  const expiry = expiryInfo(event.expires_at);
  const expired = expiry.kind === "expired";

  return (
    <div className="space-y-5">
      <div>
        <Link href="/painel" className="text-sm text-taupe hover:text-ink">
          ← Eventos
        </Link>
        <p className="eyebrow mt-4 text-champagne-dark">{event.type}</p>
        <h1 className="mt-1 font-serif text-4xl sm:text-5xl">{event.title}</h1>
        <p className="mt-1 text-sm text-taupe">
          {formatEventDate(event.date)}
          {event.location ? ` · ${event.location}` : ""}
        </p>
        <div className="mt-3">
          <ExpiryBadge info={expiry} purged={!!event.purged_at} />
        </div>
      </div>

      {novo && (
        <p className="rounded-2xl bg-champagne/15 px-4 py-3 text-sm">
          🎉 Evento criado! Agora adicione os vídeos e a capa. Quando terminar, copie a mensagem para o cliente.
        </p>
      )}

      {expired && (
        <p className="rounded-2xl bg-[#f1e4df] px-4 py-3 text-sm leading-relaxed text-[#8a3f2b]">
          Esta galeria expirou em {formatDateLong(expiry.date)}
          {event.purged_at ? " e os vídeos foram apagados para liberar espaço" : ""}. O cliente vê o aviso “galeria
          expirada”. Para reativar, mude a validade em <strong className="font-medium">Dados do evento</strong> e suba os
          vídeos de novo.
        </p>
      )}

      <Section title="Vídeos" subtitle={`${count(rows.length, "vídeo", "vídeos")} · ${formatSize(totalSize)}`}>
        {!expired && <VideoUploader eventId={id} />}
        <div className="mt-5">
          <VideoManager key={videos.map((v) => v.id + v.title).join("|")} eventId={id} videos={videos} />
        </div>
      </Section>

      <Section title="Capa">
        <CoverUploader eventId={id} cover={coverUrl(event)} />
      </Section>

      <Section title="Enviar para o cliente" subtitle="O link já abre a galeria direto, sem precisar digitar o código.">
        <ShareBox
          title={event.title}
          slug={event.slug}
          code={event.access_code}
          expiresLabel={expiry.kind === "active" ? formatDateLong(expiry.date) : null}
        />
      </Section>

      <Section title="Dados do evento">
        <EventForm
          event={{
            id: event.id,
            title: event.title,
            type: event.type,
            date: event.date,
            location: event.location,
            slug: event.slug,
            access_code: event.access_code,
            showcase: !!event.showcase,
            expires_at: event.expires_at,
          }}
        />
      </Section>

      <div className="flex justify-end pt-2">
        <DeleteEventButton id={event.id} title={event.title} videoCount={rows.length} />
      </div>
    </div>
  );
}
