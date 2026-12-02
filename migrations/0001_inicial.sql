-- Estrutura inicial do banco de dados

CREATE TABLE events (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,          -- parte do link: /g/ana-e-pedro
  title       TEXT NOT NULL,                 -- "Ana & Pedro"
  type        TEXT NOT NULL,                 -- "Casamento"
  date        TEXT NOT NULL,                 -- AAAA-MM-DD
  location    TEXT NOT NULL DEFAULT '',
  access_code TEXT NOT NULL,
  cover_key   TEXT,                          -- caminho da capa no R2
  showcase    INTEGER NOT NULL DEFAULT 0,    -- 1 = aparece como exemplo na página inicial
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE videos (
  id          TEXT PRIMARY KEY,
  event_id    TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  file_key    TEXT NOT NULL,                 -- caminho do vídeo no R2
  poster_key  TEXT,                          -- caminho da miniatura no R2
  content_type TEXT NOT NULL DEFAULT 'video/mp4',
  size        INTEGER NOT NULL DEFAULT 0,    -- em bytes
  duration    REAL,                          -- em segundos
  position    INTEGER NOT NULL DEFAULT 0,    -- ordem na galeria
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX videos_by_event ON videos(event_id, position);
