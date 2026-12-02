/** Formatações usadas tanto no servidor quanto no navegador. */

export function formatSize(bytes: number) {
  if (bytes <= 0) return "0 MB";
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1).replace(".", ",")} GB`;
  if (bytes >= 1024 ** 2) return `${Math.round(bytes / 1024 ** 2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** count(1, "vídeo", "vídeos") → "1 vídeo"; count(3, …) → "3 vídeos" */
export function count(n: number, singular: string, plural: string) {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** "12 vídeos · 30 fotos", "1 vídeo", "8 fotos" ou "nenhum item" */
export function mediaCountLabel(videos: number, photos: number) {
  const parts = [];
  if (videos) parts.push(count(videos, "vídeo", "vídeos"));
  if (photos) parts.push(count(photos, "foto", "fotos"));
  return parts.join(" · ") || "nenhum item";
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || !Number.isFinite(seconds)) return "";
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "Ana & Pedro" → "ana-e-pedro" (usado no link da galeria). */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

/** Sugere um código fácil de ditar: letras do nome + 4 números (ex.: ANAPE4821). */
export function suggestCode(title: string) {
  const letters = slugify(title).replace(/-/g, "").replace(/^e/, "").toUpperCase().slice(0, 5) || "FESTA";
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `${letters}${digits}`;
}

// ---------------- Datas (sempre no formato AAAA-MM-DD) ----------------

/** Data de hoje no fuso de Brasília, como "2026-12-02". */
export function todayISO(now = new Date()) {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Quantos dias de `from` até `to` (negativo se `to` já passou). */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "2026-11-14" → "14 de novembro de 2026" */
export function formatDateLong(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** "2026-11-14" → "14/11/2026" */
export function formatDateShort(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export type ExpiryInfo =
  | { kind: "none" } // sem validade
  | { kind: "active"; date: string; daysLeft: number } // daysLeft = 0 → último dia
  | { kind: "expired"; date: string };

/** Situação da validade de uma galeria. A galeria vale até o FIM do dia `expiresAt`. */
export function expiryInfo(expiresAt: string | null | undefined, today = todayISO()): ExpiryInfo {
  if (!expiresAt) return { kind: "none" };
  const daysLeft = daysBetween(today, expiresAt);
  return daysLeft < 0 ? { kind: "expired", date: expiresAt } : { kind: "active", date: expiresAt, daysLeft };
}

export function daysLeftLabel(daysLeft: number) {
  if (daysLeft === 0) return "último dia";
  if (daysLeft === 1) return "falta 1 dia";
  return `faltam ${daysLeft} dias`;
}

export const EVENT_TYPES =["Casamento", "Chá de bebê", "Aniversário", "Debutante", "Corporativo", "Outro"];
