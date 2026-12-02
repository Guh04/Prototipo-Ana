/** Formatações usadas tanto no servidor quanto no navegador. */

export function formatSize(bytes: number) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1).replace(".", ",")} GB`;
  if (bytes >= 1024 ** 2) return `${Math.round(bytes / 1024 ** 2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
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

export const EVENT_TYPES = ["Casamento", "Chá de bebê", "Aniversário", "Debutante", "Corporativo", "Outro"];
