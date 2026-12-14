-- Dados dos painéis (mapa de ordens, produção, desempenho, Integra) e listas
-- de apoio. Antes ficavam escritos no código do site; agora só a API os lê,
-- recortados por perfil em /api/dados. Uma linha por conjunto.
CREATE TABLE IF NOT EXISTS app_dados (
  chave          TEXT PRIMARY KEY,
  data           JSONB NOT NULL,
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
