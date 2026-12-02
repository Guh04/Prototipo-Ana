-- Validade das galerias

-- Último dia em que a galeria fica disponível (AAAA-MM-DD). Vazio = sem validade.
ALTER TABLE events ADD COLUMN expires_at TEXT;

-- Quando os vídeos foram apagados automaticamente por causa da validade.
ALTER TABLE events ADD COLUMN purged_at TEXT;

CREATE INDEX events_by_expiry ON events(expires_at) WHERE expires_at IS NOT NULL;
