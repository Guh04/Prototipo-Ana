// Carrega os eventos de exemplo (pasta seed/) no banco e no armazenamento LOCAIS.
// Uso: npm run seed   (depois de "npm run db:migrate")
// Pode rodar mais de uma vez: eventos que já existem são ignorados.
import { getPlatformProxy } from "wrangler";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const seedDir = join(root, "seed");
const events = JSON.parse(readFileSync(join(seedDir, "events.json"), "utf8"));

// Mesmo lugar usado pelo "npm run dev" (ver scripts/dados-locais.mjs)
const { env, dispose } = await getPlatformProxy({ persist: { path: "../vemdestories-dados-locais/v3" } });
const { DB, MEDIA } = env;

const typeOf = (f) =>
  f.endsWith(".svg") ? "image/svg+xml" : f.endsWith(".jpg") ? "image/jpeg" : f.endsWith(".mp4") ? "video/mp4" : "application/octet-stream";

async function put(key, file) {
  const path = join(seedDir, "media", file);
  await MEDIA.put(key, readFileSync(path), { httpMetadata: { contentType: typeOf(file) } });
  return statSync(path).size;
}

for (const ev of events) {
  const exists = await DB.prepare("SELECT id FROM events WHERE slug = ?").bind(ev.slug).first();
  if (exists) {
    console.log(`= ${ev.slug} já existe, pulando`);
    continue;
  }
  const id = randomUUID();
  const coverExt = ev.cover.split(".").pop();
  const coverKey = `capas/${id}-demo.${coverExt}`;
  await put(coverKey, ev.cover);

  await DB.prepare(
    `INSERT INTO events (id, slug, title, type, date, location, access_code, cover_key, showcase)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, ev.slug, ev.title, ev.type, ev.date, ev.location, ev.accessCode, coverKey, ev.showcase ? 1 : 0)
    .run();

  let coverVideoId = null;
  for (const [i, v] of ev.videos.entries()) {
    const vid = randomUUID();
    const kind = v.kind === "photo" ? "photo" : "video";
    const ext = kind === "photo" ? "jpg" : "mp4";
    const fileKey = `eventos/${id}/videos/${vid}.${ext}`;
    const posterKey = `eventos/${id}/posters/${vid}.jpg`;
    const size = await put(fileKey, v.file);
    await put(posterKey, v.poster);
    await DB.prepare(
      `INSERT INTO videos (id, event_id, kind, title, file_key, poster_key, content_type, size, duration, width, height, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        vid,
        id,
        kind,
        v.title,
        fileKey,
        posterKey,
        typeOf(v.file),
        size,
        kind === "video" ? 6 : null,
        v.width ?? null,
        v.height ?? null,
        i + 1,
      )
      .run();
    if (kind === "video" && v.id === ev.coverVideo) coverVideoId = vid;
  }
  if (coverVideoId) {
    await DB.prepare("UPDATE events SET cover_video_id = ? WHERE id = ?").bind(coverVideoId, id).run();
  }
  const photos = ev.videos.filter((v) => v.kind === "photo").length;
  console.log(`+ ${ev.slug}: ${ev.videos.length - photos} vídeos e ${photos} fotos`);
}

await dispose();
console.log("Pronto!");
