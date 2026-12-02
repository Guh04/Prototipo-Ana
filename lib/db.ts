import "server-only";
import { cf } from "@/lib/cf";

/** Um evento como está guardado no banco. */
export type EventRow = {
  id: string;
  slug: string;
  title: string;
  type: string;
  date: string;
  location: string;
  access_code: string;
  cover_key: string | null;
  showcase: number;
  expires_at: string | null; // último dia disponível (AAAA-MM-DD); null = sem validade
  purged_at: string | null; // quando os vídeos foram apagados pela validade
  cover_video_id: string | null; // vídeo do evento que roda ao fundo da capa
  backup_at: string | null; // quando foi feito o último backup pelo painel
  created_at: string;
};

export type EventWithStats = EventRow & { video_count: number; photo_count: number; total_size: number };

export type MediaKind = "video" | "photo";

/** Um item da galeria: vídeo ou foto (a tabela se chama "videos" por histórico). */
export type VideoRow = {
  id: string;
  event_id: string;
  kind: MediaKind;
  title: string;
  file_key: string; // arquivo original
  poster_key: string | null; // miniatura (quadro do vídeo ou foto reduzida)
  content_type: string;
  size: number;
  duration: number | null;
  width: number | null;
  height: number | null;
  position: number;
  created_at: string;
};

export type EventInput = {
  slug: string;
  title: string;
  type: string;
  date: string;
  location: string;
  access_code: string;
  showcase: boolean;
  expires_at: string | null;
};

async function db() {
  return (await cf()).DB;
}

// ---------------- Eventos ----------------

export async function listEvents(): Promise<EventWithStats[]> {
  const { results } = await (await db())
    .prepare(
      `SELECT e.*,
         COALESCE(SUM(v.kind = 'video'), 0) AS video_count,
         COALESCE(SUM(v.kind = 'photo'), 0) AS photo_count,
         COALESCE(SUM(v.size), 0) AS total_size
       FROM events e LEFT JOIN videos v ON v.event_id = e.id
       GROUP BY e.id ORDER BY e.date DESC, e.created_at DESC`,
    )
    .all<EventWithStats>();
  return results;
}

/** Galerias de exemplo da página inicial (só as que ainda estão dentro da validade). */
export async function listShowcaseEvents(today: string): Promise<EventWithStats[]> {
  return (await listEvents()).filter((e) => e.showcase && (!e.expires_at || e.expires_at >= today));
}

/** Eventos cuja validade já passou e que ainda têm vídeos guardados. */
export async function listEventsToPurge(today: string) {
  const { results } = await (await db())
    .prepare("SELECT * FROM events WHERE expires_at IS NOT NULL AND expires_at < ? AND purged_at IS NULL")
    .bind(today)
    .all<EventRow>();
  return results;
}

/** Remove a lista de vídeos de um evento expirado e marca quando isso aconteceu. */
export async function markEventPurged(id: string) {
  const d = await db();
  await d.batch([
    d.prepare("DELETE FROM videos WHERE event_id = ?").bind(id),
    d.prepare("UPDATE events SET purged_at = datetime('now'), cover_video_id = NULL WHERE id = ?").bind(id),
  ]);
}

export async function getEventBySlug(slug: string) {
  return (await db()).prepare("SELECT * FROM events WHERE slug = ?").bind(slug).first<EventRow>();
}

export async function getEventById(id: string) {
  return (await db()).prepare("SELECT * FROM events WHERE id = ?").bind(id).first<EventRow>();
}

export async function slugExists(slug: string, exceptId?: string) {
  const row = await (await db())
    .prepare("SELECT id FROM events WHERE slug = ? AND id != ?")
    .bind(slug, exceptId ?? "")
    .first();
  return !!row;
}

