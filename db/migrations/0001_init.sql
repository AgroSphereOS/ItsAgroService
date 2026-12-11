-- IT'S AgroService — esquema inicial (Neon Postgres)
-- Armazenamento sincronizado: cada linha é um registro de uma entidade,
-- com carimbo de atualização para resolução de conflitos (last-write-wins).

CREATE TABLE IF NOT EXISTS records (
  entity     TEXT        NOT NULL,
  id         TEXT        NOT NULL,
  data       JSONB       NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (entity, id)
);

CREATE INDEX IF NOT EXISTS idx_records_updated_at ON records (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_records_entity ON records (entity);
