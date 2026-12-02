"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cf } from "@/lib/cf";
import { checkPassword, endAdminSession, requireAdmin, startAdminSession } from "@/lib/auth";
import * as db from "@/lib/db";
import { normalizeCode } from "@/lib/access";
import { slugify } from "@/lib/events";
import { keys } from "@/lib/media";
import { deletePrefix } from "@/lib/retention";
import { EVENT_TYPES, formatDateShort, todayISO } from "@/lib/format";

// ---------------- Login ----------------

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  if (!(await checkPassword(password))) {
    await new Promise((r) => setTimeout(r, 800)); // atrasa tentativas em série
    return { error: "Senha incorreta." };
  }
  await startAdminSession();
  redirect("/painel");
}

export async function logout() {
  await endAdminSession();
  redirect("/painel/entrar");
}

// ---------------- Eventos ----------------

export type EventFormState = { error?: string; saved?: boolean };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function readEventForm(formData: FormData, previousExpiry: string | null, today: string): db.EventInput | string {
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const date = String(formData.get("date") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const access_code = normalizeCode(String(formData.get("access_code") ?? ""));
  const showcase = formData.get("showcase") === "on";
  const noExpiry = formData.get("no_expiry") === "on";
  const expires_at = noExpiry ? null : String(formData.get("expires_at") ?? "").trim();

  if (!title) return "Dê um nome ao evento (ex.: Ana & Pedro).";
  if (!EVENT_TYPES.includes(type)) return "Escolha o tipo de evento.";
  if (!ISO_DATE.test(date)) return "Informe a data do evento.";
  if (slug.length < 3 || slug.length > 60) return "O endereço do link precisa ter entre 3 e 60 letras.";
  if (!/^[A-Z0-9]{4,20}$/.test(access_code)) return "O código precisa ter de 4 a 20 letras ou números, sem espaços.";
  if (expires_at !== null) {
    if (!ISO_DATE.test(expires_at)) return "Informe até quando a galeria fica disponível, ou marque “Sem validade”.";
    // Uma data no passado apagaria os vídeos na hora. Só é aceita se já era a data salva.
    if (expires_at < today && expires_at !== previousExpiry) {
      return `A validade precisa ser a partir de hoje (${formatDateShort(today)}). Para apagar a galeria agora, use “Excluir evento”.`;
    }
  }
  return { title, type, date, location, slug, access_code, showcase, expires_at };
}

export async function saveEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const before = id ? await db.getEventById(id) : null;
  if (id && !before) return { error: "Evento não encontrado." };

  const today = todayISO();
  const input = readEventForm(formData, before?.expires_at ?? null, today);
  if (typeof input === "string") return { error: input };
  if (await db.slugExists(input.slug, id || undefined)) {
    return { error: `Já existe um evento com o link /g/${input.slug}. Escolha outro.` };
  }

  if (!before) {
    const newId = await db.createEvent(input);
    redirect(`/painel/eventos/${newId}?novo=1`);
  }

  await db.updateEvent(id, input, today);
  revalidatePath(`/painel/eventos/${id}`);
  revalidatePath(`/g/${before.slug}`);
  revalidatePath(`/g/${input.slug}`);
  revalidatePath("/");
  return { saved: true };
}

export async function deleteEvent(id: string) {
  await requireAdmin();
  const event = await db.getEventById(id);
  if (!event) redirect("/painel");
  await deletePrefix(keys.eventPrefix(id));
  if (event.cover_key) await (await cf()).MEDIA.delete(event.cover_key);
  await db.deleteEvent(id);
  revalidatePath("/");
  redirect("/painel");
}

export async function removeCover(eventId: string) {
  await requireAdmin();
  const event = await db.getEventById(eventId);
  if (!event?.cover_key) return;
  await (await cf()).MEDIA.delete(event.cover_key);
  await db.setEventCover(eventId, null);
  revalidatePath(`/painel/eventos/${eventId}`);
}

// ---------------- Vídeos ----------------

export async function renameVideo(videoId: string, title: string) {
  await requireAdmin();
  const clean = title.trim().slice(0, 80);
  if (!clean) return;
  const video = await db.getVideo(videoId);
  if (!video) return;
  await db.renameVideo(videoId, clean);
  revalidatePath(`/painel/eventos/${video.event_id}`);
}

export async function deleteVideo(videoId: string) {
  await requireAdmin();
  const video = await db.getVideo(videoId);
  if (!video) return;
  const { MEDIA } = await cf();
  await MEDIA.delete([video.file_key, ...(video.poster_key ? [video.poster_key] : [])]);
  await db.deleteVideoRow(videoId);
  revalidatePath(`/painel/eventos/${video.event_id}`);
}

/** Chamado pelo botão de backup quando todos os arquivos foram salvos. */
export async function markEventBackup(eventId: string) {
  await requireAdmin();
  await db.markBackup(eventId);
  revalidatePath(`/painel/eventos/${eventId}`);
  revalidatePath("/painel");
}

/** Define (ou remove, com null) o vídeo que roda ao fundo da capa da galeria. */
export async function setCoverVideo(eventId: string, videoId: string | null) {
  await requireAdmin();
  const event = await db.getEventById(eventId);
  if (!event) return;
  await db.setCoverVideo(eventId, videoId);
  revalidatePath(`/painel/eventos/${eventId}`);
  revalidatePath(`/g/${event.slug}`);
}

export async function reorderVideos(eventId: string, orderedIds: string[]) {
  await requireAdmin();
  await db.reorderVideos(eventId, orderedIds);
  revalidatePath(`/painel/eventos/${eventId}`);
}
