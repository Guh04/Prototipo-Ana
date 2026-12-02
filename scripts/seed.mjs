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

const { env, dispose } = await getPlatformProxy();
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

  for (const [i, v] of ev.videos.entries()) {
    const vid = randomUUID();
    const fileKey = `eventos/${id}/videos/${vid}.mp4`;
    const posterKey = `eventos/${id}/posters/${vid}.jpg`;
    const size = await put(fileKey, v.file);
    await put(posterKey, v.poster);
    await DB.prepare(
      `INSERT INTO videos (id, event_id, title, file_key, poster_key, content_type, size, duration, position)
       VALUES (?, ?, ?, ?, ?, 'video/mp4', ?, 6, ?)`,
    )
      .bind(vid, id, v.title, fileKey, posterKey, size, i + 1)
      .run();
  }
  console.log(`+ ${ev.slug}: ${ev.videos.length} vídeos`);
}

await dispose();
console.log("Pronto!");
