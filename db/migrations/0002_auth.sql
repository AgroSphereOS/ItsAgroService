-- IT'S AgroService — login e perfis de acesso
-- Usuários com senha (hash scrypt), sessões em cookie e tentativas de login.

CREATE TABLE IF NOT EXISTS app_users (
  id            TEXT        PRIMARY KEY,
  email         TEXT        NOT NULL UNIQUE,
  nome          TEXT        NOT NULL,
  perfil        TEXT        NOT NULL CHECK (perfil IN ('gerencia', 'funcionario', 'cliente')),
  empresa       TEXT,
  senha_hash    TEXT        NOT NULL,
  trocar_senha  BOOLEAN     NOT NULL DEFAULT TRUE,
  ativo         BOOLEAN     NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ultimo_acesso TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS app_sessions (
  token_hash TEXT        PRIMARY KEY,
  user_id    TEXT        NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expira_em  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_app_sessions_user ON app_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_app_sessions_expira ON app_sessions (expira_em);

CREATE TABLE IF NOT EXISTS app_login_attempts (
  id        BIGSERIAL   PRIMARY KEY,
  email     TEXT        NOT NULL,
  ip        TEXT        NOT NULL,
  sucesso   BOOLEAN     NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON app_login_attempts (email, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON app_login_attempts (ip, criado_em DESC);
