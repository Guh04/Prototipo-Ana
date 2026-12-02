"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cf } from "@/lib/cf";
import { checkPassword, endAdminSession, requireAdmin, startAdminSession } from "@/lib/auth";
import * as db from "@/lib/db";
import { normalizeCode } from "@/lib/access";
import { slugify } from "@/lib/events";
import { keys } from "@/lib/media";
import { EVENT_TYPES } from "@/lib/format";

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

function readEventForm(formData: FormData): db.EventInput | string {
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const date = String(formData.get("date") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const access_code = normalizeCode(String(formData.get("access_code") ?? ""));
  const showcase = formData.get("showcase") === "on";

  if (!title) return "Dê um nome ao evento (ex.: Ana & Pedro).";
  if (!EVENT_TYPES.includes(type)) return "Escolha o tipo de evento.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Informe a data do evento.";
  if (slug.length < 3 || slug.length > 60) return "O endereço do link precisa ter entre 3 e 60 letras.";
  if (!/^[A-Z0-9]{4,20}$/.test(access_code)) return "O código precisa ter de 4 a 20 letras ou números, sem espaços.";
  return { title, type, date, location, slug, access_code, showcase };
}

export async function saveEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const input = readEventForm(formData);
  if (typeof input === "string") return { error: input };
  if (await db.slugExists(input.slug, id || undefined)) {
    return { error: `Já existe um evento com o link /g/${input.slug}. Escolha outro.` };
  }

  if (!id) {
    const newId = await db.createEvent(input);
    redirect(`/painel/eventos/${newId}?novo=1`);
  }

  const before = await db.getEventById(id);
  if (!before) return { error: "Evento não encontrado." };
  await db.updateEvent(id, input);
  revalidatePath(`/painel/eventos/${id}`);
  revalidatePath(`/g/${before.slug}`);
  revalidatePath(`/g/${input.slug}`);
  revalidatePath("/");
  return { saved: true };
}

/** Apaga todos os arquivos que começam com um prefixo (ex.: todos os vídeos de um evento). */
async function deletePrefix(prefix: string) {
  const { MEDIA } = await cf();
  let cursor: string | undefined;
  do {
    const list = await MEDIA.list({ prefix, cursor, limit: 1000 });
    if (list.objects.length) await MEDIA.delete(list.objects.map((o) => o.key));
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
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

export async function reorderVideos(eventId: string, orderedIds: string[]) {
  await requireAdmin();
  await db.reorderVideos(eventId, orderedIds);
  revalidatePath(`/painel/eventos/${eventId}`);
}
