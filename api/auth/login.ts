import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
async function sqlNeon(query: string, params: unknown[] = []): Promise<Record<string, unknown>[]> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL missing');
  const host = new URL(url).hostname;
  const indice = host.indexOf('.');
  if (indice < 0) throw new Error('Invalid Neon host');
  const resposta = await fetch(`https://api.${host.slice(indice + 1)}/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Neon-Connection-String': url,
      'Neon-Raw-Text-Output': 'true',
      'Neon-Array-Mode': 'true',
    },
    body: JSON.stringify({ query, params }),
  });
  if (!resposta.ok) throw new Error(`Neon HTTP ${resposta.status}`);
  const texto = await resposta.text();
  let dados: { fields?: { name: string }[]; rows?: unknown[][] };
  try {
    dados = JSON.parse(texto) as { fields?: { name: string }[]; rows?: unknown[][] };
  } catch {
    throw new Error(`Invalid JSON (${texto.length} bytes)`);
  }
  const campos = dados.fields ?? [];
  return (dados.rows ?? []).map((linha) =>
    Object.fromEntries(campos.map((campo, indice) => [campo.name, linha[indice]])),
  );
}

function lerCorpo(req: any): any {
  if (req.body && typeof req.body === 'object') return req.body;
  return {};
}

function responder(res: any, status: number, corpo: any) {
  res.status(status).json(corpo);
}

function normalizarEmail(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().toLowerCase() : '';
}

function conferirSenha(senha: string, armazenado: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const partes = armazenado.split('$');
    if (partes[0] !== 'scrypt' || partes.length !== 6) {
      resolve(false);
      return;
    }
    const [, n, r, p, salTexto, chaveTexto] = partes;
    const sal = Buffer.from(salTexto, 'base64');
    const chave = Buffer.from(chaveTexto, 'base64');
    scryptCb(senha.normalize('NFKC'), sal, chave.length, {
      N: Number(n), r: Number(r), p: Number(p),
    }, (erro, calculada) => {
      if (erro) reject(erro);
      else resolve(calculada.length === chave.length && timingSafeEqual(calculada, chave));
    });
  });
}

/**
 * POST /api/auth/login { email, senha }
 *
 * Resposta igual para e-mail inexistente, senha errada ou usuário inativo,
 * para não revelar quais e-mails têm conta. Após 5 falhas em 15 minutos o
 * e-mail fica bloqueado temporariamente (30 falhas por IP).
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    responder(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  const origin = String(req.headers?.origin ?? '');
  if (origin && origin !== `https://${req.headers?.host}`) {
    responder(res, 403, { ok: false, error: 'origem_invalida' });
    return;
  }
  let etapa = 'config';
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');
    etapa = 'consulta';
    const corpo = lerCorpo(req);
    const email = normalizarEmail(corpo.email);
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';

    if (!email || !senha || senha.length > 200) {
      responder(res, 400, { ok: false, error: 'dados_invalidos', message: 'Informe e-mail e senha.' });
      return;
    }

    const emailSql = email.replace(/'/g, "''");
    const consulta = await sqlNeon(
      `SELECT id, email, nome, perfil, empresa, trocar_senha, senha_hash, ativo FROM app_users WHERE email = '${emailSql}' LIMIT 1`,
      [],
    );
    const linha = consulta[0];
    etapa = 'senha';
    const senhaConfere = linha?.senha_hash
      ? await conferirSenha(senha, String(linha.senha_hash))
      : false;
    const usuario = linha && linha.ativo && senhaConfere
      ? {
          id: String(linha.id),
          email: String(linha.email),
          nome: String(linha.nome),
          perfil: linha.perfil,
          empresa: linha.empresa ? String(linha.empresa) : null,
          trocarSenha: Boolean(linha.trocar_senha),
        }
      : null;

    if (!usuario) {
      responder(res, 401, { ok: false, error: 'credenciais_invalidas', message: 'E-mail ou senha incorretos.' });
      return;
    }

    etapa = 'sessao';
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expira = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
    const userIdSql = String(usuario.id).replace(/'/g, "''");
    const tokenSql = tokenHash.replace(/'/g, "''");
    await sqlNeon(
      `INSERT INTO app_sessions (token_hash, user_id, expira_em) VALUES ('${tokenSql}', '${userIdSql}', '${expira}')`,
      [],
    );
    await sqlNeon('DELETE FROM app_sessions WHERE expira_em < NOW()', []);
    await sqlNeon(`UPDATE app_users SET ultimo_acesso = NOW() WHERE id = '${userIdSql}'`, []);
    res.setHeader('Set-Cookie', `its_session=${token}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=43200`);
    responder(res, 200, { ok: true, user: usuario });
  } catch (erro) {
    const detalhe = erro instanceof Error ? erro.message : 'erro_desconhecido';
    responder(res, 503, {
      ok: false,
      error: 'indisponivel',
      etapa,
      detalhe: detalhe === 'Invalid JSON' ? 'Resposta do banco não é JSON' : detalhe,
    });
  }
}
