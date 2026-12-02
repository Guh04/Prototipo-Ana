-- Fotos na galeria, formato de cada item (para o mosaico) e vídeo de capa

-- 'video' ou 'photo' (a tabela continua se chamando "videos" para não quebrar nada)
ALTER TABLE videos ADD COLUMN kind TEXT NOT NULL DEFAULT 'video';

-- Largura e altura originais, em pixels (para o mosaico respeitar o formato)
ALTER TABLE videos ADD COLUMN width INTEGER;
ALTER TABLE videos ADD COLUMN height INTEGER;

-- Vídeo do próprio evento que roda ao fundo da capa da galeria (opcional)
ALTER TABLE events ADD COLUMN cover_video_id TEXT;
