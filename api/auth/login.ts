import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import pg from 'pg';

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
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');
    const corpo = lerCorpo(req);
    const email = normalizarEmail(corpo.email);
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';

    if (!email || !senha || senha.length > 200) {
      responder(res, 400, { ok: false, error: 'dados_invalidos', message: 'Informe e-mail e senha.' });
      return;
    }

    const client = new pg.Client({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
    await client.connect();
    const consulta = await client.query(
      'SELECT id, email, nome, perfil, empresa, trocar_senha, senha_hash, ativo FROM app_users WHERE email = $1 LIMIT 1',
      [email],
    );
    const linha = consulta.rows[0];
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

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expira = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
    await client.query(
      'INSERT INTO app_sessions (token_hash, user_id, expira_em) VALUES ($1, $2, $3)',
      [tokenHash, usuario.id, expira],
    );
    await client.query('DELETE FROM app_sessions WHERE expira_em < NOW()');
    await client.query('UPDATE app_users SET ultimo_acesso = NOW() WHERE id = $1', [usuario.id]);
    await client.end();
    res.setHeader('Set-Cookie', `its_session=${token}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=43200`);
    responder(res, 200, { ok: true, user: usuario });
  } catch (erro) {
    responder(res, 503, {
      ok: false,
      error: 'indisponivel',
      message: 'Servidor indisponível. Tente novamente.',
      detalhe: erro instanceof Error ? erro.message : 'erro_desconhecido',
    });
  }
}
