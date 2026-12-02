import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getEventById, listVideos } from "@/lib/db";
import { coverUrl, formatEventDate, toPublicEvent } from "@/lib/events";
import { signedMediaUrl } from "@/lib/media";
import { expiryInfo, formatDateLong, formatSize, mediaCountLabel } from "@/lib/format";
import { ExpiryBadge } from "@/components/painel/ExpiryBadge";
import { EventForm } from "@/components/painel/EventForm";
import { VideoUploader } from "@/components/painel/VideoUploader";
import { VideoManager } from "@/components/painel/VideoManager";
import { CoverUploader } from "@/components/painel/CoverUploader";
import { ShareBox } from "@/components/painel/ShareBox";
import { DeleteEventButton } from "@/components/painel/DeleteEventButton";
import { BackupButton } from "@/components/painel/BackupButton";
import { ReminderButton } from "@/components/painel/ReminderButton";

export async function generateMetadata({ params }: PageProps<"/painel/eventos/[id]">) {
  const { id } = await params;
  const event = await getEventById(id);
  return { title: event?.title ?? "Evento" };
}

function Section({ id, title, subtitle, children }: { id?: string; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-3xl border border-line bg-ivory p-5 sm:p-7">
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
      kind: v.kind,
      title: v.title,
      src: await signedMediaUrl(v.file_key),
      poster: v.poster_key ? await signedMediaUrl(v.poster_key) : null,
      size: v.size,
      duration: v.duration,
    })),
  );
  const totalSize = rows.reduce((s, v) => s + v.size, 0);
  const videoCount = rows.filter((v) => v.kind === "video").length;
  const photoCount = rows.length - videoCount;
  const expiry = expiryInfo(event.expires_at);
  const expired = expiry.kind === "expired";

  // Arquivos originais para o backup (mesmos nomes organizados que o cliente recebe)
  const backupFiles = (await toPublicEvent(event, rows)).videos.map((v) => ({
    name: v.downloadName,
    url: v.src,
    size: v.size,
  }));
  const lastBackupLabel = event.backup_at
    ? new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
        .format(new Date(`${event.backup_at.replace(" ", "T")}Z`))
        .replace(", ", " às ")
    : null;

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
          🎉 Evento criado! Agora adicione as fotos, os vídeos e a capa. Quando terminar, copie a mensagem para o cliente.
        </p>
      )}

      {expired && (
        <p className="rounded-2xl bg-[#f1e4df] px-4 py-3 text-sm leading-relaxed text-[#8a3f2b]">
          Esta galeria expirou em {formatDateLong(expiry.date)}
          {event.purged_at ? " e as fotos e vídeos foram apagados para liberar espaço" : ""}. O cliente vê o aviso
          “galeria expirada”. Para reativar, mude a validade em <strong className="font-medium">Dados do evento</strong> e
          suba os arquivos de novo.
        </p>
      )}

      <Section title="Fotos e vídeos" subtitle={`${mediaCountLabel(videoCount, photoCount)} · ${formatSize(totalSize)}`}>
        {!expired && <VideoUploader eventId={id} />}
        {videoCount > 0 && !event.cover_video_id && (
          <p className="mt-4 rounded-2xl bg-sand/70 px-4 py-3 text-xs leading-relaxed text-taupe">
            Dica: toque em <strong className="font-medium text-ink">Usar como capa</strong> num vídeo para ele rodar ao
            fundo da capa da galeria. Prefira um vídeo curto e bonito: ele carrega toda vez que o cliente abre a galeria.
          </p>
        )}
        <div className="mt-5">
          <VideoManager
            key={videos.map((v) => v.id + v.title).join("|") + (event.cover_video_id ?? "")}
            eventId={id}
            videos={videos}
            coverVideoId={event.cover_video_id}
          />
        </div>
      </Section>

      <Section title="Foto de capa" subtitle="Aparece na tela do código, na página inicial e enquanto o vídeo de capa carrega.">
        <CoverUploader eventId={id} cover={coverUrl(event)} />
      </Section>

      <Section title="Enviar para o cliente" subtitle="O link já abre a galeria direto, sem precisar digitar o código.">
        <ShareBox
          title={event.title}
          slug={event.slug}
          code={event.access_code}
          expiresLabel={expiry.kind === "active" ? formatDateLong(expiry.date) : null}
        />
        {expiry.kind === "active" && rows.length > 0 && (
          <div className="mt-5 border-t border-line pt-5">
            <p className="mb-3 text-sm text-taupe">
              Perto do prazo? Mande um lembrete para o cliente baixar os arquivos antes de {formatDateLong(expiry.date)}.
            </p>
            <ReminderButton
              title={event.title}
              slug={event.slug}
              code={event.access_code}
              expiresLabel={formatDateLong(expiry.date)}
              daysLeft={expiry.daysLeft}
            />
          </div>
        )}
      </Section>

      {rows.length > 0 && (
        <Section
          id="backup"
          title="Backup"
          subtitle={
            expiry.kind === "active"
              ? `Os arquivos saem do site depois de ${formatDateLong(expiry.date)}. Guarde uma cópia antes.`
              : "Guarde uma cópia dos arquivos originais no seu computador ou no Google Drive."
          }
        >
          <BackupButton eventId={event.id} slug={event.slug} files={backupFiles} lastBackupLabel={lastBackupLabel} />
        </Section>
      )}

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