export async function createEvent(input: EventInput): Promise<string> {
  const id = crypto.randomUUID();
  await (await db())
    .prepare(
      `INSERT INTO events (id, slug, title, type, date, location, access_code, showcase, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.slug,
      input.title,
      input.type,
      input.date,
      input.location,
      input.access_code,
      input.showcase ? 1 : 0,
      input.expires_at,
    )
    .run();
  return id;
}

/** Atualiza os dados. Se a validade for estendida, a galeria volta a aceitar vídeos normalmente. */
export async function updateEvent(id: string, input: EventInput, today: string) {
  const reactivated = !input.expires_at || input.expires_at >= today;
  await (await db())
    .prepare(
      `UPDATE events SET slug = ?, title = ?, type = ?, date = ?, location = ?, access_code = ?, showcase = ?,
         expires_at = ?, purged_at = CASE WHEN ? THEN NULL ELSE purged_at END
       WHERE id = ?`,
    )
    .bind(
      input.slug,
      input.title,
      input.type,
      input.date,
      input.location,
      input.access_code,
      input.showcase ? 1 : 0,
      input.expires_at,
      reactivated ? 1 : 0,
      id,
    )
    .run();
}

export async function setEventCover(id: string, coverKey: string | null) {
  await (await db()).prepare("UPDATE events SET cover_key = ? WHERE id = ?").bind(coverKey, id).run();
}

/** Registra que a storymaker fez o backup dos arquivos do evento agora. */
export async function markBackup(id: string) {
  await (await db()).prepare("UPDATE events SET backup_at = datetime('now') WHERE id = ?").bind(id).run();
}

/** Escolhe (ou remove, com null) o vídeo que roda ao fundo da capa. Só aceita vídeos do próprio evento. */
export async function setCoverVideo(eventId: string, videoId: string | null) {
  await (await db())
    .prepare(
      `UPDATE events SET cover_video_id = ?
       WHERE id = ? AND (? IS NULL OR EXISTS (SELECT 1 FROM videos WHERE id = ? AND event_id = ? AND kind = 'video'))`,
    )
    .bind(videoId, eventId, videoId, videoId, eventId)
    .run();
}

export async function deleteEvent(id: string) {
  const d = await db();
  await d.batch([
    d.prepare("DELETE FROM videos WHERE event_id = ?").bind(id),
    d.prepare("DELETE FROM events WHERE id = ?").bind(id),
  ]);
}

// ---------------- Vídeos ----------------

export async function listVideos(eventId: string): Promise<VideoRow[]> {
  const { results } = await (await db())
    .prepare("SELECT * FROM videos WHERE event_id = ? ORDER BY position, created_at")
    .bind(eventId)
    .all<VideoRow>();
  return results;
}

export async function getVideo(id: string) {
  return (await db()).prepare("SELECT * FROM videos WHERE id = ?").bind(id).first<VideoRow>();
}

export async function addVideo(v: Omit<VideoRow, "position" | "created_at" | "title"> & { title?: string }) {
  const d = await db();
  const next = await d
    .prepare(
      `SELECT COALESCE(MAX(position), 0) + 1 AS pos, SUM(kind = ?) + 1 AS n
       FROM videos WHERE event_id = ?`,
    )
    .bind(v.kind, v.event_id)
    .first<{ pos: number; n: number | null }>();
  const position = next?.pos ?? 1;
  const n = String(next?.n ?? 1).padStart(2, "0");
  const title = v.title?.trim() || (v.kind === "photo" ? `Foto ${n}` : `Story ${n}`);
  await d
    .prepare(
      `INSERT INTO videos (id, event_id, kind, title, file_key, poster_key, content_type, size, duration, width, height, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      v.id,
      v.event_id,
      v.kind,
      title,
      v.file_key,
      v.poster_key,
      v.content_type,
      v.size,
      v.duration,
      v.width,
      v.height,
      position,
    )
    .run();
  return { position, title };
}

export async function renameVideo(id: string, title: string) {
  await (await db()).prepare("UPDATE videos SET title = ? WHERE id = ?").bind(title, id).run();
}

export async function deleteVideoRow(id: string) {
  const d = await db();
  await d.batch([
    d.prepare("UPDATE events SET cover_video_id = NULL WHERE cover_video_id = ?").bind(id),
    d.prepare("DELETE FROM videos WHERE id = ?").bind(id),
  ]);
}

/** Salva a nova ordem dos vídeos (lista de ids, na ordem desejada). */
export async function reorderVideos(eventId: string, orderedIds: string[]) {
  const d = await db();
  await d.batch(
    orderedIds.map((id, i) =>
      d.prepare("UPDATE videos SET position = ? WHERE id = ? AND event_id = ?").bind(i + 1, id, eventId),
    ),
  );
}
