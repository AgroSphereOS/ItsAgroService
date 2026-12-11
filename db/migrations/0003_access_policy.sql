-- Política de acessos editável pela Gerência (telas, cadastros e relatórios
-- de Funcionário e Cliente). Uma linha só; sem linha = padrão de fábrica.
CREATE TABLE IF NOT EXISTS app_access_policy (
  id          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data        JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by  TEXT REFERENCES app_users(id) ON DELETE SET NULL
);
